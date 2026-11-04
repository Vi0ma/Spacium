# Milestone 4B migration safety

Before geometry changes, a Git checkpoint was created at commit 3c948e3 in `.local/checkpoints/pre-m4b.git` with the existing workspace as its work tree. The environment denies writes to the main .git directory, so the separate Git metadata directory preserves a real pre-change commit without modifying protected metadata. Secrets, node_modules, build outputs and .local are excluded. Inspect with `git --git-dir=.local/checkpoints/pre-m4b.git --work-tree=. log -1`.

Database backup `.local/backups/spacium-before-m4b.dump` SHA-256: 5CA0A09D09D45F345E22AA23DC98027FCE1155732F402809096981834657AD24. The archive was listed and restored into a separate `spacium_backup_m4b_verify` database. Live/restored counts matched: 84 projects, 23 library items. Existing database/geometry documents were not replaced.

Strategy: retain existing project JSONB aggregate and all UUIDs/metadata. Missing geometry defaults to a BOX derived from legacy size. New definitions are explicit tagged types; size becomes a validated derived AABB, not the source definition for custom shapes. Add only a tenant-scoped shape_templates table in Flyway V7 with tenant-aware keys, explicit four-operation RLS, FORCE RLS and restricted runtime privileges. Existing migrations remain unchanged. Global built-in primitives are local editor presets, not another organization's records. Runtime and migration credentials remain separate. Backward-compatible reads do not trigger destructive rewrites.

## Applied verification

V7 was applied by spacium_migrator, with no project/library backfill. Immediately after the live migration and before browser acceptance added fixtures, ordered full-row JSON hashes matched the restored database:

- 84 projects: 5ee294ebcb442d7ee7397a2f2f9fea39.
- 23 library items: cb2fde27bf8c8b5be91b5e961cb9ec55.

Shape_templates has ENABLE/FORCE RLS and the runtime role owns no tables. Tests and UI acceptance add separate private fixtures; no original project or library rows were removed/reassigned. Legacy reads normalize source defaults in DTO memory only, without database writes. See verification.md for exact tests and restart evidence.
