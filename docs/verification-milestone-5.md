# Milestone 5 delivery and verification

Verified locally on 2026-10-30. The custom-space workflow is implemented in the existing application. Supported behavior, architecture and geometric limitations are specified in [spaces.md](spaces.md). No separate furniture model, replacement optimizer or unrelated module was introduced.

## Delivered features

- CUSTOM project creation with a quick rectangle or a real concave floorplan, name, description, height and payload limit.
- Reused interactive sketching: draw/close/reopen, add/move/delete vertices, coordinate editing, snapping, local undo/redo, fit and mm/m bounds display.
- Actual polygon floor mesh and outward translucent boundary walls. Configurable wall thickness is visual; physical internal walls use explicit thick WALL obstacles.
- Independent structural UUIDs for rectangular/circular columns, blocks and wall segments; numeric movement/dimensions/yaw, selection in either view, duplicate, delete and locks.
- Global polygon NO_PLACEMENT zones spanning full usable height, plus named/colored VISUAL_ZONE regions with no physical restriction. Visibility never changes occupancy.
- Shared authoritative floor containment, structural collision and forbidden-area validation across manual editing, drops, previews, acceptance and save.
- The preserved ExtremePointPacker now generates boundary/obstacle/zone contacts and validates actual room occupancy, with deterministic bounded search and retained unplaced identities.
- Actual gross area/volume, union-deducted usable floor and an explicitly conservative usable-volume approximation in Optimization Lab.
- Existing Direct Drag, XYZ, library drops, Top/Split views, inspector, Explorer, labels, snapping, history, X-Ray and measurement remain integrated. Applied structural edits are one history action; staged edits do not silently move inventory.

## Executed tests

| Verification | Result |
|---|---:|
| Pre-change backend / frontend baseline | 106 / 74 passed |
| Fresh pre-change 4C drag/save browser baseline | 5 passed |
| Final complete backend suite, including PostgreSQL and RLS | 122 passed; 0 failures/errors/skips |
| Final complete frontend suite | 80 passed, 16 files |
| TypeScript and production Vite build | passed |
| Custom-space UI journey | 10 passed, no page errors |
| Custom-space full snapshot after real backend restart | passed |
| Existing manual Truck/Pallet/Container browser workflows | 24 passed |
| Existing optimization preview/cancel/accept | 19 passed |
| Shape Studio | 15 passed |
| Scene Explorer / inspector | 12 passed |
| Individual metadata / labels | 11 passed |
| XYZ dragging, labels, Escape and read-only | 10 passed |
| Mixed packing / L recess | 8 passed |
| Shape selection | 3 passed |
| Sketch padding / precise dragging | 8 passed |
| SaaS roles / isolation / sessions | 13 passed |
| Full Milestone 4C editor journey | 15 passed |

All eleven prior-milestone browser scripts exited successfully; `.local/m5/regressions.json` and per-suite logs record the executions. Existing shape/scene/identity/sketch result counts include their final no-browser-error assertion, which does not print a PASS line. Additional post-restart scripts passed for custom shapes, identity/labels, mixed packing, all three rectangular optimized scenarios, manual project reopen and two authenticated SaaS sessions. Temporary explicit Demo QA membership was revoked afterward.

New backend tests cover actual L containment/area/volume, invalid topology, columns/walls, touching boundaries, circular occupancy, full-height versus visual zones, exclusion unions, mixed deterministic packing, locked inventory, unplaced retention, BOX support and floor-only custom shapes. The API test checks custom aggregate save/load/duplicate, structural penetration, structural locks and conflicts, while a legacy response assertion protects omission of absent definitions. New frontend tests cover matching geometry and structural history. Existing geometry tolerance and security suites remain passing.

The actual custom-space journey creates a rectangle through Create Project, draws a six-vertex L in the UI, adds columns/wall/zones, moves a persisted obstacle with undo/redo, duplicates/locks/unlocks/deletes an independent structural instance, performs native library dropping, rejects recess/forbidden placements, moves inventory in 2D and 3D, blocks saving on column penetration, previews/cancels/accepts real mixed optimization, refreshes and tests Viewer/cross-tenant restrictions. Complete identity and locked-record comparisons accompany acceptance.

Issues found and corrected during verification: legacy `definition: null` serialization changed old response shapes (now omitted); structural Html label portals caused a DOM removal error (removed; structural names remain in builder/top titles); topology checks originally preceded cheap candidate rejection (reordered and prepared). Early browser fixture failures caused by expired sessions, offscreen sketch clicks, resize timing and a moved-column contact test were corrected without weakening geometry rules. Boundary-only contact remains valid.

## Persisted acceptance demonstration

Project **CUSTOM ROOM - Milestone 5**, UUID `eb10268b-c400-4109-b791-6130a205375b`, saved version **11**. It contains a 27 m^2 L-shaped room at 2800 mm height, rectangular and circular columns, a physical internal wall, an entry prohibition and a separate visual working area. Seven named/referenced inventory objects include boxes, a cylinder, a triangular prism and a concave L; the original carton is locked.

Sign in using the private acceptance credentials retained only in `.local/m5/account.json`, then open `/studio/PROJECT_UUID` using the ID above. The record remains available for manual acceptance. No credentials are committed or printed in this report.

Real screenshots:

- [Floorplan Builder](../.local/m5/floorplan-builder.png)
- [L floorplan and synchronized views](../.local/m5/floorplan.png)
- [Actual 3D room after restart](../.local/m5/room-3d.png)
- [Direct 3D mesh drag](../.local/m5/direct-drag.png)
- [Library drop](../.local/m5/library-drop.png) and [rejected placement](../.local/m5/invalid-placement.png)
- [Calculated optimization preview](../.local/m5/optimization-preview.png)
- [Accepted optimized Split View](../.local/m5/optimized.png)
- [Reopened persisted arrangement](../.local/m5/reopened.png)
- [100-object Split View](../.local/m5/performance-100-split.png)

Authoritative demo capacity:

Gross floor **27.000 m^2**, usable floor **26.239257 m^2**, gross volume **75.600 m^3**, conservative usable-volume approximation **73.469921 m^3**. All **7** inventory objects placed, **0** unplaced, **0.569398 m^3** actual placed source volume, **7 kg** loaded and **0.753172%** gross-volume utilization. Obstacles are excluded from inventory totals. A read-only recomputation of the same saved layout took **144.611 ms**; this is a measured run, not a guaranteed response time.

## Measured performance and profiling

Windows, native Java 21 backend, PostgreSQL 17 in Docker Desktop, installed headless Chrome/SwiftShader, 1800x1200, Vite development server. Each scene has equally cycled mixed source geometries, actual L room geometry, two fixed columns and one forbidden zone. Three native six-move **100 mm** SVG gestures per inventory size, each undone. Input-to-inspector timing includes Playwright transport and all six moves; it is not per-frame latency. The 100-object custom run also has CPU sampling enabled. Static rAF callbacks are not GPU FPS. Rendering, room scale, software GPU and sampling overhead limit direct comparisons.

| Inventory | Custom gesture median | Rectangular control median | Custom static rAF median / p95 | Actual pack time | Placed | Generated positions | Inventory pair probes | Utilization |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 86.8 ms | 157.0 ms | 6.1 / 6.2 ms | 45.2 ms | 10 | 5035 | 1491 | 0.0519% |
| 50 | 119.1 ms | 142.1 ms | 6.1 / 6.2 ms | 1253.5 ms | 50 | 52860 | 346266 | 0.2510% |
| 100 | 369.3 ms | 224.1 ms | 6.1 / 6.2 ms | 7536.6 ms | 100 | 161372 | 5469790 | 0.4975% |

An additional **50-obstacle** scene (25 boxes and 25 circular columns), one forbidden zone and 10 inventory objects measured **106.9 ms** median gesture latency and **159.4 ms** packing time, placing all 10, with **26819** generated positions.

The sampled 100-object profile attributes substantial self time to React development JSX/element creation, with geometry intersection/clipping and material updates also present. Static polygon/triangle caches, broad-phase envelope rejection, prepared JTS floor geometry, cheap inventory rejection before room operations, retained mesh buffers and existing per-frame gesture coalescing prevent unnecessary heavy reconstruction. Dense scenes still show measurable input latency and need production-mode/hardware-GPU profiling before a broad performance guarantee. No universal improvement percentage is claimed against older 4C measurements, whose gesture distance and environment/load differed.

Raw measurements and profile summary: `.local/m5/performance.json`, `.local/m5/structures/performance.json` and `.local/editor-4c/performance.json`. The existing collision counter counts inventory pair probes; static exclusions are included in elapsed time, not that counter. Packing is deterministic and bounded, not globally optimal. The benchmark verifies that persisted source objects were unchanged.

## Safety, schema and checkpoints

The protected main `.git` was never reset, replaced or written. Verified pre-milestone source: `.local/checkpoints/pre-m5.git`, commit `49fe554b672fc5ea5ffb00610f4c67429b990a1c`; `git fsck --full` passed. Final verified source: `.local/checkpoints/m5-verified.git`, whose master HEAD is the delivered source. Its `pre-m5` branch retains the baseline. `.local/m5/source.patch` and `.local/m5/changed-files.txt` provide the focused review artifact and exact file list.

PostgreSQL backup `.local/backups/pre-m5.dump`, SHA256 `DDC335F0A56179C738B24E97806C57FF893658BB8931DBE9D6EE21011777D7C9`, was restored with `pg_restore --exit-on-error` to **separate database `spacium_m5_backup_verify`** before changes. The live database was not replaced. Per-ID full-row hashes confirm all **198 original projects, 49 library items and 70 shape templates** remain unchanged. New private test records were added. All six protected tables retain ENABLE/FORCE RLS. V8 only broadens the existing project scenario CHECK to include CUSTOM, transactionally; it neither rewrites geometry nor changes tenant policies. Legacy spaces omit the optional definition field on serialization.

Restore source into a NEW directory, never over the protected repository:

```powershell
git clone .local/checkpoints/m5-verified.git .local/restores/m5-review
# For pre-milestone review, clone pre-m5.git to another new directory.
```

Checkpoints exclude ignored credentials, dependencies, JARs, screenshots and backups; retain those separately. To inspect a database backup, create a separate destination database and restore there. Do not target live `spacium`, and do not point the pre-M5 application at newer CUSTOM records; use a separate restored pre-M5 database for historical review.

## Files and architecture

- Backend `SpaceGeometry.java` and `Geometry.java`: versioned structure/zone model, validation, prepared occupancy and union metrics.
- `ScenarioRegistry`, `ProjectService`, `OptimizationController`, `ExtremePointPacker` and `PackingModel`: CUSTOM creation/persistence/locks, shared preview rules, bounded room contacts and capacity response.
- Flyway `V8__custom_space_scenario.sql`: additive scenario constraint.
- `frontend/src/spaces/`: model, cached validation, builder, staged integration, actual 3D floor/walls/structures, transient visibility/selection and unit tests.
- Existing Projects, Studio, TopView, Viewport, ObjectProperties, geometry/footprints, snapping placement checks, optimization metrics and editor-tool reset: shared integration without a second editable project model.
- Sketcher adds explicit fit and optional origin-preserving closure for global zone coordinates; default Shape Studio behavior is retained.
- New `validate-spaces.mjs`, `benchmark-spaces.mjs`; existing benchmark explicitly selects Direct Drag and uses a gesture larger than the click threshold. Backend/front regression tests and README/architecture/API/geometry/optimization/editor documentation are updated. See the exact changed-file artifact above.

## Exact startup and verification commands

The app is left running at **http://127.0.0.1:5173**, with Spring on 8080. Retain the existing `.env`, roles and database. Do not start duplicate servers. For a stopped existing installation, from the repository root in PowerShell:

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

Second terminal:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Reproduce tests with services running (stop Spring before rebuilding its JAR):

```powershell
# Backend suite alone does not replace the running JAR.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven mvn --batch-mode --no-transfer-progress test
Set-Location frontend
npm.cmd test
npm.cmd run build
Set-Location ..
node scripts/validate-spaces.mjs
node scripts/benchmark-spaces.mjs
node scripts/benchmark-spaces.mjs --structures
# After a real Spring restart and readiness:
node scripts/validate-spaces.mjs --reopen
```

For a new source checkout/build, follow the existing full Windows setup in [README](../README.md). It provisions separate runtime/migrator roles and an isolated test database. Do not overwrite the live database with test data.

## Explicit limitations

- One simple polygon, no holes/multiple floors. Coordinates remain integer mm; meters are a display conversion.
- Boundary walls are translucent outward visual segment boxes, with simple joins. Physical internal walls are explicit upright BOX obstacles with XYZ/90-degree yaw. Detailed doors, windows, arbitrary angled internal wall editing and architectural miters are deferred.
- Structural transforms use staged numeric properties; direct mesh/plan dragging remains an inventory tool. Apply is one history transaction and Save is explicit. Unapplied staged edits are not persisted.
- Forbidden zones span the full usable height. Visual zones impose no constraint. No category, circulation/pathfinding or access-opening guarantees are claimed.
- Obstacles are fixed non-supporting exclusions. Custom inventory retains floor-only, non-stackable and upright limitations; existing BOX support rules are retained.
- Usable volume is a conservative full-height footprint extrusion, not exact free 3D volume around short obstacles. Cylinder occupancy/area deductions are conservative 64-gon approximations, while source volumes are analytic.
- JTS polygon operations use floating-point topology and a documented area tolerance; no symbolic-exact arithmetic or global packing optimality is claimed.
- Existing single-object selection, internal clipboard, save-barrier history, basic X-Ray and point-picking measurement limits remain. No GLB/GLTF importer or decorative future controls were added.
- Dense development-mode scenes and the existing large Three.js production chunk remain performance limitations. No unrelated milestone was started.
