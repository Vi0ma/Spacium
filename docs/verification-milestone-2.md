# SPACIUM — Milestone 2 verification

**Acceptance: PASS. Real optimization is implemented, tested, persisted and running.**

Date: October 28, 2026. Windows host, native Java 21.0.10 and React/Vite, PostgreSQL 17.11 through Docker Compose. Builds/tests use Maven 3.9.12 + Java 21 in the existing validation container. Browser automation uses installed Google Chrome through Playwright 1.58.2 with software WebGL. No mocked API responses, skipped tests, cloud services or production H2 fallback.

The original [Milestone 1 record](verification-milestone-1.md) is retained separately. Existing application records and Flyway migrations were preserved. Locks and unplaced inventory use backward-compatible fields inside project geometry snapshots; no schema reset or data rewrite was required.

## PASS / FAIL / UNVERIFIED matrix

| Check | Status | Actual result |
| --- | --- | --- |
| Pure Java packing and independent validator | PASS | 26 packing tests, including locks, six rotations, symmetry, support, budgets, quantities, ID conservation, canonical orientation order and 20 seeded mixed datasets |
| Existing geometry tests | PASS | 6 tests |
| Optimization API tests | PASS | 9 tests; all 3 scenarios, current unsaved overlaps, no database writes during preview, invalid/empty/null input, batches, invalid locks, valid/invalid saves, partial inventory, concurrency |
| Existing project API workflows | PASS | 4 tests; CRUD, duplication, persistence and version conflicts |
| Full backend H2 build | PASS | **45 tests, 0 failures, 0 errors, 0 skipped**; clean verify and executable JAR packaging |
| Full backend PostgreSQL build | PASS | Same **45 tests, 0 failures, 0 errors, 0 skipped** against dedicated `spacium_test`; no application database used for JUnit tests |
| Frontend unit tests | PASS | **12 passed** in 3 files: 7 geometry, 4 preview/support/metrics, 1 save serialization |
| TypeScript and production build | PASS | `tsc -b && vite build` succeeded after final UI changes |
| Existing Milestone 1 browser suite | PASS | **24 checks**, 0 failures; manual movement/rotation/save/reload, all scenarios, library creation, duplicate/delete, invalid-save rejection |
| Optimization browser suite | PASS | **19 checks**, 0 failures; real mixed inventory, lock preservation, real statistics, preview/cancel/accept/save/refresh/reopen for all 3 scenarios |
| Before/after comparison | PASS | Invalid starting overlaps explicitly reported; valid saved arrangements compare actual placed counts and volume ratios |
| Cancel preserves unsaved draft | PASS | Repeating optimization after cancellation sends the exact original request and reproduces placements/metrics; database remains unchanged before acceptance |
| Unplaced objects remain visible and persistent | PASS | Pallet case saves 5 inventory objects, 4 placed and 1 explicitly unplaced; viewport excludes unplaced geometry and load |
| Backend restart — optimized projects | PASS | **4 checks**, 0 failures: all 3 project snapshots match exactly after a new Spring JVM and new browser context, plus no unhandled browser errors |
| Backend restart — manual projects | PASS | All 3 latest manual acceptance projects reopened successfully |
| Direct PostgreSQL inspection | PASS | Saved optimized records have 5 inventory objects, one locked object, and Pallet retains one unplaced object |
| Flyway and Hibernate startup validation | PASS | Both existing migrations validate; schema remains at V2; EntityManagerFactory and Tomcat start successfully |
| React ↔ Spring ↔ PostgreSQL | PASS | Native servers on 5173 and 8080; actual API traffic proxied through Vite; PostgreSQL healthy on 5432 |
| Native Maven within restricted agent session | FAIL (environment) | Existing filesystem access restriction remains; full containerized Maven route above is verified without test skips |
| Standalone `docker info` in restricted session | FAIL (environment) | Existing named-pipe inspection restriction; Compose operations and database health checks succeed |
| Other browsers and hardware GPU | UNVERIFIED | Chrome software WebGL was exercised; Edge/Firefox and hardware GPU paths were not tested |

The 45 backend tests are the same suite run on two databases, not 90 distinct tests. Browser counts are named Playwright-driven acceptance groups, not Playwright Test runner counts. Invalid API requests are deliberately exercised; they are not ignored failures.

## Implemented algorithm and safety

`EXTREME_POINT_DECREASING_VOLUME_V1` sorts movable instances by volume descending and UUID, preserves validated locked instances, generates positive face anchors and coordinate-plane projections, and selects the lowest feasible lexicographic Y/Z/X candidate with permitted orientations ordered by height/depth/width/ordinal. Symmetric dimensions are deduplicated. An independent validator rechecks geometry, support, object accounting, unchanged definitions and locks before returning a result.

The engine enforces bounds, no overlap, weight, allowed rotations, fixed locks, single-object full-footprint support and conservative fragile/non-stackable policies. Every project save uses the authoritative geometry/support validator and existing version mechanism. Unplaced inventory is retained; it is excluded from occupancy and payload. Previews never write to the database.

One reproducibility defect was found during restart validation: Java Set serialization could reorder allowed orientations across JVMs. Canonical immutable EnumSet order now makes both Box and library responses stable. The regression test and final full browser/restart runs pass after the fix. See [optimization.md](optimization.md) for precise rules and limitations.

## Measured performance

Actual engine timings from the final PostgreSQL-backed Maven invocation, Java 21 inside Docker on this Windows machine. The algorithm itself does not call the database. Each row is one measured execution, not an average, SLA or hardware-independent guarantee. Times include packing and result validation, excluding HTTP, UI and batch expansion.

Space: 2400 × 2600 × 6000 mm; capacity 1,000,000 g. Deterministic varied sizes from `PackingTest.measuredLaptopDatasets`, all six orientations permitted.

| Input objects | Placed | Unplaced | Time (ms) | Candidate/orientation checks | Utilization (%) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 5 | 0 | 3.935 | 5 | 0.2386 |
| 20 | 20 | 0 | 12.962 | 303 | 0.9367 |
| 50 | 50 | 0 | 21.014 | 4351 | 2.3025 |
| 100 | 100 | 0 | 56.282 | 15680 | 4.6100 |

Default limits: 500 instances, 4,096 retained candidate points, 2,000,000 candidate/orientation evaluations. Limits and unplaced reasons are explicit. No unbounded search or time-dependent random stopping is used.

## Real API examples

Captured requests/responses: [samples/optimization](../samples/optimization/measurements.json). Each input contains 5 mixed objects: two heavy crates, two standard cartons and one fragile item, with one crate locked at the origin and the remaining initial objects overlapping there. All coordinates and orientations in the response are calculated by the engine.

| Scenario | Space (mm: W × H × D) | Placed / unplaced | Used volume (m³) | Utilization | Loaded / remaining (kg) | Captured processing time |
| --- | --- | --- | ---: | ---: | --- | ---: |
| Truck | 2450 × 2700 × 13600 | 5 / 0 | 0.96525 | 1.0729% | 212 / 23788 | 1.7376 ms |
| Pallet | 1200 × 1800 × 800 | 4 / 1 | 0.86400 | 50.0000% | 194 / 806 | 1.6865 ms |
| Container | 2350 × 2390 × 5890 | 5 / 0 | 0.96525 | 2.9178% | 212 / 27788 | 4.5348 ms |

The Pallet heuristic leaves the fragile item unplaced because it finds no allowed supported floor candidate. This is not a mathematical infeasibility proof. Timings vary with warm-up and load. Saved sample JSON files contain the full placements, unplaced reasons, metrics and validation report, not fabricated example coordinates.

## Exact Windows PowerShell commands

From `C:\Users\ZainabCore\Desktop\spacium`. Keep the existing `.env`; do not overwrite its database password. Stop the running backend with Ctrl+C before rebuilding its JAR.

```powershell
docker compose up -d --wait
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven
# Optional repeated verification against the existing dedicated test database:
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven-postgres

$settings = ConvertFrom-StringData (Get-Content .env -Raw)
$env:DB_USER = $settings.POSTGRES_USER
$env:DB_PASSWORD = $settings.POSTGRES_PASSWORD
$env:DB_URL = "jdbc:postgresql://localhost:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
java -jar backend\target\spacium-0.1.0-SNAPSHOT.jar
```

On a fresh installation, create the test database once before `maven-postgres`: `docker compose exec -T postgres createdb -U spacium spacium_test`. It already exists on this machine. Never delete the application database to run tests.

Second terminal:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Both native servers and PostgreSQL are left running at handoff. Existing JAR/dependencies may be reused without rebuilding on subsequent starts.

Third terminal, repository root, with all services running:

```powershell
# Only needed to install browser tooling initially:
docker compose -f docker-compose.yml -f compose.validation.yml run --rm browser-install
node scripts/validate-browser.mjs
node scripts/validate-optimization.mjs
# Stop/restart Spring using the same database, then:
node scripts/validate-optimization.mjs --reopen
node scripts/validate-reopen.mjs
# Optional recapture of actual stateless sample requests/responses:
node scripts/capture-optimization-examples.mjs
```

## Evidence and changed modules

- Engine: `backend/src/main/java/com/spacium/optimization/domain/` (`ExtremePointPacker`, `PackingModel`, `SolutionValidator`).
- API: `optimization/api/OptimizationController.java`; added **POST `/api/optimizations/preview`**. Existing project endpoints remain; PUT now enforces support and persisted locks.
- Shared geometry/metadata: `Geometry.java`, `LibraryController.java`, `ProjectService.java`.
- Editor: `Studio.tsx`, `ObjectProperties.tsx`, `OptimizationPanel.tsx`, `useOptimizationPreview.ts`, `Viewport.tsx`; typed contracts, API adapter, geometry checks, preview helpers and dashboard count adjustment.
- Tests: `PackingTest`, `OptimizationApiTest`, `frontend/src/optimization.test.ts`, `scripts/validate-optimization.mjs`.
- Maven reports: `backend/target/surefire-reports/`; H2 copies in `.local/optimization-validation/h2-reports/`.
- Optimization browser evidence: `.local/optimization-validation/results.json`, `restart-results.json`, `pallet-preview.png`, `truck-preview.png`, `container-preview.png` and saved-scene screenshots.
- Manual regression evidence: `.local/validation/browser-results.json` and `restart-results.json`.
- Reproducible JSON fixtures: `samples/optimization/*-input.json`, `*-result.json`, `measurements.json`.

## Remaining limitations

The heuristic is not globally optimal and may miss feasible packings. It supports one full-footprint support, not bridging. Fragile objects are floor-only; non-stackable/fragile objects cannot support cargo. Locked elevated objects need their supporting chain locked as well. No strength, center of gravity, axle loads or physical stability model is claimed. One arrangement per project remains; optimization history/comparison/export are deferred. Timing/results are transient preview data; accepted geometry and all inventory are persisted. The lazy 3D bundle is approximately 971 kB minified; Vite emits a size warning. Native Maven restrictions and other-browser/GPU validation remain as recorded above.
