# Architecture and geometry

Milestone 3 adds authenticated organizations without replacing the geometry/packing core. Project and library repositories use tenant predicates; PostgreSQL FORCE RLS independently checks active membership, scope and write roles. Global identity/session tables are explicitly separate. See [security architecture and database diagram](security.md) and [migration plan](multitenancy-migration.md).

SPACIUM uses a modular monolith. `project/api` owns validated request/response records and HTTP endpoints; `project/application` owns transactional workflows; `project/persistence` owns JPA and repositories. `geometry` has no Spring dependencies and owns deterministic domain checks. `scenario` owns the supported environment registry. The small library module currently co-locates its API and persistence adapters; split these when update/import workflows are introduced.

```mermaid
flowchart LR
  UI[React pages] --> Query[TanStack Query]
  UI --> Store[Zustand unsaved editor]
  Store --> View[R3F / Three.js viewport]
  Query --> API[Spring REST DTOs]
  API --> App[Transactional project service]
  App --> Geometry[Pure geometry validation]
  App --> Registry[Scenario registry]
  App --> JPA[JPA repositories]
  JPA --> DB[(PostgreSQL)]
  Flyway[Flyway migrations] --> DB
```

Project is the aggregate boundary. A UUID identifies it, timestamps support recent-project views, and a JPA version detects concurrent saves. Configuration and object instances form a JSONB geometry snapshot. This preserves item dimensions and flags even if the reusable library later changes. DTOs are distinct from persistence entities. Migrations constrain scenario IDs and define storage; Hibernate validates rather than generates production schema.

JSONB is intentional for the first single-arrangement aggregate; later migrations will extract arrangements/runs into separate entities and retain structured geometry documents. This avoids pretending that optimization runs already exist. Dashboard counts are computed from actual saved projects and objects, with unavailable optimization values explicitly empty.

The scenario registry supplies capability availability, descriptions and editable defaults to the frontend. Unsupported scenario IDs are rejected by the server. Truck, Pallet and Container share rectangular envelope constraints, including pallet maximum cargo height and total load. Future obstacle, aisle and objective policies should extend registry strategies rather than add UI conditionals.

## Geometry contract

- X = width, Y = vertical height, Z = depth; floor Y = 0.
- Sizes and minimum-corner positions are integer millimeters. UI labels always identify units.
- Weights and weight limits are integer grams represented by Java `long`. Bounds fit safely in JavaScript safe integers.
- Dimensions are 1–1,000,000 mm. Capacity is at most 1 trillion grams. Each instance weighs at most 1 billion grams. A project holds at most 500 instances.
- The viewport converts millimeters to meters with `toWorld`, and translation back to integer millimeters with `fromWorld`. Mesh centers are derived from stored minimum corners plus oriented half-sizes.
- `XYZ`, `XZY`, `YXZ`, `YZX`, `ZXY`, `ZYX` are dimension permutations, not Euler angles. Mirrored faces and face markings are not modeled.
- Overlap requires positive Y interval overlap and actual supported-footprint intersection above the documented area tolerance; boxes retain exact strict integer AABB tests. Touching faces/edges are allowed. Boundary tests use integer arithmetic and long intermediate sums.
- Client validation provides immediate feedback. Server validation is authoritative and runs before a transactional save. Unknown request properties are rejected. Bean Validation checks nested structures and collection limits.
- Milestone 2 enforces full-footprint support by one stackable, non-fragile object, or the floor. Fragile objects stay on the floor. Bridging and engineering stability are not modeled.
- Box snapshots include optional `locked` and `unplaced` flags. Missing flags on legacy records default to false. Unplaced inventory is retained but excluded from occupancy/loaded metrics. No schema rewrite or record migration was needed.

## Frontend boundaries

`types.ts` defines explicit API contracts. `api.ts` centralizes HTTP and error handling. Query cache contains saved server records; Zustand holds a deep-cloned working project. The studio prevents refetches from replacing dirty edits, warns on navigation, and updates the cache only after a successful save. The viewport is lazy-loaded. It uses primitive boxes and local lighting, with an error boundary for failed WebGL initialization.

No user data is persisted to localStorage. The database remains authoritative. Future OpenAPI generation should replace manually synchronized TypeScript DTOs as the API expands.

## Optimization boundary

`optimization/domain` owns the pure Java deterministic packer, result contracts and independent solution validator. The stateless `optimization/api` adapter validates scenario support and invokes the engine with the current unsaved inventory; it never reads/writes project storage. Geometry validation is shared with project saves. The React preview hook holds a separate result snapshot, preserving the prior draft until explicit acceptance. Accept & save uses the existing versioned PUT; cancel discards only the preview. See `optimization.md` for the algorithm, search budgets and physical-model limits.

## Milestone 4A: scene exploration and inspection

The persisted Project aggregate and backend DTO/API/security contracts are unchanged. Object IDs, integer millimeters/grams, orientations and optimistic versions retain their existing semantics. No migration or new shape discriminator was introduced.

- `studio/SceneExplorer.tsx` projects the entire current inventory into a searchable/filterable flat list or expandable support tree. Rendering does not remove unplaced objects from inventory.
- `geometry.supportingObject` shares the frontend's support predicate with validation: exact bottom/top Y equality, positive height, containment of the full oriented footprint, eligible support object. This matches the existing Java Geometry rule. Positive vertical edges prevent cycles. Invalid floating roots remain explicit, not attached by proximity.
- `studio/scene.ts` provides inventory filtering/status, stable-ID error attribution, support relationships, focus centers and the implemented rectangular geometry descriptor. New shapes must supply real domain and renderer/validator implementations; they are not enabled by speculative registry entries.
- `ObjectProperties` retains quick editing; `BoxInspector` adds detailed box editing and computed facts. Mesh/list double-clicks call the same store inspection action. Read-only and locked controls retain existing restrictions; the server is authoritative on save.
- The editor store separates transient `hiddenIds`, inspector and camera-focus requests from persisted geometry. Hiding never changes geometry, quantities, weight, validation or optimization input. These transient fields reset on workspace/project change and logout. Visibility persists only within the current editor session, including same-project saves.
- `Viewport.CameraFocus` frames the oriented bounding sphere using camera aspect/FOV and updates the actual OrbitControls target. Reset clears the focus request. Focus does not rewrite object coordinates. TransformControls retains its previous mouse implementation, live integer position updates and default-orbit dragging coordination.

No new endpoints or authorization exceptions exist. Tenant-aware query keys, cache clearing, JDBC tenant scope, RLS and version conflict behavior remain in force. Scene filtering/visibility are permitted for viewers because they are local display actions. Future geometry types require corresponding server contracts and constraints, not just UI labels.

## Milestone 4A.1: instance identity and projected labels

Geometry.Box adds optional instanceReference (80 characters) and description (2,000 characters), normalized to empty strings on legacy/missing/null JSON. The existing name is the individual display name; sku is the product reference. Library.Item deliberately does not gain these instance fields. No Flyway migration or destructive backfill is required: existing JSONB documents are read compatibly and include the new fields on subsequent saves. Project-level tenant keys/RLS, authorization, transactions and optimistic versions are unchanged.

Box.at, Box.asUnplaced and batch expansion copy all metadata. SolutionValidator compares the complete normalized definition, including these fields, independently of position/orientation/status changes; locked results remain exactly equal. The frontend preview boundary also rejects identity loss instead of silently accepting a mismatched/older server response. Duplication preserves the complete geometry snapshot, including object UUIDs scoped to that project aggregate.

ObjectLabels uses a single ordinary DOM overlay projected by a React Three Fiber useFrame controller, rather than a separate canvas/font/texture per label. Projection updates at most 30 times per second and writes node transforms without React state updates per frame. Oriented dimensions determine the true top-face anchor. labels.ts deterministically sorts selected-first, distance, UUID; tries seven nearby vertical slots, then suppresses unresolved overlaps/offscreen anchors. Leader lines connect displaced labels to their projected object anchor. Compact labels reduce dimensions/fonts at distance. Label content uses escaped React text; names/notes are never interpreted as HTML. The overlay, label boxes and leaders all have pointer-events:none, preserving TransformControls and viewport selection.

Only visible placed inventory participates in labels. Hidden objects remain in geometry validation/optimization. Toggle state belongs to Studio, resets on project/tenant change and is not persisted. Instance edits use existing UUID-based immutable updates; no library synchronization or SKU-based identity lookup is introduced. Current implementation is bounded by the existing 500-object inventory cap; 100-object browser behavior and timing were measured, not inferred from a synthetic dashboard.

## Milestone 4B: source geometry and private shape templates

The legacy Box instance DTO now contains a sealed ShapeGeometry.Definition (BOX/CYLINDER/PRISM/EXTRUDED_POLYGON), a separate Appearance, existing identity metadata, pose and handling constraints. Size is a checked derived envelope. This preserves the established project JSONB aggregate, version mechanism, request tenant context and repository/RLS isolation. Compatibility constructors/defaults read legacy snapshots without rewriting existing rows.

ShapeTemplates is a transactional application service with validated DTOs; ShapeController exposes CRUD/duplicate, and ShapeTemplateEntity/Repository own persistence. Flyway V7 adds a tenant-aware unique key, index and all four membership/role-aware FORCE RLS policies. Audit events record mutations. Templates have their own optimistic version. Instances embed snapshots rather than foreign references, so template changes/deletion cannot alter or orphan a project. The actual geometry source, not a template lookup, survives project duplication and backend restarts.

```mermaid
flowchart LR
  Templates[Organization shape library] --> Editor[Shape Studio / Sketcher]
  Editor --> Source[Tagged geometry + appearance]
  Source --> Preview[Memoized actual mesh builder]
  Templates --> Copy[New instance UUID + copied source]
  Copy --> Project[Versioned tenant project snapshot]
  Project --> Studio[Existing scene / inspector / gizmo / labels]
  Project --> Validate[Definitions + derived AABB / load / locks / support]
  Project --> Gate[Validated mixed-geometry inventory]
  Gate --> Packer[Deterministic geometry-aware extreme point packer]
```

Frontend shapes/geometry.ts owns the typed contract, validation, source bounds and analytic volumes; mesh.ts handles actual buffer geometry; Sketcher owns bounded interactive contour history; GeometryFields is shared with the instance inspector; ShapeStudio and StudioShapes provide scoped template management and project integration. Shape queries include organization IDs. A shared dirty bit (no geometry/private metadata) lets organization/logout navigation warn about unfinished shape edits. Source meshes and instance metadata are discarded on tenant changes; no global private model cache exists.

See [geometry details](geometry.md), [API](api.md), [migration safety](custom-geometry-migration.md) and [verification](verification.md). Mixed packing and manual editing use the actual-footprint collision policy described in geometry.md. Custom shapes remain floor-only.

## Milestone 4B.2 geometry-aware optimization

`geometry/Footprints` builds validated JTS polygons in world X/Z coordinates. `Geometry.overlaps` retains strict integer AABB/Y broad-phase checks and box fast paths, then uses positive-area polygon intersection. Polygon operations fail closed on invalid topology or numerical topology exceptions. Cylinder occupancy uses a fixed conservative circumscribed 64-gon; volume remains analytic. The same authoritative Geometry validator runs for manual saves and independently for generated solutions. The frontend triangulates matching footprints and clips triangle intersections for immediate feedback.

`ShapeCandidates` supplements the preserved ExtremePointPacker with envelope/vertex contact translations, boundary anchors and integer-rounded curved contacts. Coarse anchors are protected from fine-contact crowding; each moving object has a fresh bounded pool. Custom yaw orientations are never deduplicated solely by envelope dimensions. The original box support, locks, deterministic order, evaluation budget, identity validation and preview/accept workflow remain. No schema, RBAC, CSRF, tenant transaction or RLS changes were needed. See optimization.md for scoring, safeguards and counters, and verification-milestone-4b2.md for actual results.

## Milestone 4C - one spatial editing model

The backend, database schema and mixed optimizer are unchanged. The organization-scoped query cache retains persisted Project records; `store.ts` owns the immutable unsaved draft and bounded/version-safe history. A transient pose overlay drives shared 3D, SVG Top, Split, inspector and label rendering. A completed gesture is one project action. Template ghosts, measurements, camera/pan state and toolbar preferences stay outside Project JSON.

`placementModel.ts` caches fixed definitions/pairs per draft/gesture while rechecking the moved footprint and every affected support. Both views and the save indicator share this result; full default client validation and authoritative server validation remain. `gestureFrame.ts` coalesces direct/top pointer samples per animation frame and flushes the final sample on release; cancellation discards pending frames. Existing XYZ controls retain their explicit invalid-draft workflow. `interaction.ts` coordinates capture/listener/camera cancellation across views and resets.

`TopView.tsx` uses actual transformed X/Z polygons and analytic circular display footprints, inverse SVG coordinates, height filters and one shared source model. `useDirectDrag.ts` uses Three.js world ray/placement planes with retained grab offsets. `snapping.ts` serves every input path; custom alignment remains conservative envelope alignment with real narrow-phase validation. `CatalogDrop.tsx` creates actual independent snapshots only on valid release. `editorTools.ts` and `measurement.ts` own resettable session preferences and world points.

Undo/redo retains current server versions and clears across save/load/version/tenant barriers. Accepted optimization starts a new baseline; cancel preserves prior history. Authentication/organization reset now calls one complete editor clear instead of resetting only the older selection fields. No new authorization or RLS bypass exists. See [editor contract](editor.md) and [executed 4C verification](verification-milestone-4c.md).


## Milestone 5: custom-space aggregate

Optional versioned SpaceGeometry.Definition extends the existing JSONB project aggregate. Structural obstacles and zones remain distinct from inventory. V8 only broadens the project scenario CHECK to CUSTOM; tenant keys, FORCE RLS, roles and versioning are unchanged. SpaceGeometry owns authoritative polygon containment/exclusions/union metrics; the preserved packer prepares static geometry and uses the shared validator. React spaces/model, SpaceBuilder, StudioSpace and SpaceScene integrate with the existing draft/history and actual Top View. Staged builder changes apply as one history action. See [custom spaces](spaces.md).

## Milestone 5.1

Furniture rendering and storage are separate from collision geometry. Optional immutable asset references extend the existing project aggregate; V9 tenant-isolated metadata points to persistent authenticated binaries. See [Furniture architecture](furniture.md).


Direct glTF import packages local folder/ZIP dependencies into GLB in the browser, then reuses the existing authoritative asset endpoint. No archive extraction, remote fetching or schema change is involved. See [packaging architecture](gltf-import.md).

## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
