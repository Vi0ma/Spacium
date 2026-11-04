# Custom spaces and spatial constraints (Milestone 5)

## One project aggregate

CUSTOM joins TRUCK, PALLET and CONTAINER. All use the same Project, inventory, editor, preview API and versioned saves. Optional `space.definition` stores version 1 geometry. Missing definitions on old projects retain rectangular behavior; CUSTOM writes/previews require a definition. No furniture-specific object model or importer exists.

Definition fields: version, name, description, footprint (one simple closed polygon in X/Z), wallThickness (visual, outward), optional closed state, obstacles and zones. Height remains `space.size.height`; width/depth must equal footprint bounds. Coordinates are nonnegative whole millimeters, minimum floor X/Z zero, maximum 1,000,000. Polygon limits and invalid-edge rules match Shape Studio: 3?128 vertices, no holes, degeneracy, self-touching or intersections. Unknown versions fail validation. Up to 100 obstacles and 100 zones are accepted.

Obstacles have UUID, name, description, type, tagged source geometry, position, upright XYZ/ZYX orientation and lock. Types are RECTANGULAR_COLUMN, CIRCULAR_COLUMN, BLOCK and WALL. Circular columns use source cylinders; others use actual boxes, so WALL has real thickness and height. Obstacles are fixed exclusions during optimization, never inventory or supports. Their vertical intervals matter. Structural overlap is allowed; capacity deductions use unions. Locked structural records follow unlock/save-before-removal rules and cannot change placement while still locked.

Zones have UUID, name, description, type, color and global polygon vertices. NO_PLACEMENT reserves the entire usable room height; VISUAL_ZONE has no physical restriction. Zones must be inside the room. Hiding zones changes visualization only. Overlapping zones are allowed. There are no category/priority/weight-distribution rules.

## Actual geometry and validation

The Java `SpaceGeometry` validator reuses ShapeGeometry input checks and JTS polygons. Occupied footprints must have at most 0.000001 mm^2 outside the usable floor, and no positive intersection above that tolerance with a forbidden footprint or vertically overlapping structural solid. Contact is allowed. Inventory broad bounds, weight, orientation, support, fragility, lock and identity rules remain unchanged. Cylinders retain the conservative circumscribed 64-gon policy; volumes remain analytic.

Project saves and independent optimization-result validation share these rules. The optimizer prepares static floor/obstacle/zone polygons once per run. Frontend validation uses the same footprint transformations and triangulated polygon intersections for immediate feedback; static definitions and triangulations are cached by immutable source identity. Final server validation remains authoritative. Both numeric and mouse editing, ghosts, previews and saves consume these rules.

The floor renderer extrudes the actual polygon; Top View uses that same contour. Per-edge translucent wall boxes lie outward from the usable boundary. They are visualization only and do not reduce usable floor or duplicate physical exclusions. Corners are simple segment joins, not architectural miters. Internal walls must be explicit WALL obstacles. Doors, windows, wall openings, holes and arbitrary angled structural walls are deferred; there are no decorative opening controls or unsupported access-clearance claims.

## Builder and editor workflow

Create Project -> Custom Space gives a quick rectangle with height, name, description and payload limit. Rectangular dimension changes explicitly replace the contour. Draw irregular rooms with the reused Sketcher: New contour, grid extent/step, point clicks, close, vertex drag, coordinate edit, deletion, sketch undo/redo and Fit contour. Coordinate inputs are always mm; the bounds display can use mm or meters. Floor closure normalizes the origin. Zone drawing preserves global coordinates and does not normalize its position.

In Studio, open Space Builder, select Floorplan or a structural record, make staged changes and **Apply space edits**. This is one project history action. Cancel discards staged changes. Applying updates actual 2D/3D geometry, validation and future optimization without moving inventory. Invalid inventory blocks Save but can be repaired or optimized. Invalid structural definitions cannot be applied. Save project explicitly persists the applied definition through optimistic versioning.

Structural records can be selected in either view; movement/dimensions/orientation/metadata/lock/duplicate/delete use the builder's numeric property panel. Direct mesh dragging remains an inventory tool; structural mouse transforms are deferred. Shape/box library drops, top/split views, labels, object inspector, snapping, X-Ray, measurements and existing history continue using the same inventory draft. Viewer can inspect definitions and toggle visual tools but cannot apply structure changes. Temporary selection and zone visibility reset on project/tenant/session changes.

## Packing and metrics

The existing ExtremePointPacker is extended, not replaced. Existing decreasing actual-volume/UUID sorting, orientation order and low-Y/Z/X first-valid scoring remain. Locked inventory registers first. Static obstacles contribute shape/envelope contact anchors; room and forbidden-zone vertices contribute moving-footprint contact translations. Candidate positions are bounded/pruned deterministically (4096 defaults), boundary contacts have a 65,536 pair cap, and the existing total evaluation budget remains. Actual containment and exclusions are checked for each accepted candidate and the whole result is independently validated. Failure to find a candidate is a heuristic failure, not proof that placement is impossible.

Optimization returns `spaceMetrics`: actual gross polygon area, usable floor after unioning all obstacle and forbidden footprints, height, actual gross extruded volume and a conservative usable-volume approximation. The approximation extrudes the remaining floor through full height, so a short block's footprint is deducted through the full height. Overlapping exclusions are deducted only once; visual zones never deduct capacity. Utilization uses actual placed inventory volume divided by **gross** room volume. Structural geometry never enters inventory counts, weight or inventory-volume statistics. The existing collision counter counts inventory pair probes; structural exclusion work is included in execution time, not that counter.

See [verification](verification-milestone-5.md) for actual tests, screenshots, benchmark limits, migration safety and startup.
