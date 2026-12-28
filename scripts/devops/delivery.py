"""SPACIUM Compose validation and operator-driven, digest-pinned delivery."""
import argparse
import base64
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import ssl
import subprocess
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = "ghcr.io/vi0ma/spacium-"
SOURCE = "https://github.com/Vi0ma/Spacium"
PORT = 28443


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def docker(*args, data=None, env=None):
    # Never echo expanded Compose configuration, container logs or database errors.
    result = subprocess.run(["docker", *args], cwd=ROOT, input=data, text=True,
                            encoding="utf-8", capture_output=True, env=env)
    if result.returncode:
        stage = args[0]
        if stage == "compose":
            stage += " " + " ".join(args[args.index("compose.devops.yml") + 1:])
        raise RuntimeError(f"Docker {stage} failed (exit {result.returncode}). Check service status locally.")
    return result.stdout.strip()


def images(version, local):
    sha = version["sha"]
    require(re.fullmatch("[a-f0-9]{40}", sha), "Expected full lowercase commit SHA")
    refs = {}
    for service in ("api", "web"):
        repo = REGISTRY + service
        if local:
            digest = version[service]
            require(re.fullmatch("sha256:[a-f0-9]{64}", digest), "Expected approved sha256 digest")
            ref = repo + "@" + digest
            print("Pulling", ref)
            docker("pull", ref)
        else:
            ref = repo + ":sha-" + sha
        labels = json.loads(docker("image", "inspect", "--format", "{{json .Config.Labels}}", ref))
        require(labels["org.opencontainers.image.revision"] == sha and
                labels["org.opencontainers.image.source"] == SOURCE, "Incorrect image provenance labels")
        refs[service] = ref
        print("Verified", ref)
    return refs


class Stack:
    def __init__(self, directory, project, refs):
        self.project = project
        self.directory = directory
        self.cfg = directory / "private.env"
        self.password_file = directory / "gate.txt"
        self.base = ["compose", "--env-file", str(self.cfg), "-p", project,
                     "-f", "compose.production.yml", "-f", "compose.devops.yml"]
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("COMPOSE_") and
                    k not in {"PUBLIC_HOST", "BIND_IP", "HTTP_PORT", "HTTPS_PORT", "DEMO_HASH",
                              "RELEASE", "OPERATOR_SECRET", "RUNTIME_SECRET", "MIGRATOR_SECRET"}}
        self.env.update(DEVOPS_API=refs["api"], DEVOPS_WEB=refs["web"])
        self.refs = refs

    def dc(self, *args):
        return docker(*self.base, *args, env=self.env)

    def configure(self):
        if not self.cfg.exists():
            require(not self.password_file.exists(), "Incomplete setup. Inspect private state.")
            password = secrets.token_urlsafe(24)
            digest = docker("run", "--rm", "-i", "--network", "none", "--entrypoint", "caddy",
                            self.refs["web"], "hash-password", data=password + "\n")
            require(re.fullmatch(r"\$2[aby]\$\d\d\$[./0-9A-Za-z]{53}", digest), "Invalid Caddy hash")
            self.password_file.write_text(password, encoding="ascii")
            with self.cfg.open("x", encoding="ascii") as f:
                f.write(f"PUBLIC_HOST=localhost\nRELEASE=devops\nDEMO_HASH='{digest}'\n")
                for role in ("OPERATOR", "MIGRATOR", "RUNTIME"):
                    f.write(f"{role}_SECRET={secrets.token_hex(32)}\n")
        self.password = self.password_file.read_text(encoding="ascii")
        config = json.loads(self.dc("--profile", "ops", "config", "--format", "json"))
        services = config["services"]
        ports = [(name, p["host_ip"], int(p["published"]), p["target"])
                 for name, s in services.items() for p in s.get("ports", [])]
        require(ports == [("web", "127.0.0.1", PORT, 443)], "Unexpected published ports")
        for section in ("networks", "volumes"):
            for name, entry in config[section].items():
                require(not entry.get("external") and entry["name"] == self.project + "_" + name,
                        "Unsafe Compose resource")
        api = services["api"]["environment"]
        require(api["DB_USER"] == "spacium_runtime" and api["COOKIE_SECURE"] == "true"
                and api["SPRING_PROFILES_ACTIVE"] == "production"
                and all(services[s]["image"] == self.refs["api"] for s in ("api", "migrate"))
                and services["web"]["image"] == self.refs["web"], "Unexpected service configuration")
        print("Isolated Compose configuration verified:", self.project)

    def up(self, *services):
        self.dc("up", "-d", "--wait", "--wait-timeout", "180", "--no-build", *services)

    def deploy(self, rollback=False):
        self.configure()
        ready = self.directory / "provisioned"
        print("Starting PostgreSQL")
        self.up("db")
        if not ready.exists():
            require(not rollback, "Cannot roll back an uninitialized instance")
            print("Provisioning roles")
            self.dc("run", "--rm", "--no-deps", "provision")
            ready.touch()
        if not rollback:
            print("Applying and validating Flyway migrations")
            self.dc("run", "--rm", "--no-deps", "migrate")
        self.dc("run", "--rm", "--no-deps", "verify")
        print("Runtime grants and FORCE RLS verified. Waiting for API and Web")
        self.up("api", "web")
        self.smoke()

    def request(self, path, expected, body=None, auth=True, csrf=None):
        headers = {}
        if auth:
            headers["Authorization"] = "Basic " + base64.b64encode(("demo:" + self.password).encode()).decode()
        if self.cookie:
            headers["Cookie"] = self.cookie
        if csrf:
            headers[csrf["headerName"]] = csrf["token"]
        if body is not None:
            headers["Content-Type"] = "application/json"
        conn = http.client.HTTPSConnection("localhost", PORT, context=self.tls, timeout=12)
        try:
            conn.request("GET" if body is None else "POST", path,
                         None if body is None else json.dumps(body), headers)
            response = conn.getresponse()
            require(response.status == expected, f"{path}: expected {expected}, received {response.status}")
            for name, value in response.getheaders():
                if name.lower() == "set-cookie" and value.startswith("SPACIUM_SESSION="):
                    require("secure" in value.lower() and "httponly" in value.lower(), "Unsafe cookie")
                    self.cookie = value.split(";", 1)[0]
            return response.read()
        finally:
            conn.close()

    def smoke(self):
        for name in ("api", "db"):
            require(not docker("port", self.dc("ps", "-q", name)), "Direct backend or DB exposure")
        for attempt in range(15):
            try:
                ca = self.dc("exec", "-T", "web", "cat", "/data/caddy/pki/authorities/local/root.crt")
                self.tls = ssl.create_default_context(cadata=ca)
                self.cookie = None
                self.request("/", 401, auth=False)
                break
            except (OSError, RuntimeError):
                if attempt == 14:
                    raise
                time.sleep(1)
        page = self.request("/", 200)
        if b'<div id="root">' not in page or b"/assets/theme-" not in page:
            raise InvalidPage("Invalid SPACIUM production page")
        self.request("/api/auth/me", 401)
        self.request("/api/auth/register", 403, {})
        token = json.loads(self.request("/api/auth/csrf", 200))
        require(token["token"] and self.cookie, "Expected secure session and CSRF token")
        print("Healthy: TLS, demo gate, SPA, private API/DB, Spring authentication and CSRF")

    def identity(self, operation, account):
        csrf = json.loads(self.request("/api/auth/csrf", 200))
        expected = 201 if operation == "register" else 200
        self.request("/api/auth/" + operation, expected, account, csrf=csrf)
        me = json.loads(self.request("/api/auth/me", 200))
        require(me["email"] == account["email"] and me["activeOrganizationId"], "Identity check failed")
        return me["userId"], me["activeOrganizationId"]


class InvalidPage(RuntimeError):
    pass


def validate(sha):
    refs = images({"sha": sha}, local=False)
    project = "spacium-check-" + secrets.token_hex(6)
    with tempfile.TemporaryDirectory() as directory:
        stack = Stack(Path(directory), project, refs)
        try:
            stack.deploy()
            account = {"email": secrets.token_hex(10) + "@example.test", "password": secrets.token_urlsafe(24)}
            identity = stack.identity("register", dict(account, displayName="Delivery test"))
            stack.dc("stop", "web", "api", "db")
            stack.up("db", "api", "web")
            stack.smoke()
            require(stack.identity("login", account) == identity, "Data lost during restart")
            print("Restart passed: same user and organization")

            # A new, locally built image passes the Caddy probe but serves a broken SPA.
            broken = project + ":bad-web"
            docker("build", "-t", broken, "-", data=f"FROM {refs['web']}\nRUN echo broken > /srv/site/index.html\n")
            candidate = Stack(Path(directory), project, dict(refs, web=broken))
            try:
                candidate.deploy()
            except InvalidPage:
                print("Failed release detected: invalid SPA despite healthy container")
            else:
                raise RuntimeError("Smoke test incorrectly accepted the broken image")
            stack.deploy(rollback=True)
            require(stack.identity("login", account) == identity, "Data lost during rollback")
            print("Rollback passed: original Web image, user and organization restored")
        finally:
            if stack.cfg.exists():
                stack.dc("down", "--timeout", "35")
                print("Stopped isolated stack. Volumes expire with hosted runner")


def operate(args):
    require(os.name == "nt", "Local operator mode requires Windows")
    endpoint = docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}")
    require(not os.getenv("DOCKER_HOST") and endpoint.startswith("npipe://"), "Use local Docker Desktop")
    release(args, Path(os.environ["LOCALAPPDATA"]) / "SpaciumDevOps")


def release(args, directory):
    directory.mkdir(exist_ok=True)
    state = directory / "releases.json"
    if state.exists():
        history = json.loads(state.read_text(encoding="ascii"))
    else:
        require(args.mode == "deploy" and not any(directory.iterdir()), "Missing release history")
        history = {"project": "spacium-devops-" + secrets.token_hex(6)}
        state.write_text(json.dumps(history), encoding="ascii")
    project = history["project"]
    require(re.fullmatch(r"spacium-devops-[0-9a-f]{12}", project), "Invalid project")
    if args.mode == "stop":
        Stack(directory, project, {"api": "unused", "web": "unused"}).dc("stop")
        print("Stopped", project)
        return
    rollback = args.mode == "rollback"
    if rollback:
        version = history.get("current" if history.get("pending") else "previous")
        require(version, "No compatible known-good release recorded")
    else:
        version = {"sha": args.sha, "api": args.api, "web": args.web}
    refs = images(version, local=True)
    stack = Stack(directory, project, refs)
    if history.get("current"):
        require(stack.cfg.exists() and (directory / "provisioned").exists(), "Missing private state")
        volumes = docker("volume", "ls", "-q", "--filter", f"label=com.docker.compose.project={project}")
        require({project + "_pgdata", project + "_furniture"} <= set(volumes.splitlines()),
                "Missing PostgreSQL or GLB volume. Check Docker context and recover before proceeding.")

    def save():
        temp = state.with_suffix(".tmp")
        temp.write_text(json.dumps(history, indent=2), encoding="ascii")
        temp.replace(state)

    history["pending"] = version
    save()
    stack.deploy(rollback=rollback)
    if version != history.get("current"):
        history["previous"] = history.get("current")
    history["current"] = version
    del history["pending"]
    save()
    print("Accepted", version["sha"], "at https://localhost:28443")
    print("Demo username: demo. Password file:", stack.password_file)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="mode", required=True)
    commands.add_parser("validate").add_argument("sha")
    deploy = commands.add_parser("deploy")
    for key in ("sha", "api", "web"):
        deploy.add_argument(key)
    commands.add_parser("rollback")
    commands.add_parser("stop")
    args = parser.parse_args()
    if args.mode == "validate":
        validate(args.sha)
    else:
        operate(args)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, KeyError, ValueError, http.client.HTTPException) as error:
        message = str(error) if isinstance(error, RuntimeError) else type(error).__name__
        sys.exit("Delivery failed: " + message)
