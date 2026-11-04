# Milestone 5.3 verification — furniture rotation

Verified 2026-10-31. SPACIUM is running at http://127.0.0.1:5173 with the packaged Java 21 backend and Vite frontend. The critical real-furniture journey passes, including an actual backend restart. Acceptance room: `/studio/3d65f6f1-50ab-4900-9bc1-2b383457e5f2` in the local furniture acceptance workspace. Its existing local account fixture is `.local/m51/account.json`; credentials are not published in this report.

## Implemented

- Continuous upright furniture yaw; degree entry, relative ±90° controls, reset, default 15° mouse snapping and selectable intervals/free mode.
- Existing Three/Drei Y rotation gizmo and a screen-readable SVG rotation ring in Top View; synchronized Split View, live angle labels and orientation direction markers. Existing move controls remain available.
- Shared calibrated floor-center instance pivot for the actual imported/bundled GLB and displayed collision proxy. Original node transforms, scale, textures, source bytes and independent instance references remain unchanged.
- Exact rotated rectangular/irregular polygons and conservative circular proxies. Rotated boundaries, concave rooms, walls, columns, prohibited zones and furniture pairs are validated by the existing authoritative JTS backend. Invalid saves return 422.
- Frame-coalesced drag previews, cached fixed-scene validation, one history entry per completed gesture, cancellation cleanup and camera-orbit restoration. Invalid mouse gestures revert; invalid numeric edits show feedback and disable saving.
- Optional per-instance `rotationYDegrees` in existing JSON persistence, backward-compatible constructors and absent-field defaults. Legacy XYZ/ZYX layouts retain their old pivots/angles. Locked edits are rejected on both frontend and backend. No database schema migration.
- Explicit manual yaw is preserved by optimization. The existing bounded discrete search remains in place for legacy orientations; final results are independently revalidated. Continuous-angle optimization is not implemented.

See [transform contract and controls](furniture-rotation.md) for representation and interaction details.

## Executed checks

- Baseline: **134 backend / 113 frontend tests passed** before implementation.
- Final backend: **142 tests, zero failures/errors/skips**, including precise JSON round trips, stable rotated centers and areas, arbitrary angles/quadrants, irregular/circular proxies, concave floorplans, wall/column/zone collisions, near-wall bounds, locked save rejection, project duplication and optimizer pose preservation. Existing tenant/RLS, API, packing, glTF and adaptive suites pass. [Machine-readable totals](../.local/rotation/backend-tests.json).
- Final frontend: **120 tests passed**. Includes normalization/radian conversion, 37.5° precision, legacy 90° compatibility, proxy transforms, rotated collision broad/narrow phases, invalid gesture cancellation, transaction undo/redo, duplicates and locked instances. Existing editor, geometry, import worker and adaptive resource tests pass.
- TypeScript and production Vite build pass. The pre-existing large Three.js chunk warning remains. Backend packaging passes. Windows initially locked the running executable JAR during repackage; packaging succeeded after stopping only the identified SPACIUM Java process. The final service uses that successful package.
- **10 native Chrome acceptance checks pass**, using an actual imported CC0 chair, genuine textured School Desk 01 and Potted Plant 01 in a Custom Space. Selection clicks an actual GLB triangle. Native mouse events rotate the real 3D ring and Top View ring. Inspector entry sets 37°, Top/Split views synchronize, a 45° boundary crossing produces visible errors and authoritative 422 rejection, undo/redo work, Save/refresh preserves 37.5°, copies independently retain 225°, optimization preserves yaw, project duplication retains yaw, and a foreign organization receives 404. [Raw journey](../.local/rotation/acceptance-final.json).
- **Actual backend restart passes**: the entire saved project snapshot, asset references, dimensions, positions, instance UUIDs, version, original 37.5° angle and independent copy match exactly. Real meshes load again. [Restart evidence](../.local/rotation/restart-results.json).
- Native mouse rotation in the **100-real-furniture** Split View scene passes, changes the selected real chair from 0° to 270°, requests **zero** additional models, undoes correctly and leaves the backend snapshot unchanged. [Dense evidence](../.local/rotation/rotation-density.json).

## Real screenshots

- [Actual imported chair selected by its mesh](../.local/rotation/selected-real-imported-chair.png)
- [3D circular Y rotation gizmo](../.local/rotation/3d-rotation-gizmo.png)
- [Real mouse-rotated chair](../.local/rotation/mouse-rotated-real-chair.png)
- [37° Top View](../.local/rotation/top-37-degrees.png)
- [37° synchronized Split View](../.local/rotation/split-37-degrees.png)
- [Top View mouse rotation](../.local/rotation/top-mouse-rotation.png)
- [Invalid rotated boundary crossing](../.local/rotation/rotated-boundary-collision.png)
- [Independent chair instances](../.local/rotation/independent-instance-rotation.png)
- [Exact angle after backend restart](../.local/rotation/reopened-after-backend-restart.png)
- [100 real furniture instances and rotation handle](../.local/rotation/dense-100-rotation.png)

## Performance observations and limits

Original GLB processing, shared geometry/textures, worker validation, adaptive LOD and budgets remain in place. `FurnitureVisual.tsx` is byte-identical to the pre-milestone checkpoint; yaw is applied by the existing instance parent. Polygon-envelope rejection avoids expensive triangle intersection for distant rotated pairs. Both pointer paths coalesce preview updates through the editor's existing animation-frame queue and flush the final sample on release.

The final three-instance 16-event native 3D rotation plus inspector read took **2561 ms**, with **zero new GLB requests**. A 16-event rotation in the 100-instance scene took **5082 ms**, also with **zero new model requests**. These include Playwright transport, validation, inspector work and SwiftShader software rendering; they are not pure event-handler timings or GPU FPS. Dense interaction retains noticeable latency and is not claimed to be uniformly smooth.

One existing adaptive benchmark rerun uses the same saved 10/25/50/100 real-furniture scenes, ten distinct sources including the private processed plant, three six-event movement samples per scene, Balanced mode, installed headless Chrome/SwiftShader at 1800×1200 and fresh navigations. Model response counts include cache hits and LOD variants. Every persisted snapshot stayed unchanged.

| Instances | Model readiness ms | Median 6-event drag ms | RAF median / p95 ms | Model responses |
|---:|---:|---:|---:|---:|
| 10 | 3922 | 594 | 6.1 / 12.0 | 11 |
| 25 | 3607 | 778 | 6.1 / 12.2 | 10 |
| 50 | 3711 | 983 | 6.3 / 18.2 | 11 |
| 100 | 4511 | 1555 | 12.2 / 18.4 | 10 |

The 100-instance movement median was about 1.55 s versus the previous checkpoint's 1.47 s; the 25-instance run was slower (778 ms versus 263 ms). Other scene measurements vary. Small development/software-rendering samples do not establish a universal speed guarantee or a statistically isolated regression. [Current measurements](../.local/rotation/performance-final.json), [preserved baseline](../.local/rotation/performance-baseline.json), [rotation measurement](../.local/rotation/rotation-performance.json). An earlier benchmark was interrupted by replacing the live JAR; the successful rerun above used the stable packaged backend.

Remaining scope limits: yaw-only furniture rotation; no pitch/roll; no continuous-angle optimizer; no automatic semantic forward-direction calibration; circular proxies use the existing conservative 64-gon tolerance. Numeric controls provide keyboard access. The dense scene's software-rendered interaction latency remains a practical limitation.

## Checkpoints and preservation

- Protected primary `.git` was neither reset nor deleted. It already reported application files as untracked at baseline; the source checkpoint is an archive, not a Git commit.
- Verified pre-change source: `.local/checkpoints/pre-m53-20261031195402.zip`; SHA-256 `0DAF94734324F0CDB5745DA3FF9F61649C8836AF3A3033689C4BD114960C108F`. All **220** extracted file hashes match archive contents. [Source manifest](../.local/rotation/source-manifest.json), [checkpoint metadata](../.local/rotation/source-checkpoint.json), [review diff](../.local/rotation/changes.patch).
- Fresh database backup: `.local/backups/post-m51-20261031195629.dump`; SHA-256 `052CD7FC0E6CBC937AFC564FAADA041DD82B82E90ABEC215F43A53942C1FBBCC`. Restored successfully into separate database `spacium_m51_final_20261031195629`. All **7** protected tables retained forced RLS.
- Asset backup: `.local/backups/post-m51-assets-20261031195629.zip`; SHA-256 `935EAB8B245CF7F7589A9052F4339733B8236E111EF7966C27F0AF99E433B988`. All **65** backed-up files restored and verified; final source files still match those same original hashes. [Backup metadata](../.local/rotation/pre-backup.json), [final asset preservation](../.local/rotation/asset-preservation.json).
- Comparison against the restored baseline found **zero missing or changed original rows** in projects, users, organizations, memberships, library items and shape templates. Acceptance adds isolated test projects/accounts; it does not rewrite existing records. [Preservation evidence](../.local/rotation/original-data-verification.json).
- Final reviewable source archive: `.local/checkpoints/m53-source.zip`; its hash and verified file count are recorded in [final checkpoint metadata](../.local/rotation/final-checkpoint.json). It excludes `.git`, secrets, caches and build outputs.

## Manual test

1. Open http://127.0.0.1:5173, sign in, and open a Custom Space containing a real chair, desk and plant. Select the chair's visible mesh.
2. Click **Rotate**. Drag the green Y circle toward the desk. The chair stays on its calibrated floor center; camera orbit resumes after release.
3. In **Orientation**, enter **37** under Rotation Y and press Enter. Try ±90°, Reset, Snap rotation and a different snap interval. Turn snapping off for free mouse rotation.
4. Switch to **2D** and **Split**. Drag the teal ring and confirm the actual 3D chair and footprint update together. Undo and redo the gesture.
5. Rotate near a wall/desk. Invalid mouse placement reverts on release; invalid numeric placement shows validation feedback and disables Save. Restore a valid position.
6. Enter **37.5**, click **Save project**, and refresh. The inspector must still read 37.5°.
7. Restart the backend with `powershell -ExecutionPolicy Bypass -File scripts/start-rotation-local.ps1`, reopen the room and verify 37.5° again.
8. Duplicate the chair, place the copy in clear space and set it to 225°. The first chair remains at 37.5°. Save; try an optimization preview and confirm manually set angles remain intact.
