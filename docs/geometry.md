# Supported geometry - Milestone 4B.2

All source dimensions, vertices and minimum-corner positions are integer millimeters. X is width, Y is vertical, Z is depth; renderer units are meters. Weights are integer grams. The legacy Box DTO represents every tagged instance. Geometry, source-derived size/envelope, pose, metadata and appearance are separate. Missing legacy geometry defaults to BOX; source definitions are never silently converted to occupied boxes.

| Geometry | Actual source volume | Supported placement |
| --- | --- | --- |
| BOX | width * height * depth | Existing six allowed dimension permutations, box support and stacking |
| CYLINDER | analytic pi * radius^2 * height | Upright floor-only, non-stackable; XYZ/ZYX |
| PRISM | polygon area * extrusion height | Simple convex or concave polygon, upright floor-only, non-stackable; XYZ/ZYX |
| EXTRUDED_POLYGON | polygon area * extrusion height | Same policy, including concave L recesses |

## Source validity and transforms

Polygon vertices form one simple implicitly closed contour, with no repeated closing vertex, holes or multiple contours. Both windings are accepted. The minimum X and Z must be zero. Reject fewer than 3 or more than 128 vertices, duplicate vertices, zero area, collinear/zero-length adjacent edges, intersections and self-touching. Bounded integer cross-products/shoelace arithmetic use Java long. Coordinates/dimensions are bounded to 1,000,000 mm; radius to 500,000 mm; cylinder display segments to 8-128. JSON fractional integer values are rejected. Derived size must exactly match source bounds; smaller spoofed envelopes fail validation.

XYZ uses the stored footprint. Custom ZYX is proper +90-degree Y yaw: local (x,z) maps to (z,width-x), normalized into the swapped envelope. This matches the centered Three.js rotateY transform, not reflection or arbitrary tilt. A square envelope is insufficient to deduplicate these two orientations for asymmetric polygons. Boxes retain the existing six dimension permutations; no marked-face rotation semantics are introduced.

Meshes use actual Three.js box/cylinder buffers or triangulated polygon extrusion with caps/walls and no bevel. Source definitions are preserved. Display tessellation is independent of collision precision and analytic volume. Mesh geometry is memoized and disposed on replacement. Existing mesh volume/raycast tests verify true L geometry and its empty recess.

## Authoritative collisions

1. Broad phase: strict integer world AABB intersection on X/Z and positive vertical interval intersection on Y. Positive integer heights/positions make Y separation exact; equal top/bottom faces do not collide. No Y epsilon is needed.
2. BOX/BOX retains the exact integer fast path.
3. Narrow phase: build actual polygon footprints and use JTS 1.20.0 intersection area. A collision requires intersection area greater than **0.000001 mm^2**. Faces/edges/point contact have zero area. The area epsilon suppresses floating-point slivers; penetrations at or below it are explicitly tolerated, so this is numerical polygon geometry rather than symbolic exact arithmetic.
4. The source validator runs before polygon operations; JTS isValid checks every constructed ring. Invalid geometry and JTS topology exceptions fail the operation with an explanation. No exception becomes a false valid result.

JTS was selected for validated simple-polygon topology and robust concave overlay, rather than implementing convex-only SAT or a home-grown concave boolean engine. Primary reference: https://locationtech.github.io/jts/javadoc/org/locationtech/jts/geom/Geometry.html . No topology repair changes source geometry behind the user's back.

### Cylinder approximation

A cylinder uses a **circumscribed regular 64-gon**, with vertices at angle 2*pi*(i+0.5)/64 and circumradius r/cos(pi/64), centered at (r,r). Its sides are tangent to the analytic circle; axis-aligned bounds remain exactly 2r, apart from floating-point roundoff. Maximum radial excess is sec(pi/64)-1, approximately 0.1206% of radius (up to about 603 mm at the maximum supported 500,000 mm radius). This is deliberately conservative: near curved contacts it can reject a physically valid gap. It never fills the entire enclosing square. Collision precision does not depend on the editable renderer segment count. Volume is always analytic cylinder volume, not that of the collision proxy or rendered mesh.

### Concave recess example

The footprint (0,0), (600,0), (600,200), (200,200), (200,600), (0,600) has area 200,000 mm^2, not 360,000. A 150 x 150 box at X=200,Z=200 is valid on the floor beside it. At X=199,Z=200 it penetrates the arm and is rejected. Automated geometry, optimizer and versioned API-save tests cover this exact example, including an immovable locked L.

## One policy for every workflow

Geometry.validate is authoritative for manual project saves, acceptance, and independent optimization-result validation. Existing project reads preserve source data; the Studio validates reopened geometry with the same policy. The frontend builds matching footprint polygons and cylinder proxies, triangulates them using Three.js ShapeUtils and sums clipped triangle intersection areas with the same epsilon. Invalid live geometry fails closed. Its tests mirror backend recess, winding, yaw, circle, contact and large-coordinate cases. The server always makes the final save decision.

Custom shapes must be on Y=0, cannot stack and cannot support boxes. Elevated boxes require full footprint support from exactly one eligible BOX at the exact top-face height. Supports must be stackable and non-fragile; fragile cargo stays on the floor. No bridging, strength, cumulative load, stability, arbitrary tilt, holes/arcs or imported meshes are modeled. Bounds, allowed orientations, total loaded weight, locks and identity apply to every geometry.

See [optimization](optimization.md) for deterministic candidate generation, limits and explanations, and [verification](verification-milestone-4b2.md) for tests, actual timings and screenshots.

## Milestone 4C editor consumers

Direct mesh motion, library ghosts, top-view footprints and split-view editing reuse this policy. Top View displays actual concave polygons and analytic circles; collision precision remains the conservative 64-gon policy above. Horizontal gestures retain Y; custom shapes stay floor-only. Grid/floor/envelope alignment never changes source geometry or orientations. Invalid direct/drop candidates are not committed, while the pre-existing numeric/XYZ draft model can retain invalid poses with saving blocked.

The frontend validator's default checks are unchanged. Internal render-cache options partition fixed pair/definition checks from moving bounds/support checks; they are not a save API and cannot override backend validation. Cached preview validity is tested against complete validation, including removed support and previously invalid fixed objects. Measurement uses rendered ray hits or exact SVG world-plane transforms and does not edit geometry. See editor.md for supported controls and limits.


## Milestone 5: usable-space geometry

Custom floorplans use actual simple polygon containment via JTS difference, not bounding envelopes. Positive-area intersections above 0.000001 mm^2 with vertically overlapping structural obstacles or full-height NO_PLACEMENT zones are prohibited. VISUAL_ZONE is display-only. Physical obstacles cannot support inventory. Source cylinder approximation and supported inventory stacking remain unchanged. See [space definitions and wall policy](spaces.md).

## Milestone 5.1

Furniture uses explicit rectangular, circular or polygonal collision proxies with calibrated dimensions. Visible GLB triangles are separate; upright floor-only/non-stackable policies are enforced by the shared validator. See [Furniture geometry and limits](furniture.md).


## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
