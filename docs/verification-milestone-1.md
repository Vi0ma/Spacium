# Milestone 1 — validation and recovery

**Acceptance: PASS — ready for Milestone 1 acceptance using the verified build/run route below.**

Run date: October 28, 2026. Windows, Java 21.0.10, Maven 3.9.12 in the Java 21 build container, Node 22.23.3, PostgreSQL 17.11, installed Google Chrome driven by Playwright 1.58.2. Spring runs natively on Windows, PostgreSQL in Docker, and Vite natively on Windows. No mocked API responses or production H2 fallback.

## PASS / FAIL / UNVERIFIED matrix

| Check | Status | Evidence |
| --- | --- | --- |
| Standalone `docker info` from restricted agent session | FAIL (environment access) | Docker named-pipe/config access denied; this command cannot inspect the engine from this session |
| Docker engine / Compose availability | PASS | `docker compose up -d --wait` succeeded; `docker compose ps` reports PostgreSQL healthy |
| Database readiness | PASS | `pg_isready` reports accepting connections on port 5432 |
| Native Windows Maven `clean verify` in agent session | FAIL (environment access) | Java filesystem operations on `target` and classpath real paths are denied by the restricted session |
| Maven dependency resolution with containerized Java 21 | PASS | Dependencies resolved into the named Maven cache volume |
| Backend clean compilation and packaging | PASS | Full `mvn clean verify` produced an executable Spring Boot JAR |
| Backend geometry and API tests, H2 2.3.232 | PASS | 10 run, 0 failures, 0 errors, 0 skipped: 6 GeometryTest + 4 ProjectWorkflowTest |
| Same full backend suite against PostgreSQL | PASS | 10 run, 0 failures, 0 errors, 0 skipped; separate `spacium_test` database |
| Flyway application migrations V1 / V2 | PASS | Both applied; verified `flyway_schema_history` with psql; restart validates both checksums |
| Hibernate schema validation against PostgreSQL | PASS | EntityManagerFactory initialized with `ddl-auto: validate` |
| Native Spring Boot startup | PASS | Tomcat listening on 127.0.0.1:8080; backend restart also succeeded |
| React frontend and API proxy | PASS | HTTP 200 at 127.0.0.1:5173; actual `/api` requests reach Spring and PostgreSQL |
| Frontend unit tests | PASS | 8 passed in 2 files: 7 geometry + 1 save-contract regression test |
| Frontend TypeScript production build | PASS | `tsc -b && vite build` succeeded after final editor corrections |
| Playwright live-browser acceptance | PASS | 24 checks passed, 0 failed, no unhandled page errors; actual UI and APIs |
| Truck create → edit in 3D → save → refresh → reopen | PASS | Two different object definitions, configured space, changed positions/orientation, full response equality after reload |
| Pallet essential journey | PASS | Create, configure, add, move/rotate, validate, save, refresh, reopen, edit/save again |
| Container essential journey | PASS | Same journey with container configuration |
| 3D interaction | PASS | Actual WebGL2 canvas, pointer selection, orbit, zoom, translation-handle drag updates numeric position; allowed orientation selector |
| Visual inspection | PASS | Inspected real studio screenshots; adjusted initial framing for tall pallet envelopes |
| Object library manual creation | PASS | Browser filled dimensions/weight; 201 response and persisted library card |
| Unsaved navigation warning | PASS | Navigation blocked; Keep editing retained two unsaved objects |
| Invalid-arrangement prevention in UI | PASS | Collision, boundary and weight errors disable Save; correction restores saving |
| Independent API invalid-save rejection | PASS | Bounds, overlap, overweight and disallowed orientation return 422; saved aggregate unchanged |
| Stale version rejection | PASS | Old version returned 409 in API integration and browser checks |
| Duplication and deletion | PASS | All 3 scenarios: 201 independent copy; cancel deletion preserves it; confirmed deletion returns 204, subsequent GET 404 |
| Direct PostgreSQL persistence inspection | PASS | Revised projects: version 2, two objects, expected dimensions, first position `(800,0,200)`, orientation `YXZ` |
| Reopen after Spring process restart | PASS | Fresh Chrome context reopened all 3 saved projects with expected geometry and weights |
| Native Maven outside restricted session | UNVERIFIED | No unrestricted interactive PowerShell session available; containerized build is verified |
| Other browsers / hardware GPU | UNVERIFIED | Tested Chrome headless with software WebGL; Edge/Firefox and hardware GPU paths were not tested |

The 10 backend tests are the same suite executed against two databases, not 20 unique tests. The 24 browser checks are acceptance groups in a Playwright-driven Node script, not a Playwright Test runner count. No tests were skipped, ignored, or disabled to obtain a passing build.

## Actual fixes

1. **Seed JSON portability:** V2 plain SQL strings became quoted JSON values in H2, making seeded records unreadable. Typed `JSON '...'` literals now preserve objects in H2 and PostgreSQL. The application database was empty before its first migration during recovery; no existing user migration history was rewritten or repaired.
2. **Translation attachment:** The gizmo moved a wrapper group while the callback read the child mesh. It now attaches directly to the mesh and commits its minimum-corner position in integer millimeters. Browser regression checks drag the actual X handle and assert that X changes.
3. **Timestamp precision:** PostgreSQL stores microseconds while Java generated nanoseconds. Timestamps now use microsecond precision, so saved and reloaded representations match. API tests assert timestamp round trips.
4. **Deterministic orientation:** Library items begin with XYZ whenever allowed; Java Set serialization order no longer chooses the default pose.
5. **Orientation accessibility:** Explicit accessible name on the orientation select.
6. **Camera framing:** Full-height center and a more distant initial camera avoid cropping tall pallet envelopes.
7. **Compatible test dependency:** Removed the cache-driven H2 2.4.240 override; Spring Boot now manages tested H2 2.3.232.
8. **Reproducible tooling:** Compose services run the full Maven suite and install pinned Playwright tooling. Test datasource settings allow the same API suite to run against H2 and dedicated PostgreSQL.

Native Maven's filesystem denial remains an environment limitation. The verified route resolves dependencies, compiles everything, runs all tests and packages the backend inside a Java 21/Maven container, then runs the JAR natively on Windows. It does not use test-skip flags, disabled validation, or a substitute application database.

## Exact PowerShell commands

From `C:\Users\ZainabCore\Desktop\spacium`. Retain the existing `.env` and its database password.

```powershell
docker info
docker compose up -d --wait

# Full default backend build and tests; stop the backend before rebuilding.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven

# Optional PostgreSQL verification; create test database once.
docker compose exec -T postgres createdb -U spacium spacium_test
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven-postgres

# Run the verified artifact natively on Windows.
$settings = ConvertFrom-StringData (Get-Content .env -Raw)
$env:DB_USER = $settings.POSTGRES_USER
$env:DB_PASSWORD = $settings.POSTGRES_PASSWORD
$env:DB_URL = "jdbc:postgresql://localhost:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
java -jar backend\target\spacium-0.1.0-SNAPSHOT.jar
```

If `createdb` reports that `spacium_test` already exists, retain it and proceed to the test command. The Compose service uses `.env` credentials. Adjust `createdb -U` if changing the database username. Run the two Maven builds sequentially; both write `backend/target`.

In a second terminal from the repository root:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Confirm Vite prints that port; stop duplicate Vite instances if needed. The existing frontend is running at that URL at handoff. On subsequent launches, reuse the verified JAR; rebuild when backend source changes. These inline commands require no PowerShell execution-policy changes.

Optional live-browser acceptance, with PostgreSQL, Spring and Vite running:

```powershell
docker compose -f docker-compose.yml -f compose.validation.yml run --rm browser-install
node scripts/validate-browser.mjs
# After stopping and restarting Spring with the same database:
node scripts/validate-reopen.mjs
```

Browser scripts use installed Google Chrome. For Edge set `$env:BROWSER_CHANNEL = 'msedge'`. Browser dependencies are isolated in `.local/browser`.

## Evidence and retained data

- Maven reports: `backend/target/surefire-reports/` (latest run is PostgreSQL).
- `.local/validation/browser-results.json`: **24 PASS, 0 FAIL**.
- `.local/validation/restart-results.json`: **3 PASS** after Spring restart.
- Saved-scene screenshots: `.local/validation/truck-saved.png`, `pallet-saved.png`, `container-saved.png`.
- Three successful projects named `M1 validation TRUCK/PALLET/CONTAINER ... revised` remain alongside the original 12-carton demonstration. Earlier disposable test projects were removed. Test library definitions remain identifiable by `M1 test carton ...` / `QA-...`.

## Remaining limitations

No application-blocking failures remain in the verified route. Native Maven and standalone Docker inspection remain restricted in this agent session. Vite warns about the approximately 962 kB minified 3D chunk (260 kB gzip). Mockito emits Java 21 dynamic-agent future-compatibility warnings during tests; tests pass. Existing Milestone 1 limits remain: one arrangement, no physical stability/stacking enforcement, no authentication, no optimization/history/exports. Milestone 2 has not been started.
