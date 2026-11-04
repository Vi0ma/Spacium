# Adaptive furniture verification

Verified 2026-10-31 in the existing SPACIUM application. Physical size and placement are independent from bounded rendering complexity. The genuine CC0 catalog, editor, collision engine, optimizer, tenancy and persistence were extended rather than replaced.

## Executed validation

- Full backend package: **134 tests, zero failures/errors/skips**. Includes source/derivative inspection and delivery, large calibrated import versus placement-only room-fit checks, Viewer rejection before multipart parsing, RLS/security and prior packing/geometry suites.
- Frontend: **113 tests**, including actual conservative mesh reduction, unchanged source bytes, finite/large dimensions, memory sharing, distance detail, malformed indices/vertices and primitive-instancing resource bounds. TypeScript and production Vite build pass. The existing large Three.js main chunk warning remains; the heavy processor is a separate lazy worker chunk.
- Authenticated adaptive browser acceptance: **seven checks pass**. A genuine detailed Poly Haven plant imports, produces separately validated variants and retains its byte-identical original. A scaled real-bed source with native dimensions above one million millimeters imports successfully. A valid but unsafe-to-render instanced source is retained without exposing it to GLTFLoader. Corrupt input recovery works. Modes preserve physical/saved data. Optimization preview/cancel, explicit acceptance, manual numeric movement, explicit Save and refresh work with the processed model.
- Real over-budget draft: 13 detailed plants remain in the inventory; only 11 are admitted under the 2M-triangle budget, with a visible explanation. Undo removes completed additions one history entry at a time and restores the persisted inventory. No fake mesh replaces paused furniture.
- Actual backend restart reopens originals, derivatives, calibration, accepted/manual poses and source UUIDs exactly. Original SHA-256 checks remain valid after restart.
- Existing Spatial Editor, Custom Space and direct glTF folder/ZIP browser suites pass. The Custom Space suite initially lost its preview during a development reload while code changed; its stable rerun passes. The actual folder/ZIP source payload comparisons, thumbnails and existing GLB preview still pass through the worker pipeline.
- Private original and derivative URLs reject foreign-organization access with 404 and anonymous access with 401. Viewer may read authorized originals but cannot import/edit/archive/save. Source, derivative and thumbnail bytes all count toward storage quota.

The dense synthetic sphere is a **processor test fixture, not furniture** and never enters the catalog. Its 65,024 triangles simplify to at most 50,000 within bounds tolerance while the original bytes remain identical. The genuine plant did not meet the conservative mesh-envelope check; its exact mesh was retained. No triangle reduction is claimed for that plant.

## Actual processing result

Genuine Poly Haven Potted Plant 01: **176,226 triangles**, 6,291,456 original image pixels. Local processing through real preview took **3107ms** in this acceptance run. A 20ms main-window heartbeat recorded a maximum **513ms** gap during processing plus WebGL setup. Worker processing avoids the large synchronous CPU job, but shader/texture setup can still cause a visible stall; a universal zero-stall guarantee is not claimed.

| Validated variant | Triangles | Texture pixels | GLB bytes |
|---|---:|---:|---:|
| quality | 176,226 | 6,291,456 | 6,321,980 |
| balanced | 176,226 | 6,291,456 | 6,321,980 |
| performance | 176,226 | 1,572,864 | 5,821,744 |

Performance reduces texture pixels by 75%, not file size or mesh triangles by 75%. Source bytes are unchanged and independently downloadable. Quality/Balanced retain the original 1K texture detail for this asset. Simplification is attempted only within bounded error/envelope policy; targets may remain unmet.

## 10 / 25 / 50 / 100 real furniture scenes

Windows, Java 21 native server, installed headless Chrome/SwiftShader, 1800x1200, Vite development server. Fresh navigation per scene; 10 distinct genuine assets, including the processed private detailed plant, and duplicates. Balanced mode; distant plant uses its validated Performance variant. Response bytes use Content-Length, including cached responses, not wire transfer size. Six native pointer events per gesture, three samples. Includes Playwright transport; RAF is not guaranteed GPU FPS. JS heap is Chromium estimate, not total/GPU memory.

| Instances | All-model readiness | Median six-event drag | JS heap estimate | RAF median / p95 |
|---:|---:|---:|---:|---|
| 10 | 3676ms | 463ms | 83.5MiB | 6.1 / 12.1ms |
| 25 | 3117ms | 263ms | 84.1MiB | 6.1 / 12.0ms |
| 50 | 2395ms | 1125ms | 97.8MiB | 6.3 / 18.1ms |
| 100 | 6280ms | 1472ms | 193.3MiB | 12.2 / 24.1ms |

Each scene contains ten genuinely different local models and repeated independent instances, including the processed detailed plant. Repeated instances reuse model geometry/textures. Ten or eleven distinct model/LOD response requests (11,643,940 or 17,965,920 Content-Length bytes, including cached responses) are recorded depending on whether the distance-selected variant loads directly or after Balanced data, rather than one download per instance. Later scenes benefit from warmed HTTP/modules. Heap is not total process/GPU memory and is affected by GC; it is not expected to be monotonic. RAF callbacks are not guaranteed GPU FPS. Three gesture samples include Playwright transport, inspector updates and six native moves. These are small development-mode samples, not universal hardware claims.

The 100-instance scene retains noticeable latency and occasional cold gestures above one second. It is usable under the bounded profile, not promised to be smooth on every laptop. No global packing or rendering optimality is claimed.

## Rendering-mode measurements on 100 instances

| Mode | Median drag | RAF median / p95 | JS heap |
|---|---:|---|---:|
| performance | 296ms | 18.1 / 24.4ms | 121.9MiB |
| balanced | 438ms | 18.2 / 30.4ms | 154.8MiB |
| quality | 261ms | 18.2 / 30.5ms | 168.6MiB |

Windows installed headless Chrome/SwiftShader, device DPR 1, 1800x1200, 100 genuine furniture instances. Three native six-event horizontal gestures per mode with undo; RAF callbacks are not GPU FPS; heap excludes GPU and other processes. Modes affect shadows/detail selection without changing persisted data. Mode order, warming, selected-object effects and small sample count prevent ranking modes by these timings. Quality is not claimed to be faster because its median happened to be lower in this run. Every mode kept all 100 valid benchmark instances admitted and the persisted project byte-for-byte equivalent as JSON.

## Evidence and manual inspection

Accepted/manual-save project: `e3cd8fdf-6556-4445-b94a-eddc1b31214b`, persisted version **2**. Source assets: detailed plant `88a20e9e-625b-49ec-9adf-848161d804f3`, large-bed precision fixture `f6999ec6-d9a6-42a5-8983-88635e464c88`, retained original-only fixture `8f6f478a-6f75-4afb-805b-95308fd47d46`. Local private acceptance credentials are in ignored `.local/adaptive-assets/account.json`; no credentials are published. The large-bed fixture scales a real mesh to test precision and is not advertised as a physically realistic kilometer-size bed.

- [Real plant and actual validated variants](../.local/adaptive-assets/validated-plant-variants.png)
- [Hard rendering budget and retained object identities](../.local/adaptive-assets/hard-scene-budget.png)
- [Adaptive Split View](../.local/adaptive-assets/adaptive-split-view.png)
- [Accepted and manually saved pose](../.local/adaptive-assets/accepted-and-saved.png)
- [100-instance Performance view](../.local/adaptive-assets/100-performance-split.png)
- [100-instance Quality view](../.local/adaptive-assets/100-quality-split.png)
- [Reopened after restart](../.local/adaptive-assets/reopened.png)
- [Raw acceptance](../.local/adaptive-assets/results.json), [restart](../.local/adaptive-assets/restart-results.json), [processing](../.local/adaptive-assets/processing-metrics.json), [density benchmark](../.local/adaptive-assets/performance.json), [modes](../.local/adaptive-assets/render-modes.json), [regressions](../.local/adaptive-assets/regressions.json), [backend totals](../.local/adaptive-assets/backend-tests.json).

## Original data, backups and checkpoint

Pre-change database backup `.local/backups/post-m51-20261030232028.dump`, SHA-256 `D319E3A36D07C5B75145C77B20676B97DF2766B2755350813590529976BB0946`, restored to separate `spacium_m51_final_20261030232028`. Private asset archive `.local/backups/post-m51-assets-20261030232028.zip`, SHA-256 `5C56488CA22F609710AF5EB598316CFB2E055848B2E4AD8D0F5DDCDE4DBCC179`, was extracted and verified before changes. Live PostgreSQL was never overwritten.

Full-row hashes by original ID remain unchanged:

| Table | Original unchanged rows |
|---|---:|
| projects | 282 |
| library_items | 68 |
| shape_templates | 84 |
| users | 201 |
| organizations | 247 |
| organization_memberships | 319 |
| furniture_assets | 8 |
| audit_events | 1208 |

All 16 pre-change private model/thumbnail files match the pre-change archive. QA records are additive, temporary Demo access was revoked, and normal session/audit activity remains separate from immutable project/catalog data. [Database comparison](../.local/adaptive-assets/original-data-verification.json), [asset comparison](../.local/adaptive-assets/original-assets-verification.json).

Final database `.local/backups/post-m51-20261031000935.dump`, SHA-256 `EF2189CBA31FB827192F2EBFC7F69DCE15E1DC409A326FE65C4CDE8D886EA401`, restores into separate `spacium_m51_final_20261031000935`. Asset archive `.local/backups/post-m51-assets-20261031000935.zip`, SHA-256 `AA5F163CA4ABCB41B95B3AADF9212024EEAE863051DCC60F351F3D724EE28504`; all **41 extracted files** match. All seven protected tables retain FORCE RLS. [Final backup record](../.local/adaptive-assets/final-backup.json).

The protected primary `.git` is untouched. Baseline source checkpoint `.local/checkpoints/pre-adaptive-assets.git` retains commit `312288bf204a567313af601b1bd0bb1587745127` and passes integrity verification. Final independent source checkpoint `.local/checkpoints/adaptive-assets-verified.git` includes implementation, tests and documentation. Commit/fsck record: `.local/adaptive-assets/checkpoint.json`; binary patch and full changed-file list are retained alongside it. Restore source by cloning into a new directory, never resetting this workspace. Restore matching database and asset backups into separate destinations for verification.

## Startup, configuration and remaining limits

SPACIUM is left running at **http://127.0.0.1:5173**, backend 8080. Existing [README Windows setup](../README.md#windows-setup) remains authoritative. A fresh checkout requires `npm.cmd ci` in `frontend` for the bundled processor dependencies, full Maven package against the isolated test DB, then the existing native Java launch with private `.env` settings and `npm.cmd run dev` in a second terminal. Do not start duplicate servers or overwrite live PostgreSQL.

[Pipeline architecture, configuration and exact numerical/resource limits](adaptive-furniture.md). Integer-mm precision, upright/floor-only furniture, explicit proxy approximation, static self-contained supported GLB/glTF and conservative processing limits remain. Raw ZIP/folder containers are not separately archived: their losslessly packaged source GLB is retained. Legacy assets have their real source rendering plus budget/shadow controls; new variants are not fabricated for them. Shader setup, dense scene latency, software GPU variability and non-precise memory estimates remain documented limitations.

New runtime processing dependencies report **zero production advisories** under `npm audit --omit=dev`. The existing development-only Vitest/Tinypool advisories remain; no test UI server is exposed. This task did not silently force a major unrelated test-runner migration.

## Repeat variability and native input observation

The final density run records a 100-instance six-event automated gesture median of 1472ms; the retained preceding repeat records 1162ms. These are not smoothed or presented as a guaranteed improvement. [Previous repeat](../.local/adaptive-assets/performance-previous-repeat.json). A separate in-page capture measured first native pointer-event to controlled-inspector update at **401, 392, 349ms** on the 100-instance scene, including the intentional click/drag threshold and animation-frame observation. The complete automated gesture median in that run was 1102ms. [Native observation](../.local/adaptive-assets/native-latency.json). Dense editing remains noticeably delayed under this software-GPU environment; rendering safety and source preservation are verified, not a universal zero-latency guarantee.

Final safeguards also bound primitive/draw-call complexity independently of triangle counts: rendering assets at most 512 primitives, source processing 2048 declared/4096 scene primitives, configurable scene draw-call default 2000. Quality workload estimates include a shadow pass. Checked I/O failures explicitly roll back asset transactions so generated partial files receive cleanup.
