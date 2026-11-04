Latest delivery: [Milestone 5 custom spaces](verification-milestone-5.md).

Latest editor delivery: [Milestone 4C verification](verification-milestone-4c.md).

# SPACIUM verification record

Latest acceptance: [Milestone 4B.2 mixed-geometry optimization](verification-milestone-4b2.md), 2026-10-30. Backend 106 tests and frontend 49 tests pass; real mixed preview/cancel/accept, PostgreSQL/backend restart, tenant isolation, all earlier browser regressions, source checkpoint and restored backup are verified. Actual polygon footprint collisions and conservative cylinder proxies replace the older 4B AABB/manual-only policy recorded below. See the linked record for measured 10/25/50/100-object benchmarks, screenshots, source/data safety and geometric limitations. Earlier sections below are historical milestone evidence.

Current local acceptance: **Milestone 4B**. See the final Milestone 4B section below for current test counts, geometry policies and evidence. Earlier sections retain historical results.

## Milestone 3 verification

Verified locally on Windows, October 28, 2026. Ready for local acceptance; public production deployment remains unverified. Application: http://127.0.0.1:5173, Spring: 8080, PostgreSQL: 5432.

| Check | Result | Actual evidence |
| --- | --- | --- |
| Java 21 container Maven clean verify | PASS | 63 tests, zero failures/errors/skips: geometry 6, packing 26, optimization API 9, project workflow 4, SaaS security 18 |
| PostgreSQL integration | PASS | Separate spacium_test database, restricted runtime role and real FORCE RLS; operator credentials only for fixtures/inspection |
| Frontend tests | PASS | 15 tests: geometry, optimization, CSRF/API contract, session/cache isolation, empty successful responses |
| TypeScript/Vite production build | PASS | Completes; studio bundle size warning remains |
| SaaS browser workflow | PASS | 13 checks: real accounts, organizations, roles, private data, CSRF, switching, unsaved draft confirmation, logout and refresh |
| Manual 3D regression | PASS | 24 checks across Truck, Pallet and Container |
| Optimization regression | PASS | 19 checks: real packing, preview/cancel, accepted save, locks, unplaced inventory and refresh |
| Backend restart | PASS | SaaS 3 checks, optimization 4 checks, manual scenario reopening 3 checks |
| Production profile configuration | PASS | Starts without migration credentials; Secure/HttpOnly/SameSite=Lax cookie verified |
| Actual HTTPS/reverse proxy | UNVERIFIED | Local browser uses HTTP; no public deployment performed |
| Native Maven access | UNVERIFIED | Restricted environment; documented Maven/Java 21 container route passes |

## Security acceptance matrix

| Requirement | Result | Verification |
| --- | --- | --- |
| A creates/retrieves own projects | PASS | Authenticated API and browser |
| B cannot access A, including guessed UUID | PASS | Foreign reads/writes/delete/duplicate rejected |
| Duplication cannot cross tenants | PASS | Scoped source lookup and trusted destination tenant |
| Private library isolation | PASS | API, browser and runtime SQL |
| Optimization isolation | PASS | Preview requires editor membership; saved geometry protected as project data; persisted-run endpoints do not exist |
| Viewers cannot modify | PASS | Server 403 and read-only UI |
| Editors cannot manage members | PASS | Server 403 |
| Owners manage organization | PASS | Last-owner protection and admin-to-owner escalation checks |
| Dual membership switching | PASS | Organization-specific role, cache/editor reset, late-response rejection |
| Forged tenant identifiers | PASS | Header membership verified; body tenant rejected; query confers no authority |
| Direct runtime SQL isolation | PASS | SELECT/INSERT/UPDATE/DELETE policies and membership-aware write checks |
| Missing/invalid context | PASS | HTTP and direct SQL deny access |
| Pooled connection reuse | PASS | Commit/rollback/context removal; actual shared JPA/JDBC connection; no inherited thread scope |
| Runtime privileges | PASS | No superuser, BYPASSRLS, table ownership or migration-role membership; startup guard |
| Existing demo preserved | PASS | Backup restored separately; original 18 projects and 7 items preserved; content hashes matched after migration |
| Refresh/backend restart | PASS | JDBC sessions retain correct scope; saved geometry preserved |
| Milestones 1/2 regression | PASS | Authenticated full browser suites above |

Five owned tables have ENABLE and FORCE RLS: projects, library_items, organizations, organization_memberships, audit_events. Twenty runtime operation policies plus a narrow owner membership-lookup policy are installed. Users, JDBC sessions and Flyway metadata are global infrastructure. Future arrangement/run/report/custom-model tables do not yet exist and require the same protections before exposure.

Exact Windows startup, role provisioning and test commands: [README](../README.md). No test disables authentication or RLS. Temporary explicitly authorized Demo ADMIN access for legacy browser regression was revoked after validation; first real Demo ownership requires the documented operator command.

Evidence (ignored because account/session fixtures contain secrets): .local/saas-validation/results.json and restart-results.json; .local/validation/results.json and restart-results.json; .local/optimization-validation/results.json and restart-results.json; backend/target/surefire-reports/. Screenshot: .local/saas-validation/tenant-studio.png. Previous verification: [Milestone 2 archive](verification-milestone-2.md).

No reproducible failing test remains in final runs. Email invitations, verification, password recovery, MFA, public-service rate limits, monitoring and production security review remain unfinished. Membership management adds already registered accounts by email. Existing single-arrangement/stateless optimization limits remain unchanged. No globally optimal packing or physical-stability guarantee is made.

## 3D dragging fix — October 28, 2026

PASS: translation tool now starts enabled. Selecting an unlocked placed object attaches visible X/Y/Z handles. TransformControls objectChange updates integer-millimeter editor positions during dragging; existing live validation and versioned save remain authoritative. Drei suspends the default OrbitControls during transformation. Gizmo pointer interactions do not clear selection mid-drag. Viewer/preview/locked restrictions remain enforced.

Executed `node scripts/validate-dragging.mjs`: 8 checks pass using installed Chrome and real mouse input. Tests create a private organization through real registration, click the mesh, drag the X handle, verify live fields, select through Objects list and drag again, verify locking, reject floating/out-of-bounds saves, save and refresh, verify PostgreSQL positions, and check a second authenticated VIEWER cannot edit (UI and server 403). No browser errors. Evidence: `.local/drag-validation/results.json` and `dragged.png`. Screenshot visually inspected: all three colored translation handles visible. Frontend unit tests: 15 pass. Production build passes with the existing bundle-size warning. Backend/security policies and optimization engine were not changed by this fix; earlier full-suite results above remain their baseline.

## Milestone 4A — final acceptance, October 28, 2026

PASS: Scene Explorer and detailed rectangular-object inspector implemented on the existing Studio. No backend DTO, endpoint, schema, RLS or packing-engine change was needed. No new shape types are advertised.

| Automated check | Result | Actual run |
| --- | --- | --- |
| Backend compilation lifecycle and tests | PASS | `docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven mvn --batch-mode --no-transfer-progress test`; compile/testCompile up to date, 63 tests, 0 failures/errors/skips, BUILD SUCCESS |
| PostgreSQL security/persistence | PASS | Same 18 SaaS security tests plus project/optimization integration against separate spacium_test under restricted runtime role, FORCE RLS enabled |
| Frontend unit tests | PASS | 22 tests across 5 files; includes 7 new inventory/support/geometry-descriptor/editor-state tests |
| TypeScript production build | PASS | `npm.cmd run build`; existing studio bundle-size warning remains |
| Scene Explorer/inspector Playwright | PASS | `node scripts/validate-scene.mjs`: 12 checks, no browser errors |
| Mouse dragging Playwright | PASS | `node scripts/validate-dragging.mjs`: 8 checks, no browser errors |
| Manual M1 regression | PASS | `node scripts/validate-browser.mjs`: 24 checks, 0 failures |
| Optimization M2 regression | PASS | `node scripts/validate-optimization.mjs`: 19 checks across Truck, Pallet, Container |
| SaaS M3 regression | PASS | `node scripts/validate-saas.mjs`: 13 checks, 0 failures |

The older manual test assumed translation handles were disabled initially. It now explicitly enables the tool only when needed and uses the actual current gizmo scale. Mouse-projection tests wait for the resized canvas after selection. The scene test uses locale-independent volume matching and exact entry locators, because hierarchy descriptions also contain parent names. These changes preserve the real mouse and persistence assertions rather than bypassing failures. An initial sandbox-restricted Vite config read was resolved by rerunning the documented standalone build command successfully.

| Requested behavior | Result | Coverage |
| --- | --- | --- |
| 1–2 Every inventory object/unplaced accessible | PASS | Six-object browser fixture including floor, stacked, locked, fragile and unplaced objects; total/placed counts |
| 3 Search/filter | PASS | Name/SKU matching, unplaced filter, panel collapse; unit tests for other filters |
| 4–5 Selection synchronized | PASS | Explorer selection plus actual viewport clicks/double-clicks; selected entry assertions and mouse dragging |
| 6 Double-click inspector | PASS | Both mesh and list double-click with correct selected object |
| 7 Actual inspector values | PASS | Dimensions, volume, weight, SKU, flags and support names checked against fixture |
| 8 Position updates scene | PASS | Live mouse changes and numeric changes recompute hierarchy/rendering |
| 9 Dimensions trigger validation | PASS | Oversized footprint marks invalid and disables save; valid edited width persists |
| 10 Lock/unlock | PASS | Disabled position/size/gizmo, real locked mouse test, restored editing on unlock |
| 11–12 Support and movement | PASS | Exact face/rotated footprint unit tests; three-level tree, collapse/expand and moving parent reparenting/unsupported roots |
| 13 Camera focus | PASS | Rendered canvas changes; centered object receives real viewport double-click after focus |
| 14 Visibility not deletion | PASS | Rendered canvas changes, six inventory objects remain, hidden support still participates in validation |
| 15 Save/reopen properties | PASS | Real API save and browser refresh; PostgreSQL response retains width, weight, reference, allowed orientations and all stable IDs |
| 16 Viewer read-only | PASS | Detailed fields disabled; existing dragging suite also verifies server 403 |
| 17 Tenant switching clears private state | PASS | Selection/inspector/private inventory absent after switch; returning starts unselected; SaaS suite verifies authorization |
| 18 Optimization regression | PASS | 19 real preview/cancel/accept/persistence checks, all three scenarios |
| 19 Authentication/RLS | PASS | 63 backend tests include 18 PostgreSQL SaaS/security tests; 13 SaaS browser checks |
| 20 Existing mouse dragging | PASS | 8 focused checks plus manual orbit/zoom/gizmo regression |

Evidence: `.local/scene-validation/results.json`, `.local/scene-validation/scene-inspector.png` (visually inspected), `.local/drag-validation/results.json`, existing manual/optimization/SaaS evidence directories and `backend/target/surefire-reports/`. The test account's temporary Demo ADMIN access is revoked after regressions. Private acceptance fixtures remain in their own organizations; no existing user records were deleted.

Limitations: rectangular boxes only; exact full-footprint single-object support, not physical stability. Invalid ambiguous support selects the first geometrically matching inventory object. Filters show a flat list so descendants remain discoverable. Visibility and inspector/focus state are editor-session display preferences, intentionally not saved geometry. One existing arrangement per project remains. Production-hardening limitations from Milestone 3 are unchanged. No unresolved reproducible failure remains in final runs.

Relevant changes: `frontend/src/studio/SceneExplorer.tsx`, `BoxInspector.tsx`, `scene.ts`, `scene.test.ts`; integrated through `Studio.tsx`, `ObjectProperties.tsx`, `Viewport.tsx`; editor/UI state in `store.ts`, `auth.tsx`; shared support lookup in `geometry.ts`; styles in `styles.css`; browser coverage in `scripts/validate-scene.mjs`, `validate-dragging.mjs`, `validate-browser.mjs`. Setup is unchanged: follow the exact Windows PowerShell blocks in README. Frontend, Spring and PostgreSQL remain running.

## Milestone 4A.1 — final acceptance, October 28, 2026

PASS: independent instance display names, tracking references and plain-text notes, with optional viewport labels. Library definitions are unchanged. Existing geometry JSONB stores the additional fields; missing/null legacy metadata defaults to empty strings without a migration or backfill. Runtime RLS/authentication/roles/version checking remain enabled.

| Executed check | Result | Observed results |
| --- | --- | --- |
| Backend clean compilation/package/verify | PASS | Docker Maven Java 21 `clean verify`: 68 tests, zero failures/errors/skips; executable JAR packaged |
| Backend test breakdown | PASS | Geometry 6, object identity 4, packing 26, optimization API 9, project workflows 5, SaaS/RLS 18 |
| Frontend tests | PASS | 28 tests in 6 files, including identity edits, preservation/rejection at preview boundary and deterministic label layout |
| TypeScript/Vite production build | PASS | Build completes; existing studio bundle-size warning remains |
| Authenticated identity/labels browser suite | PASS | 11 checks, no browser errors, real registration/private organizations and PostgreSQL |
| Identity backend restart | PASS | 3 checks: full saved object snapshots survive restart, correct labels render, no browser errors |
| Labels-enabled real mouse dragging | PASS | 9 checks; object/gizmo mouse selection/drag, immediate fields, locked/Viewer checks, validated save and refresh |
| Scene Explorer/inspector regression | PASS | 12 checks |
| Optimization regression | PASS | 19 checks across Truck/Pallet/Container; 4 additional backend-restart checks |
| SaaS browser regression | PASS | 13 checks; 3 additional session/isolation restart checks |
| Manual project/3D regression | PASS | 24 checks including API validation/version conflicts and PostgreSQL save/reopen |

Initial new-browser testing found an unstable textarea accessible name when its wrapped label included populated notes; the textarea now has an explicit accessible label. An incomplete typed test fixture was corrected before the successful TypeScript build. Initial restart checks ran before Spring's JSON endpoint was ready; after readiness verification all passed, and the new identity suite now polls readiness before proceeding. No reproducible failure remains in final runs.

### Identity and safety coverage

- Two instances share SKU BOX-40, dimensions, weight and product rules while retaining distinct UUIDs/names/references/notes. Editing one leaves the other unchanged.
- Browser checks use actual quantity-2 library addition, independently rename/reference/annotate both new instances, run real packing and save; the reusable library definition remains byte-for-byte equivalent as parsed JSON.
- Quick/detailed inspector, Scene Explorer and enabled labels reflect real current instance data. Tracking references participate in inventory search.
- Name/reference/notes are preserved by placement copies, batch expansion, rejection/unplaced copies, authoritative solution validation, frontend preview, acceptance, refresh, backend restart and project duplication. The validator explicitly rejects lost metadata. Duplication keeps instance UUIDs within a separate project aggregate, as before.
- Optional references are bounded to 80 characters and notes to 2,000 on server and client. Legacy JSON defaulting is tested directly; no destructive migration or automatic rewriting of existing records was performed.
- User-supplied markup remains literal React/textarea text; browser checks verify no injected image element or script execution. Labels do not interpret HTML or show descriptions.
- Viewer fields are disabled and attempted metadata PUT returns 403. Organization switching removes private identity/labels, foreign project access returns 404, and returning starts with labels OFF. All existing PostgreSQL RLS tests remain passing under the restricted runtime role.

### Label behavior and measured performance

The top-right tag button has accessible name Show Object Labels, pressed state and active styling. One projected DOM layer updates at most 30 Hz, does not receive mouse events, and uses oriented top-face anchors. Labels compact at distance, prioritize the selected instance, then nearer objects with stable UUID ties. Seven nearby vertical slots and leader lines reduce overlap. Unresolved overlaps, offscreen anchors, hidden and unplaced objects have no visible label; this is intentional decluttering, not missing inventory. Long text is ellipsized; the inspector retains the full text.

Actual standalone measurement: installed headless Chrome with SwiftShader, 1700×1100 viewport, 100 real saved boxes, four-second animation-callback samples:

| Measurement | Labels OFF | Labels ON |
| --- | --- | --- |
| Animation callbacks/second | 164.06 | 161.29 |
| Median frame interval | 6.10 ms | 6.10 ms |
| 95th-percentile frame interval | 6.20 ms | 6.30 ms |

All 100 eligible label nodes existed; 23 labels fit the dense camera view after decluttering. Global disable took 211 ms. Enable including an explicit 500 ms settling wait took 756 ms. These are observed local browser animation timings, not a hardware-independent GPU FPS guarantee. The main identity suite also measures a 100-object scene; its shorter samples ran alongside regressions and are retained separately rather than claimed as a performance improvement.

Evidence: `.local/identity-validation/results.json`, `restart-results.json`, `performance.json`, `identity-labels.png` and `100-labels.png`; labels-enabled drag evidence under `.local/drag-validation/`; existing scene/manual/optimization/SaaS report directories and `backend/target/surefire-reports/`. Screenshots were captured from the actual authenticated app and visually inspected. Session fixtures stay ignored. Temporary Demo QA membership was revoked after regressions.

Files: backend `geometry/Geometry.java`, `optimization/domain/ExtremePointPacker.java`, `SolutionValidator.java`, `geometry/ObjectIdentityTest.java`, `ProjectWorkflowTest.java`; frontend `types.ts`, `geometry.ts`, `optimization.ts`, `studio/Studio.tsx`, `Viewport.tsx`, `ObjectProperties.tsx`, `BoxInspector.tsx`, `SceneExplorer.tsx`, `scene.ts`, new `ObjectLabels.tsx`, `labels.ts`, `labels.test.ts`, and styles; browser `validate-identity.mjs`, labels mode in `validate-dragging.mjs`. README, architecture, API and roadmap updated.

Limitations: label display state is local and resets on project/tenant changes or reload; labels do not constitute saved geometry. Dense views intentionally suppress some labels; select/focus an object or inspect it for full identity. Tracking references are optional descriptive strings, not globally unique identifiers. Rectangular-only geometry and the existing geometric-support/physical-stability limitations remain. No new public deployment certification is claimed. Frontend, Spring and PostgreSQL remain running; exact Windows startup/build commands remain in README.

## Milestone 4B — final local acceptance (2026-10-28 UTC)

PASS: phases A–F implemented and locally verified. Real typed BOX/CYLINDER/PRISM/EXTRUDED_POLYGON definitions, source meshes, mouse sketching/history, private versioned Shape Library, project snapshots, geometry-specific inspector, conservative placement policy and explicit optimization compatibility are enabled. No mock requests or placeholder meshes were used.

### Safety and migration

Before changes, main .git writes were denied by the environment. A real separate Git checkpoint was created at commit 3c948e3 under `.local/checkpoints/pre-m4b.git`, using this workspace as work tree. The main protected Git metadata was not modified. A custom PostgreSQL backup was restored into a separate verification database: 84 projects and 23 library items matched. Archive SHA-256: 5CA0A09D09D45F345E22AA23DC98027FCE1155732F402809096981834657AD24.

V7 adds only shape_templates. Live/restored full-row JSON hashes immediately after migration matched: projects 5ee294ebcb442d7ee7397a2f2f9fea39; library cb2fde27bf8c8b5be91b5e961cb9ec55. V7 is installed by spacium_migrator, the new table is owned by that migration role, and ENABLE/FORCE RLS plus four explicit runtime policies are active. Existing project/library documents and ownership were not rewritten. Compatibility reads derive BOX from legacy size in memory. See custom-geometry-migration.md. Rollback requires paired pre-4B code and the pre-4B backup restored separately; an old box-only reader should not be pointed at newly saved custom geometry.

### Executed tests

| Check | Result | Actual execution |
| --- | --- | --- |
| Initial pure geometry/packing phase | PASS | 44 tests before UI integration |
| Template API/security integration phase | PASS | 45 targeted tests against separate PostgreSQL test database |
| Complete backend build | PASS | Java 21 Docker Maven clean verify; after strict-integer validation addition, full verify rerun: 81 tests, 0 failures/errors/skips, executable JAR packaged |
| Backend breakdown | PASS | Geometry 6, identity 4, new geometry 8, packing 26, optimization API 9, project 5, SaaS/RLS 18, shape API 5 |
| Frontend unit tests | PASS | 37 tests in 7 files; includes 9 new source/mesh/validation tests |
| TypeScript production build | PASS | Final Vite build completes; existing shared Three.js chunk-size warning remains |
| Shape Studio browser journey | PASS | 15 checks, real authenticated private organization and actual mouse drawing/dragging |
| Direct custom mesh selection/focus | PASS | 3 checks; actual cylinder viewport single/double-click, correct detailed inspector through labels, no browser errors |
| Custom backend restart | PASS | 3 checks; complete source definitions, appearance, UUIDs, metadata, template versions and saved instance parameters survive restart |
| Existing manual workflow | PASS | 24 browser checks, plus 3 scenario restart checks |
| Existing optimization | PASS | 19 browser checks across Truck/Pallet/Container, plus 4 restart checks |
| Existing SaaS | PASS | 13 browser checks, plus 3 session/isolation restart checks |
| Existing Scene Explorer/inspector | PASS | 12 browser checks |
| Existing individual identity/labels | PASS | 11 browser checks, plus 3 restart checks |
| Existing labels-enabled mouse dragging | PASS | 9 checks, rerun after final renderer guard |
| Public production deployment | UNVERIFIED | Local Windows acceptance only; earlier SaaS hardening limitations remain |

Existing tests were not disabled or skipped. PostgreSQL tests use spacium_test and the actual restricted runtime DataSource; operator credentials are used only to prepare/inspect fixtures. The security suite now checks six FORCE RLS tables and 24 runtime policies. Shape API tests independently attempt direct foreign SELECT/INSERT/UPDATE/DELETE, missing scope and post-commit pooled reuse. Runtime still cannot own tables or bypass RLS.

### Required acceptance behaviors

| Requested behavior | Result | Evidence |
| --- | --- | --- |
| 1 Box creation | PASS | Shape API and real UI template save |
| 2 Cylinder | PASS | Radius/height/tessellation edits, color/finish saved, actual live mesh |
| 3 Triangular prism | PASS | Actual default triangle source, mesh bounds and saved template |
| 4 L drawing | PASS | Six real grid clicks, explicit close and normalized coordinates |
| 5 Self-intersection rejection | PASS | Real bow-tie drawing disables save; API/domain tests reject it |
| 6 Invalid dimensions | PASS | Radius zero, negative/oversized values and fractional integer API input rejected |
| 7 Real extrusion | PASS | Three.js caps/walls/normals; triangle-volume integration and empty-recess raycasts prove a real concave mesh |
| 8 Vertex editing | PASS | Mouse drag with snapping, snap-off precise drag, numeric coordinates, deletion and undo/redo |
| 9 Template persistence | PASS | Real POST/PUT/GET, version conflicts, duplicate/delete, query refresh and restart |
| 10 Instantiate in project | PASS | Existing project → Shapes tab → real Add shape instance |
| 11 Independent instances | PASS | Two L definitions get distinct UUIDs/names/tracking references/notes |
| 12 Mouse movement | PASS | Custom TransformControls drag updates X while mouse is held; Y/Z stay consistent |
| 13 Floating label | PASS | Real identity label remains attached; all supported types use the same overlay |
| 14 Inspector | PASS | Actual custom mesh double-click opens cylinder radius/height/tessellation and source volume; polygon inspector exposes height/vertices |
| 15 Bounds/collisions/support | PASS | AABB overlap/out-of-bounds/floating custom placements disable save; server independently rejects invalid data |
| 16 Save/reopen | PASS | Full source definitions, edited cylinder radius 310, derived width 620, identity and appearance persist |
| 17 Project duplication | PASS | Complete copied source snapshots/metadata retained |
| 18 Tenant isolation | PASS | Foreign template list/UUID/forged header and project UUID denied; RLS tests above |
| 19 Viewer read-only | PASS | Source/instance controls disabled; template PUT/duplicate/delete return 403 |
| 20 Box optimization | PASS | New tagged BOX and existing library objects still pack; full three-scenario regression passes |
| 21 Unsupported combinations | PASS | UI disables action with explanation; HTTP 422 for any custom inventory, even unplaced or locked custom obstacles |
| 22 Earlier milestones | PASS | Complete authenticated suites and backend/frontend regressions above |

Template edits/deletion do not change copied project geometry. The final test changes the L template extrusion to 500 mm while its saved project instances remain 450 mm. Custom yaw uses permitted ZYX while preserving source data; boxes retain all six permitted orientations. Global organization switching clears the catalog, project selection and labels. Shape drafts warn on navigation/refresh/switching; browser testing confirms keeping an interrupted draft.

Reproducible issues fixed during implementation: an ambiguous Java Size import; deferred sketch-history snapshots that captured post-edit state; browser clicks outside a scrolled grid (test now scrolls the actual grid before mouse projection); explicit accessible material labels; complete tagged geometry/appearance initialization for newly added legacy library boxes; and empty invalid source geometry no longer reaching edge generation/rendering. The latter is tested by setting a project's cylinder radius to zero, observing disabled save without a broken canvas, restoring it to 310 and saving successfully. No failing reproducible case remains in final runs.

### Performance and evidence

`node scripts/benchmark-shapes.mjs` saved and rendered 100 real objects: 25 each of BOX, CYLINDER, PRISM and EXTRUDED_POLYGON. Installed headless Chrome/SwiftShader, 1800×1100, standalone 3-second samples: create API 117 ms; animation callbacks 164.83/s labels OFF and 164.60/s labels ON; both median frame interval 6.10 ms and p95 6.20 ms. All 100 label nodes existed; 23 fit after decluttering. Global label disable took 192 ms. These are measured local browser animation timings, not a GPU FPS or universal hardware guarantee. Source meshes are memoized by definition/orientation and disposed on replacement; normal pose/metadata/color changes do not recreate mesh buffers. Polygon and cylinder complexity is bounded.

Actual screenshots (visually inspected): `.local/shape-validation/shape-studio.png`, `custom-project.png`, `cylinder-inspector.png`, `performance-100.png`. Final results: `results.json`, `restart-results.json`, `selection.json`, `performance.json` in that directory, plus existing manual/optimization/SaaS/scene/identity/drag reports and `backend/target/surefire-reports/`. Session fixtures remain ignored. Temporary legacy Demo test ADMIN access is revoked after regressions.

### Scope and launch

Known intentional limits: custom shapes are upright, floor-only and non-stackable; enclosing AABBs can produce false-positive collisions around concave/curved gaps. There is no exact mesh collision, arbitrary tilt, engineering stability/load distribution, polygon holes/arcs/multiple contours, GLB/glTF import or irregular/mixed packing. The UI states these policies. Unsupported packing is rejected, not partially executed. One existing arrangement per project and existing SaaS deployment-hardening limits remain.

New files include backend ShapeGeometry, shapes service/controller/entity/repository, V7 and shape tests; frontend shapes typed model, mesh builder, preview, geometry fields, sketcher, template Studio/library integration and dirty state; browser validate-shapes, validate-shape-selection and benchmark-shapes. Existing geometry/DTO/packer copy paths, project lock checks, Studio/inspector/viewport/store/API/navigation and docs were extended. No stack/dependency replacement or unrelated product feature was introduced.

The app remains running at http://127.0.0.1:5173 (Shape Studio: /shapes), Spring 8080, PostgreSQL 5432. Exact Windows PowerShell startup/build commands are in README. To reproduce new browser acceptance: run `node scripts/validate-shapes.mjs`, `node scripts/validate-shape-selection.mjs`, `node scripts/benchmark-shapes.mjs`; after restarting Spring, run `node scripts/validate-shapes.mjs --reopen`. Source and schema are ready for local Milestone 4B acceptance within the documented policy.

## Focused sketch viewport padding fix — 2026-10-28 UTC

PASS: Sketcher now uses a display-only fitted SVG viewBox with 44 px target padding. Closed polygons center/fit their complete source bounds; open contours retain the full drawing grid and any existing vertices beyond a changed grid extent. ResizeObserver recalculates the fit for the actual canvas dimensions. Handles, label font/offsets and strokes use screen-pixel-derived sizes. The grid remains anchored at world X/Z zero with userSpaceOnUse units.

No source geometry is rewritten to fit the display. Pointer coordinates still use the inverse actual SVG screen matrix, integer millimeters and existing snap/undo/normalization rules. A drag freezes the view until release to prevent refitting beneath the pointer. Changing the grid extent does not clamp an already-existing outlying vertex merely because it was displayed; the drag range accounts for the gesture's original vertices.

Executed: frontend 41 unit tests pass (4 new viewport regression tests); TypeScript/Vite production build passes with the existing Three.js chunk warning; `node scripts/validate-sketch-padding.mjs` passes 8 checks; complete `node scripts/validate-shapes.mjs` passes 15 checks. Browser checks verify padded handles/numeric labels and centering, three responsive widths, three grid extents, unchanged saved geometry, actual drawing/dragging at all four grid boundaries, exact snapped and unsnapped coordinates, frozen active drag mapping and refit on release. No browser errors. Screenshots `.local/sketch-padding/four-edges.png` and `boundaries.png` were captured and visually inspected. Results: `.local/sketch-padding/results.json`.

Only Sketcher, the new pure sketchViewport helper/tests, focused browser coverage and this verification record changed. Backend/schema/security and unrelated features are unchanged; backend tests were not rerun for this frontend-only display fix. SPACIUM remains running at http://127.0.0.1:5173.

## Milestone 5.1

Milestone 5.1: [real furniture verification](verification-milestone-51.md), including CC0 provenance, private import, real mesh interaction, restart persistence and resource measurements.

