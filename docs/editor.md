# Spatial editor - Milestone 4C

The Studio edits the existing versioned Project aggregate. No editor-only preferences, measurements, ghosts or history are written to PostgreSQL. The Milestone 4B.2 backend remains authoritative and the optimization algorithm is unchanged.

## Interaction modes

| Mode | Object interaction | Empty space |
| --- | --- | --- |
| Select | Click selects; double-click inspects | Orbit in 3D; pan in 2D |
| Direct Drag | Hold the actual mesh or footprint; preview, then release | Orbit in 3D; pan in 2D |
| XYZ | Existing translation handles in 3D | Existing camera controls |
| Measurement | Pick two rendered-surface or plan points | Floor/plan point picking |

Direct horizontal movement retains the object's existing Y coordinate. Mesh dragging uses a Three.js ray/placement-plane intersection with the initial pointer offset retained, so selecting a point away from the pivot does not jump the object. The pivot remains the oriented minimum corner in millimeters; rendering converts to centered meter geometry only at the viewport boundary.

Options offers a controlled vertical Y drag for non-fragile BOX objects in 3D. X/Z stay fixed. A near-vertical camera cannot define a stable vertical drag plane; the editor asks the user to orbit or use numeric Y/XYZ controls. Top View always edits X/Z and retains Y. Custom objects remain upright and floor-only under the original policy.

OrbitControls are disabled for an object gesture. A shared interaction cancellation coordinator owns the active pointer transaction across both views. Escape, pointer cancellation, blur, viewport exit, mode changes and project resets release listeners/capture, restore the original pose and reset the camera's gesture state. Continuous movement is a temporary pose overlay; only one completed action enters the project/history. A click/double-click without movement is not a move.

Direct/2D movement rejects invalid completed placements and reports the reason. Existing numeric editing and XYZ handles retain the earlier invalid-draft model: an invalid pose may remain in the draft, is highlighted and cannot be saved. Every final save still runs the complete server validator.

## Library drops

Both Library and Shapes cards are draggable, while their existing Add buttons remain available. Dragging a card creates a session-local copied geometry snapshot with a new UUID. No geometry is trusted from arbitrary drag text or a cross-application payload. The real translucent 3D/SVG ghost follows the floor intersection and the shared snap settings. Both views can show the same ghost.

Green indicates a valid candidate; red and a reason indicate collision, bounds, geometry/orientation, weight, support or inventory-limit failure. A valid release adds exactly one independent instance; an invalid release, Escape or outside drop adds nothing. Dragging a quantity card adds one instance, while its Add button retains the existing quantity behavior. The 500-instance cap includes unplaced inventory.

Dropped instances get independent UUID/name/reference/notes/pose/source/appearance/handling fields. Tracking references start empty. Editing an instance does not mutate its library definition. Templates are copied, not dereferenced across organizations. Library drops are floor placements; automatic placement on another mesh is not implemented. Use the inspector or XYZ tools for supported BOX stacking.

## Snapping

- Grid snapping is separate from grid visibility. Presets are 10, 50 and 100 mm; the numeric custom increment accepts whole millimeters from 1 to 1000. Off still produces integer-mm positions.
- Floor snapping attracts an eligible vertical pose within 20 mm of Y=0. Horizontal gestures retain their existing Y rather than unexpectedly dropping stacked cargo.
- Optional object alignment considers container boundaries and object envelope sides; BOX Y alignment considers eligible support top faces. It tries the nearest combined contacts and individual axes, accepting an alignment only if the actual footprint/support validator accepts it.
- Green guides show the actual aligned edge/envelope plane, not an unrelated minimum-corner coordinate.
- Custom alignment is conservative envelope alignment, not exact circular/polygon surface snapping. Collision checks remain the real concave-footprint/64-gon policy. No AABB-only collision fallback was introduced.

The same pure snapping function serves direct dragging, feasible XYZ-axis changes, library ghosts and top-view movement. Display grids can be coarser than the physical snap increment to remain legible when zoomed out.

## One synchronized 2D/3D model

Perspective, Top and Split modes read one displayed Project. Top View is an interactive SVG X/Z projection, using the existing footprint transformation. BOX/prism/polygon outlines use their actual oriented vertices; L recesses remain empty. Cylinders display their analytic circular footprint; collision still uses the documented conservative 64-gon. There is no second editable arrangement to merge.

Top View supports pointer selection/inspection, current-level movement, wheel zoom anchored at the cursor, empty-space pan, explicit Pan/Fit controls, height filters and focus. All-height drawing orders footprints by bottom Y and stable UUID. Height options identify exact bottom-Y levels, rather than claiming a physical section cut. Scene Explorer can select every object; focusing a selected object reveals its level if a different level was filtered. Names/references and Y indicators are optional; text is kept at readable screen size, shortened to the footprint width and suppressed at very low zoom except for selection. Full identity remains in title/inspector/Explorer.

The interaction surface has a stable size when the inspector changes. SVG gestures retain their initial screen/world scale, preventing a selection-induced coordinate jump. Split View resizes both surfaces and stacks them on narrower layouts. Hiding an object remains a display preference; hidden geometry still participates in validation and optimization.

## History and productivity

Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z operate the editor history, including while a property field has focus. Toolbar Undo/Redo are also available. A completed drag is one entry; individual metadata typing into the same field coalesces for 900 ms. History supports the existing add/remove, pose/orientation, geometry/dimension, metadata, lock/constraint and space changes. A new edit clears redo.

History is bounded to 100 entries and an 8 MiB estimated serialized-payload budget. Snapshots share immutable objects where possible. Undo restores editable content while retaining the current project ID, server version and timestamps; it never rolls a version backwards. Loading/saving, accepting optimization and rebasing a newer server version clear history. This conservative save barrier intentionally means Undo does not cross a persisted transaction. Refresh does not resurrect history.

An optimization preview preserves the previous draft/history but disables editing and Undo/Redo while active. Cancel restores the source draft/history. Accept saves through the original optimistic PUT and starts a new history baseline only on success. A 409 or validation failure never becomes a successful acceptance.

Duplicate, Ctrl+D and session-local Ctrl+C/Ctrl+V create a new unplaced instance, preserving source geometry and physical properties but issuing a new UUID, adding a copy suffix and clearing the tracking reference. References are not silently duplicated. Delete/Backspace and the existing Remove button remove the selected unlocked instance. Normal text copy/paste in fields is retained. Locked removals still obey the backend's unlock-and-save rule. Focus is available in the toolbar, inspector and Explorer.

Selection and transforms remain single-object operations. Ctrl+Click multi-selection, select-all, group transforms and OS-level object clipboard exchange are deferred optional productivity work; no decorative controls advertise them.

## X-Ray and measurement

X-Ray changes render materials only: translucent objects/floor/envelope, opaque outlines and a stronger selection highlight. Turning it off restores the stored appearance. Visibility, occupancy, optimization and source geometry are unchanged. Ray selection still picks the nearest mesh; use Scene Explorer/Focus to select an obscured object. Click-through cycling and section planes are not implemented.

Measurement uses two fixed world points. In 3D, ray hits on actual rendered meshes/floor provide X/Y/Z and Euclidean distance. In 2D, SVG inverse transforms provide horizontal X/Z points and Y is excluded. Switching point-picking dimensions starts a new pair, avoiding mixed coordinate meanings. Units are mm/cm/m; markers, a line, distance and inspectable coordinates are displayed. Clear removes the pair; Exit returns to Select; Escape cancels/exits. Measurements do not create history or project writes.

The numeric distance is calculated from world coordinates, not screen pixels or a guessed scale. Picking accuracy depends on mouse/view resolution and the rendered surface, including cylinder tessellation. This is not a metrology or engineering-accuracy certification. Points are fixed locations, not constraints tethered to objects after later movement.

## State, validation and tenancy

```mermaid
flowchart LR
  DB[Versioned PostgreSQL Project] --> Query[Organization-scoped query cache]
  Query --> Draft[Immutable unsaved draft]
  Draft --> Overlay[Temporary pose overlay]
  Ghost[Session-local library ghost] --> Views[3D / SVG Top / Split]
  Overlay --> Views
  Views --> Fields[Explorer / inspector / labels]
  Draft --> History[Bounded local undo / redo]
  Overlay --> Check[Shared footprint / support checks]
  Check --> Commit[One completed draft action]
  Commit --> Draft
  Draft --> Save[Explicit versioned save]
  Save --> Authoritative[Server geometry + RBAC + RLS]
  Authoritative --> DB
```

`store.ts` owns the draft, bounded history, selection/visibility and pose transaction. `editorTools.ts` owns view/input/snap preferences and guides. `catalogDrag.ts` owns copied templates/ghosts. `measurement.ts` owns point pairs/units. SVG pan/zoom and WebGL camera controls are viewport-local. Optimization previews retain their existing independent hook.

`placementModel.ts` caches definition and fixed-pair checks for a stable draft/gesture. Every preview still checks the moving footprint against occupied objects and rechecks support, including boxes that would lose their base. Both views and the save-disabled indicator share its result. The default full frontend validator is unchanged; backend validation remains final. Pointer samples do not clone/write the whole project or append history entries. Cargo meshes are memoized and source geometry buffers are not rebuilt for pose/metadata changes.

`interaction.ts` retains only the active cancellation callback, not project data. Native event listeners, ResizeObservers, captures and Three.js buffers are released on completion/unmount. Authentication reset, organization switch, project load and logout clear selection, previews, clipboard/history, measurements and private session state. Existing scoped catalog/query clearing is preserved. VIEWER can inspect, change views, use X-Ray and measure; editing/drop/history/save controls and keyboard mutations are disabled. Backend permissions, CSRF, versioning and FORCE RLS were not changed.

See [4C verification](verification-milestone-4c.md) for executed tests, screenshots, measured responsiveness, backup/checkpoint restoration and exact startup instructions.


## Milestone 5 integration

Custom spaces reuse the existing editor. Space Builder stages floor/structure/zone edits and applies one undoable space snapshot. Applying updates actual floor/walls, both views and shared placement validation without moving objects. Structural selection opens numeric builder properties; inventory direct dragging remains unchanged. Zone visibility is transient and cannot change exclusions. See [space workflow](spaces.md).

## Milestone 5.1

Real GLB furniture uses the same instance state, selection, direct dragging, 0/90 Y rotation, Top/Split View, history and save workflow. The Furniture Inspector exposes calibrated visual dimensions and proxy approximation. See [Furniture](furniture.md).


## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
