# Milestone 4B.2 — 3D packing

## Algorithm

`EXTREME_POINT_MIXED_FOOTPRINT_V2` is a deterministic heuristic implemented in `optimization/domain/ExtremePointPacker`. It has no controllers, repositories, Spring components, or UI dependencies.

1. Validate definitions: positive bounded integer sizes and weights, unique IDs, allowed orientation set, valid inventory size.
2. Expand optional batches into instances. The first keeps its prototype UUID; additional instances use name-based UUIDs from `prototype-id#instance-index`. Locked batches must have quantity one. Editor inventories are already expanded.
3. Validate locked objects as a complete supported arrangement and reserve their occupied volumes and payload. An elevated locked object requires its support to be locked too; the engine will not guess a new support beneath an immovable object.
4. Sort movable instances by decreasing actual source geometric volume, then ascending UUID string. Input list order and Set iteration order cannot change tie-breaking.
5. Start with the origin and positive face anchors of locked objects. After placing each object, add its +X/+Y/+Z face anchors and orthogonal projections onto coordinate planes. Remove candidates inside solid boxes or outside the space; do not prune custom recesses by their envelopes. Mixed inventories add the geometry contacts documented below. Store candidates in a sorted set to eliminate duplicates.
6. Evaluate points in lexicographic **Y, Z, X** order (floor first, then depth, then width). At each point, try allowed orientations (custom shapes retain both upright yaw options; box dimension permutations are deduplicated) ordered for boxes by **height, depth, width, orientation ordinal**. Enum order chooses a canonical representative when permitted orientations are geometrically identical. Select the first feasible tuple; this is the documented scoring strategy.
7. Reject candidates that violate bounds, overlap, support, fragility or payload. If none is feasible, retain the object as unplaced with an explanation. Continue to later objects; a heavy or oversized item does not stop the remaining inventory.
8. Independently validate the whole result, including complete object accounting, unchanged definitions and locks. Only then return placements, unplaced inventory, measured time and calculated metrics.

This is an extreme-point construction heuristic, not exhaustive search or a proof of global optimality. The finite anchor set can miss feasible arrangements. A `NO_VALID_CANDIDATE` reason means this heuristic did not find a placement, not that packing is mathematically impossible.

## Geometry and stacking policy

All spatial values are integer millimeters. X = width, Y = vertical height, Z = depth. Positions are minimum corners; the floor is Y = 0. Weights are integer grams. Space volume uses `long` (up to 10^18 mm^3); actual source volumes use double mm^3, including analytic pi for cylinders. The UI converts volume to display units and rounds only for presentation.

- AABBs must stay within the configured envelope. Positive Y overlap and positive actual-footprint intersection above 0.000001 mm^2 is a collision; face/edge contact is valid. Cylinders use a conservative circumscribed 64-gon.
- At Y > 0, an object's entire X/Z footprint must lie on the top face of **one** supporting object at exactly the same height. The supporting object must itself pass these rules. Positive heights make the support relationship acyclic.
- Non-stackable and fragile objects cannot support other cargo. A non-stackable BOX may itself rest on a valid support; custom geometry is always floor-only. Fragile objects are conservatively restricted to the floor.
- Bridging across adjacent supports is not allowed, even if their combined area would cover the footprint.
- No strength ratings, cumulative supported load, deformation, center of gravity, axle loads, friction, tilt or engineering-grade stability are modeled.
- Truck and Container use their internal rectangular cargo dimensions and total payload. Pallet width/depth define the footprint; height defines cargo stacking height above Y=0; its capacity is total supported cargo weight. All three registry entries use the same enforced geometric policy.

Generated results and every project save use the authoritative server validator. Client checks mirror the policy for immediate feedback. Previously saved records are loaded without mutation; an old unsupported floating layout must be corrected before saving under the stronger Milestone 2 rules.

## Locks and unplaced inventory

`Box.locked` and `Box.unplaced` are optional, backward-compatible snapshot fields defaulting to false. No database migration or record rewrite is necessary. Existing IDs and project versions remain intact.

Locked input records are returned unchanged. Invalid locked configurations return 422 with an explanation. The save service prevents an existing locked placement from moving while still locked and requires an explicit unlock/save before removing it. UI position/orientation controls are disabled for locked objects.

Unplaced objects retain their UUID, definition, weight, flags and allowed orientations in the project inventory. Their unused position is canonicalized to the origin. They are visibly marked **Not placed**, excluded from viewport geometry, collision checks, loaded weight and used volume. A project can save a partial valid arrangement without losing objects. Users can optimize again, remove an inventory entry explicitly, or place an unplaced object manually at the origin and edit its pose. An unplaced object cannot be locked.

## Preview lifecycle

`POST /api/optimizations/preview` accepts the complete current editor configuration; no saved project ID is needed. Unlocked starting positions may overlap or be outside the envelope because they are being recalculated. Definitions and locked poses must be valid. The endpoint does not access the database.

The React hook retains the original project reference and builds a separate proposed snapshot, merged by stable IDs in original inventory order. A stale response cannot replace a changed draft. Mutation controls are disabled during calculation/preview; camera and selection remain available. Cancel simply removes the preview, preserving every previous unsaved edit. Accept & save sends the entire proposed inventory through the existing versioned project PUT. A 409 or validation error leaves the preview available; no successful save is invented.

Before metrics are shown only when the previous arrangement passes the same implemented checks. Invalid initial layouts are explicitly marked invalid. Result metrics come from the backend. A utilization percentage is placed volume divided by total configured volume; changing positions without changing which objects fit does not itself increase utilization. Optimization histories/runs are not yet persisted; saved geometry is persistent, preview timing/statistics are transient.

## Search limits

Defaults: 500 expanded instances, 4,096 candidate points, 2,000,000 candidate/orientation evaluations. Candidate truncation retains the lexicographically earliest points; evaluation exhaustion leaves remaining eligible objects unplaced with `SEARCH_BUDGET`. `searchLimited` explicitly reports either limit. Limits use operation counts, not time-dependent stopping, so placement results remain reproducible. Execution time is naturally variable.

Tune the server with command-line properties, for example:

```powershell
java -jar backend\target\spacium-0.1.0-SNAPSHOT.jar --spacium.optimization.max-candidate-points=4096 --spacium.optimization.max-evaluations=2000000
```

Budgets are bounded and validated at startup. The heuristic does not backtrack, rearrange locked supports, or search every combination of box-face coordinates.

### Multiple proposals (P1.1)

`POST /api/optimizations/previews` uses the same reference construction as `/preview` and returns it first. Up to four additional strategies reuse the packer with deterministic changes to the ordering of objects, candidate positions and allowed orientations. The search stops as soon as it finds the requested number of distinct layouts. Every completed layout goes through the independent solution validator. A furniture instance with manual yaw keeps its yaw and orientation permutation.

The signature includes the physical poses and unplaced inventory. Equal metrics can describe different layouts. The engine can disregard permutations of inventory items only when they have matching definitions and metadata and lack individual tracking references. Whole-scene symmetries must preserve fixed footprints and locks. For furniture, the model heading is part of the pose and mirror transformations are excluded.

The reference has its historical candidate and evaluation limits. All alternative attempts share a separate evaluation budget equal to the configured reference limit and a fixed budget of 1,000,000 contact operations. The candidate cap applies to each pool in each strategy. Contact work includes wall and envelope placements, detailed vertex pairs and polygon preparations. An interrupted attempt consumes its measured budget and contributes no result. The per-layout timing covers each returned packing and validation run. Total route latency also includes transport-layer work, signature evaluation and any duplicate or abandoned attempts. See [response and budget fields](api.md#multiple-optimization-previews-p11).

Run `mvn -B -ntp -Dtest=OptimizationPreviewBenchmark test` with the configured test PostgreSQL instance and bundled GLBs to measure both routes through MockMvc. The benchmark warms each endpoint, alternates three timed requests per workload and exports wall times, per-result engine timings, proposal counts, evaluation counts and budget flags. The fixtures include a concave custom room and a 500-object row. Measurements exclude socket and client-network latency.

## Testing and examples

`PackingTest` covers exact fits, collisions, payload, all orientation permutations and symmetry, deterministic ties, locked geometry, floating/partial/bridged support, fragility, quantity expansion, ID conservation, invalid dimensions, budgets, large-volume arithmetic, empty inventories and 20 seeded mixed datasets. Parameterized datasets of 5, 20, 50 and 100 objects print measured timings; see `verification.md` for recorded numbers and environment.

`OptimizationApiTest` covers all three scenarios, invalid/empty input, batches, invalid locks, previews without database writes, version conflicts, partial inventory persistence and invalid-save rejection. The suite runs against the dedicated real PostgreSQL test database using restricted runtime credentials. Browser tests drive real UI/API calls, preview, cancel, accept, refresh and reopen, with a separate post-restart mode.

Sample JSON requests/responses are in `samples/optimization/`. With the application running, from the repository root:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8080/api/optimizations/preview -ContentType application/json -InFile samples/optimization/pallet-input.json
```

The sample responses are captures from actual executions. Placements/metrics are reproducible; timings are measurements, not constants promised for future runs.

## Mixed-shape candidate generation and scoring (4B.2)

The original extreme-point engine remains in place. All supported geometry is attempted, including previously unplaced instances. Locked geometry registers as actual occupied footprints. No custom inventory is omitted or converted to occupied bounding boxes. Invalid/unsupported definitions reject the complete request before search.

For mixed inputs, ShapeCandidates creates a fresh per-object candidate pool seeded from the original extreme points. It adds:

- Container origin and opposite-envelope boundary placements, useful for large pieces and free far-wall space.
- Pairwise envelope side alignments, useful for coarse separation and retaining the original rectangular heuristic's coverage.
- Translations aligning an occupied polygon vertex to a moving footprint vertex, useful for edges and concave recesses, including the critical L inner corner.
- Eight regularly spaced vertices from each 64-gon cylinder proxy for curved contact generation (all 64 sides remain in collision tests). Floor/ceil rounding in each axis keeps candidate positions integer millimeters and explores both sides of fractional contacts.

Detailed contacts have a separate half-budget so they cannot crowd all useful coarse contacts out of the pool. Candidate coordinates are deduplicated, constrained to the envelope, sorted Y/Z/X, and capped at the configured maxPoints (default 4096). Fine vertex pairing is bounded to 65,536 pairs per moving object. These deterministic operation limits can miss valid layouts and set searchLimited. Original permanent extreme points are pruned inside solid BOX volumes; custom AABB interiors are not pruned as occupied, preserving recess access. Shape-specific contact pools do not accumulate permanently between moving objects.

The construction objective is to place the complete inventory where feasible. This greedy algorithm sorts decreasing actual source volume, then UUID, and chooses the first valid candidate in Y/Z/X order with deterministic allowed-orientation tie-breaks. Boxes retain height/depth/width/enum orientation ordering and symmetry deduplication; custom XYZ and ZYX are both evaluated even with equal envelopes. Lower/shallower placements encourage compactness. This is not a solver maximizing object count or utilization globally, and no simultaneous multiobjective optimum is claimed. There is no backtracking or learned prediction.

Search uses a request-local evaluation budget (default 2,000,000), payload running total, actual-footprint narrow phase, supported orientations and the original support rules. Custom shapes are upright, floor-only and never support cargo. All result objects then pass the independent SolutionValidator, including definition, identity, complete inventory and lock conservation. No algorithm change touches tenancy/authentication/persistence controls.

Result counters:

- generatedCandidates: sum of unique retained candidate-pool sizes per object searched, after candidate generation/pruning and before evaluation. The same coordinate for different objects counts separately. This measures search-space size, not raw contact-loop attempts.
- evaluatedCandidates: tested position/orientation tuples, bounded by maxEvaluations.
- collisionChecks: candidate/occupied-object broad-phase pair checks (includes pairs rejected by AABB); independent final validation checks are not included.
- executionTimeMs: measured engine time including validation/candidate generation; transport and batch expansion are excluded.

WEIGHT_CAPACITY means the remaining payload given already chosen placements is insufficient; a different chosen subset might fit. OVERSIZED proves no allowed orientation fits the container dimensions. NO_VALID_CANDIDATE is a heuristic search failure, never a proof of impossibility. SEARCH_BUDGET denotes exhausted evaluation budget; candidate truncation is also disclosed through searchLimited. No speculative collision-specific impossibility explanation is invented.

Used/inventory volume is actual box volume, analytic cylinder volume, or shoelace polygon area times height. Unplaced objects contribute inventory totals but never loaded weight or placed volume. Remaining volume/payload are aggregate theoretical bounds, not estimates of how many further pieces fit. UI shows achieved placements, validity, timing/counters and real before/after values; unchanged utilization is shown honestly. No predictive AI, capacity estimator or fabricated improvement percentage is implemented.

## Milestone 4C editor/history integration

The Java optimizer and algorithm ID are unchanged. Direct/top/catalog previews are distinct from optimization previews. Optimization still receives the complete unsaved Project inventory; editing/history mutations are disabled during calculation and preview. Cancel retains the source draft/history. Accept uses the original versioned PUT and, only after success, loads a fresh editor/history baseline. Undo cannot silently reverse a persisted optimization or restore an older project version. Viewer computation/saving remains forbidden and is browser/API tested.


## Milestone 5: custom spaces

The same ExtremePointPacker handles CUSTOM projects. Room/zone vertices and fixed obstacle edges supplement existing shape candidates; actual room containment and exclusions gate every candidate. Static polygons are prepared per run, contact/evaluation budgets are bounded, and final SolutionValidator uses the same rules as saving. Gross available volume comes from actual polygon area times height. Additional spaceMetrics report union-deducted usable floor and an explicitly conservative full-height approximation. See [algorithm and metrics contract](spaces.md).

## Milestone 5.1

Furniture instances participate through their calibrated collision proxies; asset authorization and scene budgets are validated before packing. Model IDs and calibration snapshots survive preview/cancel/accept. Proxy volume is not detailed mesh material volume; no ergonomic or aesthetic optimality is claimed. See [Furniture](furniture.md).


## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
