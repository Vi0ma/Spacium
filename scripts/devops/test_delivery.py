"""Operator safeguards. Use temporary state and never contact the Docker daemon."""
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import delivery


def candidate(char):
    return SimpleNamespace(mode="deploy", sha=char * 40, api="sha256:" + char * 64,
                           web="sha256:" + char * 64)


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.enterContext(patch("builtins.print"))
        self.directory = Path(temp.name)
        self.state = self.directory / "releases.json"
        self.rollback = SimpleNamespace(mode="rollback")
        self.docker = self.enterContext(patch.object(delivery, "docker"))
        self.deploy = self.enterContext(patch.object(delivery.Stack, "deploy"))

    def history(self):
        return json.loads(self.state.read_text())

    def first(self):
        self.docker.return_value = json.dumps({"org.opencontainers.image.revision": "a" * 40,
                                               "org.opencontainers.image.source": delivery.SOURCE})
        delivery.release(candidate("a"), self.directory)
        for name in ("private.env", "provisioned"):
            (self.directory / name).touch()
        self.docker.side_effect = self.inspect

    def inspect(self, command, *args):
        if command == "volume":
            return "\n".join(self.history()["project"] + suffix for suffix in ("_pgdata", "_furniture"))
        if command == "image":
            return json.dumps({"org.opencontainers.image.revision": args[-1][-1] * 40,
                               "org.opencontainers.image.source": delivery.SOURCE})

    def test_bad_digest_and_wrong_revision(self):
        bad = candidate("a")
        bad.api = "latest"
        with self.assertRaisesRegex(RuntimeError, "digest"):
            delivery.release(bad, self.directory)
        self.docker.assert_not_called()
        self.docker.return_value = json.dumps({"org.opencontainers.image.revision": "b" * 40})
        with self.assertRaisesRegex(RuntimeError, "provenance"):
            delivery.release(candidate("a"), self.directory)
        self.deploy.assert_not_called()

    def test_failed_update_returns_to_last_accepted_pair(self):
        self.first()
        self.deploy.side_effect = RuntimeError("unhealthy")
        with self.assertRaisesRegex(RuntimeError, "unhealthy"):
            delivery.release(candidate("b"), self.directory)
        self.assertEqual(self.history()["pending"]["sha"], "b" * 40)
        self.deploy.side_effect = None
        delivery.release(self.rollback, self.directory)
        self.assertEqual(self.history()["current"]["sha"], "a" * 40)
        self.assertNotIn("pending", self.history())
        self.deploy.assert_called_with(rollback=True)

    def test_previous_pair_and_missing_volumes(self):
        self.first()
        with self.assertRaisesRegex(RuntimeError, "No compatible"):
            delivery.release(self.rollback, self.directory)
        delivery.release(candidate("b"), self.directory)
        delivery.release(self.rollback, self.directory)
        self.assertEqual(self.history()["current"]["sha"], "a" * 40)
        self.assertEqual(self.history()["previous"]["sha"], "b" * 40)
        self.docker.side_effect = lambda cmd, *args: "" if cmd == "volume" else self.inspect(cmd, *args)
        with self.assertRaisesRegex(RuntimeError, "Missing PostgreSQL"):
            delivery.release(candidate("c"), self.directory)
        self.assertNotIn("pending", self.history())


if __name__ == "__main__":
    unittest.main()
