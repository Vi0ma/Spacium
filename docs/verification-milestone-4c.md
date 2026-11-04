# Milestone 4C verification ? 2026-10-30

Core editor phases A?G are implemented and exercised in the actual local application. Optional multi-selection/group transforms remain deferred. Dense-scene responsiveness has measurable limits; this is not a claim of uniform laptop performance.

## Implemented behavior and architecture

See [the editor contract](editor.md) for interaction rules and state architecture. Direct mesh dragging uses ray/plane intersections and a grab offset, with camera suppression, cancellation and one history transaction. Library cards create independent UUID instances through validated floor ghosts. Grid/floor and conservative envelope alignment are shared with XYZ and the actual-footprint SVG editor. Top/Split views share the same draft and temporary pose, preserve Y, and expose height filters. History covers object changes, is bounded to 100 entries/8 MiB, and clears at save/version/scope boundaries. X-Ray and coordinate measurements are transient. Single-object duplicate/copy/paste clears tracking references and creates unplaced copies.

No backend, schema, authorization or packing algorithm changes were needed. Existing authoritative footprint collision policies remain: polygon footprints including concavity, conservative circumscribed 64-sided cylinders, upright floor-only custom shapes, and existing supported BOX stacking. Snapping does not replace validation.

## Executed verification

| Suite | Result |
|---|---:|
| Baseline backend / frontend | 106 / 49 passed |
| Final backend, including PostgreSQL security/RLS | 106 passed, no failures/errors/skips |
| Final frontend | 74 passed across 15 files |
| TypeScript and Vite production build | passed |
| New full editor browser journey | 15 passed, no page errors |
| Editor saved layout after real backend restart | passed |
| Existing manual browser | 24 passed |
| Shape Studio | 15 passed |
| Existing optimization, Truck/Pallet/Container | 19 passed |
| SaaS permissions/tenancy | 13 passed |
| Individual identity / 100 labels | 11 passed |
| Scene Explorer / inspector | 12 passed |
| XYZ dragging, labels and Escape | 10 passed |
| Mixed optimization / L recess | 8 passed |
| Shape selection | 3 passed |
| Sketch padding | 8 passed |

The full editor journey uses actual mesh pointer events, native catalog drag/drop, invalid previews, horizontal/vertical movement, alignment guides, one-entry undo/redo, independent instance metadata, SVG concavity, stacked-level editing, resize, X-Ray, real measurements, save/refresh, mixed preview/cancel/accept and stale-version handling. VIEWER mutation attempts and organization-state clearing are exercised. Backend restart compares the complete accepted saved snapshot. Temporary legacy Demo test access was revoked after regressions.

Reproduce with the app running:

```powershell
Set-Location frontend
npm.cmd test
npm.cmd run build
Set-Location ..
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven mvn --batch-mode --no-transfer-progress test
node scripts/validate-editor-4c.mjs --drops --snap --history --top --tools --full
node scripts/benchmark-editor-4c.mjs
# Restart Spring, then:
node scripts/validate-editor-4c.mjs --reopen
```

## Actual browser evidence

Evidence is local and intentionally ignored by Git. No credentials are included in source control.

- [Direct mesh drag](../.local/editor-4c/direct-drag.png)
- [Synchronized Split View](../.local/editor-4c/split-view.png)
- [Library ghost](../.local/editor-4c/library-ghost.png)
- [Alignment guide](../.local/editor-4c/alignment.png)
- [X-Ray](../.local/editor-4c/xray.png)
- [2D measurement](../.local/editor-4c/measurement-2d.png), [3D measurement](../.local/editor-4c/measurement-3d.png)
- [Accepted mixed optimization](../.local/editor-4c/optimized.png)
- [100-object split scene](../.local/editor-4c/performance-100-split.png)
- Raw evidence: `.local/editor-4c/results.json`, `restart-results.json`, `backend-summary.json`, `performance.json`, `data-integrity.json` and `restart.json`.

The final saved demonstration is project `671e50ac-1988-412c-afcb-1c7215433c1e`, version 6, with 9 independent objects. Sign in using the local private acceptance account in `.local/editor-4c/account.json`, then open `/studio/671e50ac-1988-412c-afcb-1c7215433c1e`. Do not publish that credentials file.

## Performance measured, not inferred

Windows, Java 21 native backend, installed headless Chrome using SwiftShader, 1800?1200, mixed geometries, Split View with labels. Three real six-move pointer gestures per size, each undone. The timing is input-to-inspector latency including Playwright transport and all six moves, not a per-frame render time. Persisted objects were unchanged by the benchmark.

| Objects | Median gesture latency | Static rAF median / p95 |
|---|---:|---:|
| 10 | 83.3 ms | 6.1 / 6.2 ms |
| 50 | 536.4 ms | 6.1 / 12.2 ms |
| 100 | 936.6 ms | 6.3 / 12.3 ms |

Static rAF callbacks are not GPU FPS. Results vary with system load. Dense 50/100-object interaction exhibits visible latency in this software-rendered environment and needs further profiling before a broad performance claim. Fixed geometry/pair validation is cached during gestures; pointer publication is coalesced per animation frame, meshes retain geometry buffers, and history only records completed actions. Remaining work includes reducing large-scene React/DOM labels and validation/render scheduling cost.

## Safety and source restoration

The main `.git` remains protected by its existing deny ACL and was not reset, replaced or written. Baseline source checkpoint: `.local/checkpoints/pre-m4c.git`, commit `bbcf55cacfc9386e927ee3210439cebd4c860d45`, verified with `git fsck --full`. Final source checkpoint: `.local/checkpoints/m4c-verified.git`, also verified; its HEAD is the delivered source. A focused binary-capable patch is `.local/editor-4c/source.patch` and changed files are recorded in `.local/editor-4c/changed-files.txt`.

Restore a checkpoint by cloning it into a NEW directory, never over the current workspace or its protected `.git`:

```powershell
git clone .local/checkpoints/m4c-verified.git .local/restores/m4c-review
# Or clone pre-m4c.git into a different new directory for the original source.
```

PostgreSQL backup: `.local/backups/pre-m4c.dump`, SHA256 `D3FC7598F17D8D85B91824FCBF53B8E1C65C2078FB255CA70751C535890B60B2`. It was successfully restored to separate database `spacium_m4c_backup_verify`; the live database was never replaced. Per-ID full-row hashes confirmed all 136 original projects, 30 library items and 35 shape templates unchanged. New private test records were added. To inspect/restore backups, create a separate destination database and use `pg_restore --exit-on-error`; do not target the live `spacium` database. Source checkpoints exclude ignored secrets, dependencies, build output, screenshots and database backups, which must be retained separately.

## Exact startup

Existing `.env`, roles, database and built JAR are retained. From the repository root, use these commands in one PowerShell terminal (do not start a duplicate backend if it is already running):

```powershell
docker compose up -d --wait
$settings = ConvertFrom-StringData (Get-Content .env -Raw)
$env:DB_URL = "jdbc:postgresql://localhost:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
$env:DB_USER = 'spacium_runtime'
$env:DB_PASSWORD = $settings.RUNTIME_DB_PASSWORD
$env:MIGRATION_DB_USER = 'spacium_migrator'
$env:MIGRATION_DB_PASSWORD = $settings.MIGRATION_DB_PASSWORD
java -jar backend/target/spacium-0.1.0-SNAPSHOT.jar
```

In a second terminal:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. Spring is on 8080 and Vite proxies `/api`. Both are left running for acceptance. For a new source checkout/build, follow the full Windows setup in [README](../README.md); stop Spring before rebuilding its JAR. Do not recreate or overwrite the live database.

## Known limitations

- Single-object selection/transforms; Ctrl-click multi-selection, grouping and select-all are deferred. Clipboard is internal to the current editing session.
- Custom-shape alignment uses envelopes, not exact curved/concave surface snapping. Actual collision validation still uses footprints. Drops target the floor; supported BOX height can be edited through explicit vertical drag, XYZ or coordinates.
- Invalid direct/drop moves are rejected; numeric/XYZ editing retains the existing invalid-draft workflow with save blocked. No unsupported custom stacking or arbitrary tilt is added.
- X-Ray is material transparency, without section planes or click-through cycling. Use Explorer to select obscured objects.
- Measurements use picked world coordinates; visual picking depends on view and rendered tessellation. They are not surveying-grade surface measurements and do not follow moved objects.
- History is intentionally cleared after a successful save or accepted optimization to avoid reversing persisted transactions with stale versions.
- Dense-scene performance and the existing large Three.js build chunk remain limitations. No Milestone 5, Room Planner, new optimizer or unrelated backend feature was introduced.
