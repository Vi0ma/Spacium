# Milestone 4B.2 verification - 2026-10-30

Local acceptance of the real mixed upright geometry engine. This record supersedes the earlier Milestone 4B AABB/manual-only policy. No Milestone 4C features were introduced.

## Inspection and baseline

Inspected the existing architecture, geometry, optimization, API, security and latest verification records; Java ExtremePointPacker, ShapeGeometry, Geometry and SolutionValidator; frontend source validation, actual Three.js extrusion/yaw rendering, inspector, labels, preview/cancel/versioned acceptance; ProjectService lock/version checks; tenant context/transaction infrastructure, RBAC and PostgreSQL FORCE RLS.

Confirmed: BOX supported six allowed dimension permutations; custom shapes supported only upright XYZ and proper positive 90-degree Y yaw ZYX. Custom shapes were rendered/persisted but explicitly rejected by the optimizer and collided using enclosing AABBs. No existing custom optimization compatibility was assumed.

Before engine changes: frontend **41 tests passed**; backend **81 tests passed**, no skips, using the dedicated real PostgreSQL test database. PostgreSQL was initially stopped and was started without resetting its volume. Initial sandbox Docker access failed; authorized Docker access was then used. No database/schema reset occurred.

## Data safety

The main `.git` has explicit write-deny ACL entries; all project source was untracked there. Its metadata and ACLs were left intact. A separate real bare repository with this directory as work tree preserves the complete source at `.local/checkpoints/pre-m4b2.git`, commit **6add34abea5d167b1436f94788a702aacce5c1c3**; `git fsck --full` passed. No source reset or destructive metadata replacement was used.

The final source is independently checkpointed in `.local/checkpoints/m4b2-verified.git`, with the original source also available on its `pre-m4b2` branch. Integrity checks pass and its work tree is clean. A focused complete patch, including new files, is retained at `.local/mixed-validation/source.patch`. Git line-ending normalization is consistent with the original checkpoint; no unrelated source changes are included.

Before algorithm changes, created `.local/backups/pre-m4b2.dump`, a PostgreSQL custom-format archive. SHA-256:

`72DCD8E8FCD1524E35C581858781825533271804BF8838B159F337D52AC8CF3F`

Verified archive contents, then restored with `pg_restore --exit-on-error` into the separate database `spacium_m4b2_backup_verify`. Original/live full-row aggregate hashes matched immediately:

| Table | Original rows | Full-row aggregate MD5 |
| --- | ---: | --- |
| projects | 113 | e46aeaa05b0b3d7792f802e49c7ce285 |
| library_items | 27 | ab3c97fd994ea9e002bded389e2ec446 |
| shape_templates | 29 | f05cf2839388691a53521b56a2f5e78b |

A later per-ID full-row hash comparison against the restored backup confirmed every original row in all three tables was still present and unchanged after browser acceptance. Tests added independent fixtures. Evidence: `.local/mixed-validation/data-integrity.json`. No schema migration, existing geometry rewrite or credential/authorization change was required; Flyway remains at V7.

## Implemented and verified policies

- Integer AABB/Y broad phase, preserved exact BOX fast path, followed by validated JTS 1.20.0 polygon intersection for supported custom footprints.
- Actual concave polygon occupancy: the L recess is free space. Positive footprint intersection above 0.000001 mm^2 plus positive vertical overlap is collision; boundary contact is valid.
- Cylinder occupancy is a conservative circumscribed 64-gon independent of display segments. Analytic cylinder volume is used for metrics. This is an approximation, not mathematically exact circle collision. See [geometry.md](geometry.md) for the construction and maximum radial excess.
- Proper custom yaw matches the renderer. Both custom yaw options survive equal-envelope dimensions. No arbitrary tilt was enabled.
- Deterministic geometry contacts supplement the preserved extreme-point algorithm; coarse and detailed candidate budgets are separated. Every input is attempted or precisely rejected; every unplaced UUID remains in inventory. No random repositioning or UI simulation exists.
- Bounds, payload, allowed orientations, locks, fragility, floor-only custom shapes and original BOX-only support/stacking are enforced. Custom shapes cannot support boxes.
- Independent result validation compares complete source definitions, metadata, flags, identity and locked records. Manual saves and optimization acceptance use the same authoritative Geometry validator.
- Frontend matching footprints/triangle clipping provide live validation; actual source volumes are used before/after. The backend decides whether a save is valid.
- Preview is separate from persisted/editor source data. Cancel restores the source; explicit acceptance uses the existing versioned PUT and backend validation. Stale saves fail with 409. VIEWER writes and computation fail with 403.

## Automated results

| Suite | Result | Evidence |
| --- | --- | --- |
| Complete Maven build/verify | **106 passed**, zero failures/errors/skips | `backend/target/surefire-reports/`, `.local/mixed-validation/backend-summary.json` |
| Frontend Vitest | **49 passed**, 9 files | Includes 8 new mirrored footprint tests |
| TypeScript/Vite production build | PASS | Existing large Three.js bundle warning remains |
| Mixed browser acceptance | **8 checks passed** | `.local/mixed-validation/results.json` |
| Mixed backend restart | **3 checks passed** | `.local/mixed-validation/restart-results.json` |
| Shape Studio browser | **15 checks passed** | `.local/shape-validation/results.json` |
| Shape source restart | **3 checks passed** | `.local/shape-validation/restart-results.json` |
| Existing BOX optimization, all scenarios | **19 checks passed** | `.local/optimization-validation/results.json` |
| BOX optimization restart | **4 checks passed** | `.local/optimization-validation/restart-results.json` |
| Existing manual project workflow | **24 checks passed** | `.local/validation/browser-results.json` |
| Manual restart, all scenarios | **3 projects passed** | `.local/validation/restart-results.json` |
| Identity/labels, including 100 objects | **11 checks passed** | `.local/identity-validation/results.json` |
| Identity restart | **3 checks passed** | `.local/identity-validation/restart-results.json` |
| SaaS/authentication/CSRF/RBAC/isolation | **13 checks passed** | `.local/saas-validation/results.json` |
| SaaS session/isolation restart | **3 checks passed** | `.local/saas-validation/restart-results.json` |
| Scene Explorer/inspector/hierarchy | **12 checks passed** | `.local/scene-validation/results.json` |
| Actual mouse dragging with labels | **9 checks passed** | `.local/drag-validation/results.json` |
| Actual custom mesh selection/inspection | **3 checks passed** | `.local/shape-validation/selection.json` |
| Sketch viewport/padding/snapping | **8 checks passed** | `.local/sketch-padding/results.json` |
| 100-shape browser rendering and real mixed preview/cancel | PASS, **100/100 placed** | `.local/shape-validation/performance.json`, `.local/mixed-validation/performance-preview-100.png` |

All listed browser suites finished without unhandled browser errors. Existing tests were retained; assertions that explicitly required rejecting custom optimization were updated to require a valid mixed result, rather than disabled. The algorithm ID assertion was updated to the actual V2 implementation.

Backend coverage includes the ten requested collision categories (box, cylinder, prism, concavity, exact recess, touching, Y separation, invalid polygons, large-coordinate/numerical cases), original stacking/fragility/weight/locks, each custom geometry, mixed inputs, yaw, floor-only constraints, determinism, full identity conservation and unplaced retention. The API test independently saves the exact locked-L/150-box arrangement and rejects one millimeter of arm penetration without modifying the saved project.

During verification: fine curved-contact candidates initially crowded out coarse anchors; separate budgets and fresh per-object pools corrected this, with 100/100 placed on the benchmark below. Windows initially prevented a rebuild while the running JAR was locked; stopped only the task-owned backend before rebuilding. A new test initially compared JSON integer/long node types instead of domain objects; it now compares full typed records. A preview unit encoding issue and remaining box-only help/benchmark assertions were corrected. Final tests include these fixes.

## Actual optimization performance

Final Maven run, one local shared JVM; Java 21.0.10 in `maven:3.9.12-eclipse-temurin-21`, Docker Desktop Linux containers on Windows, host Intel Core i7-13620H (10 cores / 16 logical processors). These are measured local test timings, not portable latency guarantees.

Space: 2400 x 2000 x 6000 mm, 1,000,000 g payload. Inventory cycles between 150 x 200 x 150 boxes, radius-100/height-200 cylinders, 300 x 300 triangular bases extruded 200, and the 600 x 600 L extruded 200. One cylinder is locked. Inventory uses stable UUIDs and source-based volumes.

| Objects | Placed | Engine ms | Generated positions | Evaluated tuples | Collision pair checks | Actual utilization % | Search limited |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 10 | 10 | 120.749 | 1,824 | 1,195 | 3,684 | 0.468228 | No |
| 25 | 25 | 749.992 | 13,737 | 13,159 | 65,408 | 1.267300 | No |
| 50 | 50 | 1663.910 | 49,239 | 46,161 | 371,632 | 2.544033 | Yes |
| 100 | 100 | 5179.355 | 140,534 | 157,167 | 2,137,007 | 5.189513 | Yes |

Counters are defined in [optimization.md](optimization.md). Generated positions count unique retained positions within each moving object's pool, summed over processed objects; a position reused for different objects counts separately. Collision pair checks include broad-phase rejections and exclude independent final validation. Search-limited results are disclosed even when every object was placed. Raw evidence: `.local/mixed-validation/backend-benchmarks.txt` and Maven XML system output.

Preserved BOX benchmark, same final run: 5/20/50/100 objects all placed in 0.597/1.941/9.314/28.087 ms. The more expensive mixed engine performs polygon construction/validation, JTS overlays and additional contact generation. Linear occupied-object scans and high-vertex concave overlays are known bottlenecks. No spatial-index speedup, exhaustive search or optimal-density claim is made. Candidate/evaluation limits and the 128-vertex hard cap are deterministic safeguards.

Additional actual browser/native-backend measurement: 100 objects (25 of each type), 6000 x 2000 x 6000 mm space, all 100 placed; engine **10,334.2173 ms**, 134,294 generated positions, 223,719 evaluated tuples, 4,006,756 collision checks, **0.8126106009437355%** actual utilization, searchLimited=true. This separate dataset uses 200-mm envelopes and different cylinder/prism/L geometry; its timing is not interchangeable with the Maven table. The browser displayed the actual computed preview and cancel preserved the exact persisted source objects. Native Windows Java 21, installed headless Chrome/SwiftShader, 1800 x 1100. Create API 81 ms; 3-second animation samples: 160.42 callbacks/s labels off, 163.25 on, median 6.1 ms/p95 6.2 ms for both. These are browser animation callback measurements, not GPU FPS guarantees. All 100 label nodes existed, 23 fit after decluttering, and disabling took 302 ms. No browser errors. The benchmark's earlier assertion requiring custom packing to be disabled was updated to the new supported behavior.

## Acceptance demonstration

Created a private real PostgreSQL project with a locked 600-mm L fixture, two individually named cylinders, a triangular prism and three individually referenced boxes, including fragile cargo. Initial placements were valid but scattered. The actual server preview places **7/7**, leaves **0** unplaced, preserves the locked L, and places boxes inside its recess. Six object poses change.

Actual placed/inventory volume: **270,347,775.9903714 mm^3** (0.2703477759903714 m^3); loaded/inventory weight: **9,100 g**; space volume: **12.96 m^3**; utilization: approximately **2.09%**. Before and after both have seven objects placed, so utilization is honestly unchanged. Preview reports the actual changed-pose count instead of a fabricated improvement percentage. Captured engine time: **212.8003 ms**; execution time varies between calls.

Project UUID: `8bb2922f-dc3b-46a7-8195-7d8154ac2e04`. Final saved snapshot, initial snapshot, source definitions, metrics and checks are in `.local/mixed-validation/results.json`. Reproducible authenticated preview request and actual captured response are in `samples/optimization/mixed-input.json` and `mixed-result.json`.

Verified cancellation without persistence changes; deterministic repeated preview; explicit acceptance; refresh; Scene Explorer/inspector and correct per-UUID labels; complete metadata/geometry/appearance preservation; duplication; stale version protection; VIEWER refusal; foreign organization denial; and a real backend process restart with saved JDBC sessions. Restart evidence includes `.local/mixed-validation/backend-restart.txt` and `restart-results.json`.

Actual screenshots, visually inspected:

- [Scattered initial placement](../.local/mixed-validation/before.png)
- [Real preview and metrics](../.local/mixed-validation/preview.png)
- [Accepted arrangement and inspector](../.local/mixed-validation/accepted.png)
- [Focused L recess with actual boxes and labels](../.local/mixed-validation/recess.png)

For manual acceptance, open **http://127.0.0.1:5173**. The private demo test account is retained only in ignored `.local/mixed-validation/account.json`; use it to sign in and open the project above. Session fixtures are also ignored and never stored in application frontend localStorage. No default/public account was added.

## Security and limits

All six organization-owned tables still have ENABLE and FORCE RLS: projects, library_items, shape_templates, organizations, organization_memberships and audit_events. The real restricted runtime datasource tests exercise direct foreign read/write isolation, role restrictions, missing scope and pooled connection reuse. No security, CSRF, tenant transaction or database-role bypass was introduced. Browser acceptance independently verifies Viewer preview/save refusal and foreign scope denial. Temporary legacy Demo test access is revoked after regression work.

Exactness: BOX tests use exact integer intervals/envelopes. Polygon collision uses actual contours with floating-point JTS/triangle clipping and an explicit area tolerance, not a symbolic exact arithmetic guarantee. Cylinder collision is the documented conservative 64-gon approximation; reported volume is analytic. Small physically valid curved gaps can therefore be rejected. At maximum permitted radius, the conservative radial excess can be about 603 mm; see geometry.md.

Custom shapes are upright, floor-only, non-stackable and cannot support cargo. Only XYZ and one 90-degree yaw are available. No arbitrary tilt, holes, arcs, multiple contours, imported meshes, engineering stability, strength, bridging or global optimum guarantee is implemented. Candidate truncation can miss feasible placements; unplaced explanations distinguish that from provable dimension violations and remaining payload limits. Remaining volume/payload are theoretical aggregate bounds, not predictions of extra item capacity.

The existing large Three.js production bundle warning remains. Public deployment hardening limits from the SaaS verification still apply. The app is left running locally at 127.0.0.1:5173, Spring at 127.0.0.1:8080 and PostgreSQL at its existing localhost port.

Reproduce with the existing README setup, then `docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven`, frontend `npm.cmd test` and `npm.cmd run build`, and `node scripts/validate-mixed-optimization.mjs`. After restarting Spring, run it with `--reopen`. Existing regression commands remain available; no test skips or fake successful responses are required.
