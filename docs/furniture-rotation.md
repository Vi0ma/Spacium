# Furniture orientation

Select a real furniture mesh or its Scene Explorer row, then choose **Rotate** in the Studio toolbar. Drag the green circular Y handle in 3D, or the teal circular handle in Top View. Split View synchronizes both. Camera orbit is suspended during a 3D rotation gesture. Escape, pointer cancellation, view changes and window blur cancel the active gesture.

The selected furniture inspector has an **Orientation** section. Enter an exact angle and press Enter or leave the field. The −90° / +90° buttons rotate relative to the current angle; Reset sets the displayed orientation to 0°. Mouse snapping defaults to 15° and supports 1°, 5°, 15°, 30°, 45° and 90°. Disable Snap rotation for continuous mouse movement. Numeric entry always accepts a precise angle independently of mouse snapping.

Invalid numeric edits remain visible with validation feedback and saving disabled. Invalid mouse gestures show live feedback and revert on release with a placement notice. Every successful mouse gesture creates one undo entry. Save explicitly to persist edits. Locked objects must be unlocked before rotation.

## Transform contract

`Box.rotationYDegrees` is an optional, finite double in the existing project geometry JSON. It is a per-instance yaw offset normalized to [0, 360). It is supported only for furniture. Missing/null means the legacy orientation remains unchanged. No SQL migration or rewriting of existing snapshots is required. Existing Java constructors remain source compatible.

`orientation` continues to describe dimension permutations. Furniture remains upright, using XYZ or ZYX. Displayed Y angle is `normalize((orientation == ZYX ? 90 : 0) + rotationYDegrees)`. Thus legacy ZYX with no yaw is still exactly 90°. Editing that instance to 37° stores a 307° offset while retaining its legacy footprint center and position. New XYZ instances edited to 37.5° store 37.5° directly. Rendering uses positive Three.js Y rotation, in radians: x′ = cos(a)x + sin(a)z; z′ = −sin(a)x + cos(a)z.

The instance pivot is the center of its calibrated collision envelope, at its floor position. Position retains its original minimum-corner anchor **before** the yaw offset; it is not the minimum corner of the newly rotated AABB. Dimensions, source node transforms, original GLB bytes, model resource sharing and calibration do not change. Existing source bounds centering/floor alignment handles off-origin and nested GLB models. The parent instance transform rotates the mesh and displayed collision proxy together. Instances never modify shared source geometry or textures.

Collision polygons are constructed using the legacy upright footprint, rotated about that same center, then translated into millimeter room coordinates. Rectangles and irregular/concave proxies use true polygons; circular proxies retain the existing conservative circumscribed 64-gon policy. JTS remains authoritative on save and optimization. Positive intersection area above 0.000001 mm² counts as overlap; rectangular envelope containment permits 0.0000001 mm coordinate roundoff. Room boundaries, structural obstacles and prohibited zones use the transformed polygon. Existing legacy non-furniture bounds and handling policies remain intact.

## Optimization boundary

The optimizer remains a bounded discrete-orientation extreme-point heuristic. It does **not** search continuous angles. Furniture with an explicitly edited yaw retains its existing dimension permutation and yaw while optimization searches positions. Locked objects retain their entire pose. Legacy furniture without a yaw field still uses the existing allowed XYZ/ZYX search. Rotated polygons participate in obstacle checks and the independent final solution validator. The heuristic may leave an object unplaced even if some unsearched arrangement could fit.

## Local verification

Run `npm.cmd test` and `npm.cmd run build` in `frontend`. Run the existing Docker Maven tests with `docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven mvn --batch-mode --no-transfer-progress test`.

`node scripts/validate-rotation.mjs` runs native Chrome mouse acceptance in a new isolated acceptance project using the existing local furniture acceptance account and preserved imported chair. It requires the local `.local/m51/account.json` and `.local/m51/results.json` fixtures from furniture acceptance. It checks real-mesh selection, both rotation handles, 37° precision, collision rejection, history, save/refresh, independent copies, project duplication and tenant access. Screenshots/results go to `.local/rotation`. After restarting the backend, `node scripts/validate-rotation.mjs --reopen` checks the complete saved snapshot and 37.5° inspector value again.

On Windows, stop the running SPACIUM Java process before repackaging its JAR; replacing a live executable JAR can lock or disrupt lazy resource/class reads. `powershell -ExecutionPolicy Bypass -File scripts/start-rotation-local.ps1` safely identifies/restarts only the SPACIUM service, starts Vite if needed, waits for backend readiness, and leaves the application at http://127.0.0.1:5173.
