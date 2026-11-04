# Milestone 5.1 verification - real furniture

Verified 2026-10-30 on Windows with native Java 21, Docker PostgreSQL 17, Node 22, installed headless Chrome/SwiftShader and the existing React/Three.js application. No mesh assets were generated procedurally or substituted with boxes.

## Delivered

Ten local textured CC0 Poly Haven assets, searchable/category-filtered catalog, actual model previews and thumbnails, Add to Room and native viewport drag, organization-private dynamic GLB import, calibration and explicit collision proxies, authenticated delivery, metadata/archive workflow, real mesh selection/direct drag, upright rotation, 2D/3D/history/labels/identity and existing optimizer integration. Furniture uses the original spatial editor and project aggregate. No live API is required at runtime.

The existing Extreme Point optimizer remains intact. It uses calibrated proxies with authoritative custom-space containment, fixed obstacles, NO_PLACEMENT zones, weight and floor-only/non-stackable policies. Detailed mesh physics, ergonomic design and global packing optimality are not claimed.

## Assets actually downloaded

All rows link to original Poly Haven source pages; license: https://polyhaven.com/license (CC0). Acquisition uses the identifying User-Agent and visible provider credit required by https://polyhaven.com/our-api . Source glTF/BIN/textures were checksum-verified and embedded losslessly into self-contained GLB. Own runtime renders supply thumbnails; provider preview images were not bundled.

| Model / source | Bundled file | Bytes | Measured visual dimensions W x H x D (mm) |
|---|---|---:|---|
| [Gothic Bed 01](https://polyhaven.com/a/GothicBed_01) | `backend/assets/bundled/89f95f32-a139-524b-87bb-a81092128ec8/model.glb` | 1,154,248 | 1494 x 1534 x 2040 |
| [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) | `backend/assets/bundled/4407dd39-a982-5557-abe2-e8e462b46476/model.glb` | 6,322,096 | 588 x 1351 x 634 |
| [Sofa 01](https://polyhaven.com/a/Sofa_01) | `backend/assets/bundled/7c73a160-0908-5efa-9967-59f4966f4d1d/model.glb` | 516,996 | 1572 x 797 x 659 |
| [Arm Chair 01](https://polyhaven.com/a/ArmChair_01) | `backend/assets/bundled/20115448-1873-580c-8713-85239e139e05/model.glb` | 768,184 | 849 x 1066 x 766 |
| [School Desk 01](https://polyhaven.com/a/SchoolDesk_01) | `backend/assets/bundled/d9e6ed9e-854d-590c-9f9c-5386991f21b2/model.glb` | 420,656 | 712 x 883 x 546 |
| [Wooden Table 02](https://polyhaven.com/a/wooden_table_02) | `backend/assets/bundled/8e662011-89ee-5839-baad-a8c2619f5505/model.glb` | 484,344 | 1135 x 800 x 707 |
| [Gothic Cabinet 01](https://polyhaven.com/a/GothicCabinet_01) | `backend/assets/bundled/0f63b997-73cb-521f-860e-9ddb8aeda3f2/model.glb` | 1,011,844 | 1720 x 2361 x 1117 |
| [Shelf 01](https://polyhaven.com/a/Shelf_01) | `backend/assets/bundled/8143bd2f-9548-5d7a-8f50-1bcf36f601d1/model.glb` | 604,500 | 1004 x 2081 x 257 |
| [Classic Nightstand 01](https://polyhaven.com/a/ClassicNightstand_01) | `backend/assets/bundled/2ddeb64e-ebe6-519f-b8f4-69605c5d5875/model.glb` | 443,948 | 568 x 700 x 425 |
| [Ceramic Vase 01](https://polyhaven.com/a/ceramic_vase_01) | `backend/assets/bundled/27087def-a5d8-5a1b-839c-cdae53f6a296/model.glb` | 417,476 | 204 x 401 x 204 |

[Full provenance, dimensions, SHA-256 and provider checksums](../backend/assets/bundled/manifest.json). Dimensions are measured transformed source bounds converted from glTF meters, rounded up to millimeters; real-world calibration remains user-controlled. Bundled planning mass defaults to 1000g and is not a measured provider mass.

## Tests actually executed

- Baseline: **122 backend / 80 frontend**, plus existing custom-space browser reopen.
- Final full backend: **131 tests, zero failures/errors/skips**, 14 suites. Production JAR packaging also succeeded. Tests use the separate `spacium_test` database, never the live database.
- Final frontend: **87 tests**, all passing; TypeScript and production Vite build pass. Existing large Three.js chunk warning remains (main chunk approximately 1.13MB minified / 318KB gzip).
- Real furniture browser acceptance: **12 checks pass**, no unhandled page errors. Actual bed triangles receive click/double-click/direct mouse dragging; the real plant is dragged from the catalog. All ten distinct models render with textures in one valid room. Two private uploaded chair instances reuse one model request and retain independent identities.
- API/browser negative checks: corrupt GLB 422, embedded external URI 422, oversized upload 413, missing CSRF 403, anonymous asset access 401, foreign private metadata/model/thumbnail 404. Viewer may read authorized assets but import/edit/archive/project save are denied. Anonymous Vite `/@fs` private asset attempts are denied. Source-ID mutation and 101-instance furniture inventory are rejected with 422.
- Existing authenticated browser matrix: **12 scripts, every exit 0**: `validate-browser`, `validate-optimization`, `validate-shapes`, `validate-scene`, `validate-identity`, `validate-dragging --labels`, `validate-mixed-optimization`, `validate-shape-selection`, `validate-sketch-padding`, `validate-saas`, `validate-editor-4c --drops --snap --history --top --tools --full`, `validate-spaces`.
- Real backend restart: PID 8440 stopped and PID 32132 started from the tested JAR. Furniture UUIDs/calibration/private archived binaries and custom floorplans/obstacles/zones/inventory snapshots reopen exactly. Fresh authenticated rendering succeeds.
- PostgreSQL verification explicitly checks ENABLE/FORCE RLS on all **seven** protected tables and **28** role-aware policies. Runtime role cannot own tables, bypass RLS or become migrator. Flyway V9 creates only the new furniture table/index/policies.

Evidence: [.local/m51/results.json](../.local/m51/results.json), [restart](../.local/m51/restart-results.json), [regressions](../.local/m51/regressions.json), [backend test totals](../.local/m51/backend-tests.json). Logs, screenshots, private fixtures and credentials are intentionally ignored by source control. Early failures found and fixed include StrictMode upload cancellation/cache cleanup, premature blob disposal, inspector portal nesting and rotation option labels losing their enum values. Final journeys pass without weakening constraints.

## Genuine screenshots and persisted demonstration

Curated room: **Real Furniture - Curated CC0 Room**, project `4d352ee7-8cd3-4cd8-845a-e0fe9ee0d2fa`, ten real distinct models with individual names/references, column and prohibited passage. Accepted optimization project: `6d53119a-d633-4dc0-b652-8113cd19e69c`, twelve real furniture instances, including two organization-private uploaded chairs. Both belong to the private acceptance organization. Local acceptance credentials are retained in ignored `.local/m51/account.json`; no credentials are published in documentation. Sign in with that account to inspect these private projects, or create your own room using the shared bundled catalog.

- [Furniture Library](../.local/m51/furniture-library.png)
- [Real bed model preview](../.local/m51/bed-model-preview.png)
- [Real plant drag ghost](../.local/m51/real-plant-drag.png)
- [Furnished 3D room](../.local/m51/furnished-room.png)
- [Persisted curated room](../.local/m51/curated-persisted-room.png)
- [Split View](../.local/m51/furnished-split-view.png)
- [Actual bed mesh direct drag](../.local/m51/real-bed-direct-drag.png)
- [Imported real chair preview](../.local/m51/actual-imported-model.png)
- [Computed optimization preview](../.local/m51/furniture-optimization-preview.png)
- [Reopened after backend restart](../.local/m51/reopened-furniture-room.png)

## Data preservation and recovery

The primary `.git` remains protected and was never reset, replaced or written. Verified pre-change fallback: `.local/checkpoints/pre-m51.git`, baseline commit `4b25dc9a69587fb0c218787bd0da1bd5cb5a6882`; `git fsck --full` passed. Final checkpoint details are recorded below.

Pre-change PostgreSQL backup `.local/backups/pre-m51.dump`, SHA-256 `3DB834E3129AD4258EED4FF1BE976CFF93B70E6418A8A9A9F2DA6AC17FB4C46D`, restored successfully with `pg_restore --exit-on-error` to **separate** `spacium_m51_backup_verify`. The live database was never overwritten. Full-row hashes by ID prove all **243 projects, 63 library items, 77 shape templates, 169 users, 210 organizations and 272 memberships** present before this milestone remain unchanged. New isolated QA records are additive. Temporary Demo QA membership was revoked before comparison. [Actual comparison](../.local/m51/original-data-verification.json).

Private assets require backing up both PostgreSQL and `.local/assets/furniture`. Bundled models are included in the source checkpoint. Restore historical source into a new directory; do not overwrite this working tree or point older code at newer live records. Restore database backups only to explicitly separate databases for verification. Retain `.env` privately.

## Import and startup

See [Furniture instructions, API, architecture and exact limits](furniture.md). In brief: Furniture Library -> Import 3D Model -> select self-contained static GLB -> inspect real preview and dimensions -> choose category/proxy/weight -> acknowledge rights -> Save -> Add to Room or drag -> explicitly Save project. No source edit, build or backend restart is needed for imports.

Application is left at **http://127.0.0.1:5173**, Spring on 8080. For a stopped installation, follow the exact existing PowerShell commands in [README Windows setup](../README.md#windows-setup): `docker compose up -d --wait`, load existing `.env` DB_URL/runtime/migration settings, `java -jar backend/target/spacium-0.1.0-SNAPSHOT.jar`; in a second terminal `cd frontend` then `npm.cmd run dev`. Do not start duplicate servers. Tests/builds use the README commands; restart Spring only after rebuilding its JAR.

## Known limits

- Static self-contained uncompressed GLB2 only; Draco/Meshopt, animation/skins/morphs, external references and package imports are explicitly rejected. Export compatible GLB first.
- Upright 0/90 degree yaw; floor-only/non-stackable furniture. No arbitrary yaw or detailed triangle collision physics. Proxy approximations may reserve empty space around furniture legs/foliage.
- Ten curated realistic models; connected provider discovery is deferred. The high-detail plant alone has 176,226 triangles. No unverified low-poly replacement was introduced.
- Single-object editor and pre-existing custom-space/measurement limitations remain. Dense scenes can still show interaction latency. File, texture, triangle and scene budgets bound workload; they do not guarantee smooth performance on every GPU.
- Template archive retains binary storage, so its quota remains used. No destructive asset deletion is offered. Bundled catalog entries are immutable; calibrate instance or import a private copy.
- Native source dimensions are measured bounds, not certified physical measurements. Configure appropriate planning dimensions and weights before use.

## Measured performance

Windows native Java 21 server, installed headless Chrome/SwiftShader, 1800x1200, Vite development mode; other test workloads finished. Three completed gestures per scene, each six native pointer moves. Time includes Playwright transport and React/validation updates. RAF callback intervals are not GPU FPS. Heap values are Chromium JavaScript estimates, not total process/GPU memory.

| Furniture instances | Unique models / model response bytes | Navigation to all models ready | Median drag to inspector | RAF median / p95 | JS heap |
|---:|---|---:|---:|---|---:|
| 10 | 10 / 12,144,292 | 2522 ms | 222 ms | 6.1 / 6.3 ms | 68.3 MiB |
| 25 | 10 / 12,144,292 | 1694 ms | 257 ms | 12.1 / 12.3 ms | 124.6 MiB |

Each scene contains ten genuinely different models; duplicates share one source request per asset (12,144,292 total GLB bytes). Second scene benefits from warmed HTTP/module caches; this is not a cold-cache speed comparison. The plant is the dominant mesh cost. The first attempt used a sub-threshold pointer displacement, produced no completed move and was discarded; final samples use a 600mm displacement.

Existing mixed primitive/custom-shape density comparison, same environment:

| Objects | Median drag to inspector |
|---:|---:|
| 10 | 173 ms |
| 50 | 220 ms |
| 100 | 453 ms |

The 100-object latency remains noticeable; no claim of smooth 100-model furniture editing is made. Scene budgets and shared model resources bound workload. Further React/validation profiling remains stabilization work. [Furniture raw measurements](../.local/m51/performance-furniture.json), [legacy density measurements](../.local/editor-4c/performance.json).

## Final backup verification

Database `.local/backups/post-m51-20261030222650.dump`, SHA-256 `7ED64507BA590C2D574EA4F4616B04A3A41E12C218170BAE856F6FB37619C02A`, restored successfully into separate `spacium_m51_final_20261030222650`. Private asset archive `.local/backups/post-m51-assets-20261030222650.zip`, SHA-256 `42D77D9460414CEA5F5EABDEB0C1252A4BFB9760F1A4B678BEF19D14CF7A536C`; all **6 extracted files** match their live source checksums. Restored database retains all seven FORCE-RLS tables. [Backup evidence](../.local/m51/final-backup.json).

## Final source checkpoint and changed files

Final independent fallback repository: `.local/checkpoints/m51-verified.git`. It contains the implementation, tests, documentation and every bundled GLB/thumbnail, without ignored private credentials, uploads or backups. Commit ID and `git fsck --full` result are recorded in ignored `.local/m51/checkpoint.json`; the binary-capable patch is `.local/m51/source.patch`. The primary protected `.git` is untouched.

To restore source for inspection, clone this checkpoint into a **new directory**: `git clone --no-hardlinks .local/checkpoints/m51-verified.git <new-directory>`. Restore dependencies and private configuration separately using README. Restore database/asset backups together into separate destinations for verification; never reset this working tree or overwrite live PostgreSQL.

[Full changed-file list](../.local/m51/changed-files.txt). Main additions: `backend/.../furniture/{GlbInspector,FurnitureAssets,FurnitureController,Furniture}.java`, V9 migration, genuine bundled assets/manifest, `frontend/src/furniture/` rendering/cache/catalog/import/calibration/inspector modules, furniture backend/frontend tests and acquisition/browser/benchmark/backup scripts. Existing Geometry, ProjectService, optimizer validation, Studio/Viewport, inspector, catalog drag and tenant cache integrations were extended rather than replaced. Architecture, geometry, API, editor, optimization and README documentation were updated.
