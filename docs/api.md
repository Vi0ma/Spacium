# API reference — Milestones 1–3

Base: `http://127.0.0.1:8080/api`. JSON request/response. Errors use Spring Problem Detail with `status` and `detail`.

All domain endpoints now require an authenticated HttpOnly session and verified active organization membership. Unsafe methods also require the `X-CSRF-TOKEN` obtained from `GET /auth/csrf`. Cookies must be retained between calls. The browser adapter performs this handshake; unauthenticated sample PowerShell calls from earlier milestones now return 401/403 by design. `X-Organization-ID` may request a scope, but membership is independently checked; otherwise the server uses the selected organization in the session.

| Method | Path | Scope and behavior |
| --- | --- | --- |
| GET | /auth/csrf | Global; initialize session/CSRF token |
| POST | /auth/register | CSRF; email, displayName, password; atomically create private workspace and authenticate; 201 |
| POST | /auth/login | CSRF; email/password; rotate session identity and authenticate; 200 |
| GET | /auth/me | Authenticated global profile, available memberships and active organization |
| POST | /auth/logout | CSRF; invalidate server session; 204 |
| GET | /organizations | Global authenticated discovery of the user's active memberships |
| POST | /organizations | Global authenticated creation with name; creator becomes OWNER; 201 |
| POST | /organizations/{uuid}/select | Verify active membership before selecting; CSRF; 204 |
| PATCH | /organizations/current | OWNER/ADMIN rename; 204 |
| GET | /organizations/current/members | Active organization member directory |
| POST | /organizations/current/members | OWNER/ADMIN add registered email with role; 201 |
| PATCH | /organizations/current/members/{userId} | OWNER/ADMIN change role/active; owners managed only by OWNER; final owner protected; 204 |
| GET | /organizations/current/audit | OWNER/ADMIN; last 100 scoped application audit events |

Project/library writes and packing previews require EDITOR or above. Read endpoints support VIEWER. A foreign project UUID under another valid organization returns 404; requesting an organization without membership returns 403. Missing tenant context returns 403. Unknown tenant fields in request DTOs return 400. Audit, members, library and projects remain scoped even for native SQL through RLS. There are no enabled history/report/export APIs yet; no cross-tenant result lookup exists in the stateless packing endpoint.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | /projects | All saved projects, most recently updated first |
| POST | /projects | Create; 201 with Location |
| GET | /projects/{uuid} | Project with geometry; 404 if absent |
| PUT | /projects/{uuid} | Replace configuration and geometry; requires current version |
| DELETE | /projects/{uuid} | Delete; 204, or 404 |
| POST | /projects/{uuid}/duplicate | Independent copy; 201 with Location |
| GET | /scenarios | Registry including unavailable future scenarios |
| GET | /library | Reusable object definitions |
| POST | /library | Create reusable definition; 201 with Location |
| POST | /optimizations/preview | Compute a validated packing preview from the current draft; 200; no persistence |
| POST | /optimizations/previews | Compute one to three distinct, independently validated arrangements from the current draft; 200; no persistence |

Project write fields: `name`, `scenario`, `space`, `objects`, `version`. Read fields additionally include `id`, `createdAt`, `updatedAt`. The UI's current implementation holds one arrangement per project. Pass the last returned version on PUT; stale saves return 409. Structural validation returns 400; semantic geometry or scenario violations return 422. A failed save does not modify the stored aggregate.

## Optimization preview

Request: `{ "scenario": "TRUCK", "space": { "size": {"width":2450,"height":2700,"depth":13600}, "maxWeightGrams":24000000 }, "objects": [...] }`. Each object uses the existing Box contract plus optional `locked` and `unplaced` booleans (default false). Optional `batches` accepts `[{"object": <Box prototype>, "quantity": 5}]`; at most 500 instances after expansion. Accepted scenario IDs are `TRUCK`, `PALLET`, `CONTAINER` and `CUSTOM`. The last requires `space.definition` version 1. Omit project name, ID and version from the preview request. See [Space definitions](spaces.md).

Unlocked initial positions are discarded during packing, so overlapping unsaved additions can be optimized. Invalid definitions or locked arrangements return 422; malformed/structurally invalid request fields return 400. Empty inventory returns a valid zero-placement result. Partial success returns 200 with an explicit unplaced list, not a request error.

Response fields:

- `algorithm`: `EXTREME_POINT_MIXED_FOOTPRINT_V2`.
- `placements`: complete placed Box records with calculated positions and permitted orientations.
- `unplaced`: `{object, reason, explanation}` records; reasons are `WEIGHT_CAPACITY`, `OVERSIZED`, `NO_VALID_CANDIDATE`, `SEARCH_BUDGET`.
- `metrics`: `placedCount`, `unplacedCount`, `usedVolumeMm3`, `availableVolumeMm3` (gross configured volume), `remainingVolumeMm3`, `utilizationPercent`, `loadedWeightGrams`, `remainingWeightGrams`.
- `executionTimeMs`: measured wall-clock duration for expansion-independent packing/validation; `evaluatedCandidates`: candidate/orientation checks; `generatedCandidates`: sum of unique candidate pool sizes per processed object (after pruning, before evaluation); `collisionChecks`: candidate/occupied-object broad-phase pair checks; `searchLimited`: whether candidate/evaluation limits constrained the search.
- `validation`: `valid`, `errors`, `constraints`, `limitations`. A failed internal solution validation is a server error; invalid solutions are never returned as accepted results.
- `spaceMetrics`: `grossFloorAreaMm2`, `usableFloorAreaMm2`, `heightMm`, `grossVolumeMm3`, `usableVolumeApproxMm3`, `approximation`.

To accept, combine placed and unplaced Box records by ID and send all inventory objects in the existing project PUT using its current version. Unplaced records stay in inventory but are excluded from geometric occupancy and payload. Saves now enforce full support and conservative fragile/non-stackable rules in addition to the Milestone 1 checks. Locked placement changes while still locked are rejected. Metrics and validation flags sent by a client are not trusted or accepted as project write fields.

See [algorithm and policy](optimization.md) and [verification](verification.md).

### Multiple optimization previews (P1.1)

`POST /api/optimizations/previews` accepts the same flat JSON draft. `scenario`, `space` and `objects` are required. `batches` can be absent or null. `maxProposals` accepts the JSON integers 1, 2 and 3. Omission and `null` both select 3. Strings, booleans, arrays, objects, fractional and exponent forms return 400. The JSON body limit for this route is 16 MiB, including when the request has no content length. `objects` and `batches` each allow up to 500 entries, and the expanded inventory allows up to 500 instances in total.

A 200 response contains `requestedProposals`, `returnedProposals`, `proposals` and `search`. Each entry in `proposals` is `{ "id": string, "result": OptimizationResult }`, where `result` has exactly the fields documented for the singular route. The first entry is the historical reference. IDs are `proposal-1`, `proposal-2` and `proposal-3` in array order. They are stable for a reproducible preview and scoped to that response. A new draft starts a new selection. An empty or all-locked inventory returns the reference alone. Any valid partial layout still accounts for the entire inventory through the placed and unplaced lists.

| Field of `search` | Meaning |
| --- | --- |
| `maxCandidatePoints` | Maximum retained candidate points per pool, 4,096 by default |
| `maxReferenceEvaluations` | Reference evaluation limit, 2,000,000 by default |
| `maxAlternativeEvaluations` | Shared limit across alternative attempts, 2,000,000 by default |
| `maxAlternativeContactOperations` | Shared additional geometric-contact limit, 1,000,000 |
| `alternativeAttempts` | Strategies started, including duplicates and interrupted attempts, up to four |
| `alternativeEvaluations` | Position/orientation checks across those attempts |
| `alternativeContactOperations` | Count of geometric-contact work across those attempts, including attempts whose result is absent |
| `alternativeBudgetExhausted` | An attempted evaluation or contact exceeded the remaining shared budget and interrupted the current attempt |

The reference and alternatives keep their individual `result.searchLimited` flags. A short collection can also result from duplicate layouts, physical constraints or the finite strategy set. A request for 1 runs only the reference. Both routes use the same authenticated session, CSRF token, selected organization membership and EDITOR, ADMIN or OWNER role. Imported furniture is resolved in the active organization. The plural route accepts no project identifier and applies no writes. The singular route keeps its request and its bare `OptimizationResult` response.

| Status | Cause |
| --- | --- |
| 400 | Invalid JSON, wrong field type, unknown field, invalid proposal count, structural validation or invalid organization UUID |
| 401 | No authenticated session when the request passes the CSRF check |
| 403 | Missing or invalid CSRF token, missing organization membership or VIEWER role |
| 404 | Referenced furniture asset is missing or outside the active organization |
| 413 | JSON body exceeds 16 MiB on the plural route |
| 415 | Unsupported request media type |
| 422 | Unsupported scenario, missing or invalid custom floorplan, invalid inventory or locks, expanded inventory exceeds 500, or invalid furniture scene |
| 500 | Internal validation or server failure |

Captured API examples are available for [an empty inventory request](../samples/optimization/previews-empty-input.json) and [its full response](../samples/optimization/previews-empty-result.json), and for [three distinct layouts at equal utilization](../samples/optimization/previews-three-input.json) with [the full response](../samples/optimization/previews-three-result.json). Execution times in the examples come from the recorded calls.

#### Frontend integration contract

```ts
type OptimizationPreviewsRequest = Pick<ProjectWrite, 'scenario' | 'space' | 'objects'> & {
  batches?: { object: Box; quantity: number }[] | null;
  maxProposals?: 1 | 2 | 3 | null;
};

type OptimizationProposal = { id: string; result: OptimizationResult };

interface OptimizationPreviewSearch {
  maxCandidatePoints: number;
  maxReferenceEvaluations: number;
  maxAlternativeEvaluations: number;
  maxAlternativeContactOperations: number;
  alternativeAttempts: number;
  alternativeEvaluations: number;
  alternativeContactOperations: number;
  alternativeBudgetExhausted: boolean;
}

interface OptimizationPreviewsResponse {
  requestedProposals: number;
  returnedProposals: number;
  proposals: OptimizationProposal[];
  search: OptimizationPreviewSearch;
}
```

Keep the immutable source draft and its project version, the returned collection, the selected proposal ID and any request error in transient state. Bind that state to the source draft and active organization. Discard stale responses after either changes. Initialize selection with the first ID and resolve subsequent selections within the current collection. Use the existing preview merge by stable object ID to build the selected snapshot. Cancel restores the source draft, including unsaved changes. On a preview error, keep the source draft and display the applicable Problem Detail along with any session or CSRF recovery. On a save conflict (409), keep the selection and apply the existing version-conflict workflow.

Acceptance uses the existing versioned `PUT /api/projects/{uuid}` with the complete selected inventory and source version. For P1.2, each entry exposes its own metrics and snapshot for comparison. For P1.3, the captured source and selected snapshot provide the two views. Keep this state and the request adapter independent of the presentation components.

Use the exact sample payload to create another demo project from PowerShell at the repository root:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8080/api/projects -ContentType application/json -InFile samples/truck-project.json
```

Library fields: `name`, `sku` (reference label, not globally unique), `size`, `weightGrams`, `quantity` (default batch quantity), `category`, `allowedOrientations`, `stackable`, `fragile`. Library IDs are unique UUIDs. Each project instance also has a unique UUID, so repeated SKU labels are valid.

## Object instance metadata (4A.1)

Existing project create/update/read/duplicate and optimization preview endpoints accept/return two additional Box fields: instanceReference (optional string, max 80), description (optional string, max 2000). Missing/null values normalize to empty strings for legacy snapshots. Existing name remains the individual display name (max 120), sku the product type reference. Weights, dimensions, orientation, UUIDs and status retain their contracts. Library Item is unchanged. Save replaces the current versioned aggregate, so clients should round-trip its complete instance definitions. Optimization returns metadata unchanged for both placements and unplaced objects; it never derives identity from SKU.

Authorization, required tenant scope, CSRF and RLS remain unchanged. These are plain text fields; no HTML rendering, public label endpoint or cross-organization identity lookup exists.

## Custom shape templates and geometry (4B)

All routes require authentication, a verified active organization, and CSRF on mutations. OWNER/ADMIN/EDITOR can mutate; VIEWER can read/inspect. Responses are DTOs, never JPA entities.

| Method / endpoint | Behavior |
| --- | --- |
| GET /api/shapes | Current organization's templates |
| GET /api/shapes/{id} | Scoped lookup; foreign/missing UUID returns 404 |
| POST /api/shapes | Create from {template, version:0}; returns 201 |
| PUT /api/shapes/{id} | Update {template,version}; stale version returns 409 |
| POST /api/shapes/{id}/duplicate | Duplicate complete source definition into same organization; 201 |
| DELETE /api/shapes/{id}?version=N | Confirmed version-aware deletion; 204; existing instances retain snapshots |

Example create body:

```json
{
  "version": 0,
  "template": {
    "name": "L-shaped surround",
    "sku": "L-CARGO",
    "description": "Reusable footprint",
    "geometry": {
      "type": "EXTRUDED_POLYGON",
      "vertices": [{"x":0,"z":0},{"x":1000,"z":0},{"x":1000,"z":400},{"x":400,"z":400},{"x":400,"z":1000},{"x":0,"z":1000}],
      "height": 450,
      "closed": true
    },
    "appearance": {"color":"#b78042","finish":"MATTE"},
    "weightGrams": 1000,
    "allowedOrientations": ["XYZ","ZYX"],
    "stackable": false,
    "fragile": false
  }
}
```

A saved view contains id, template, version, createdAt and updatedAt. Other definitions: BOX uses width/height/depth; CYLINDER uses radius/height/segments; PRISM uses vertices/height/closed. Unknown type tags, unknown fields, fractional integer values and malformed JSON return 400. Invalid geometry/policy/arrangement returns 422 with an explanation; authorization failures return 401/403, foreign scoped resources 404, stale updates 409.

Existing project endpoints are retained. Each object may include geometry and appearance in addition to independent UUID/name/instanceReference/description/SKU/pose/weight/constraints. New custom instances must include size equal to the source-derived local AABB. For a cylinder radius 300,height700, size is {width:600,height:700,depth:600}; for the L above it is 1000×450×1000. Missing legacy geometry defaults to BOX from size; appearance defaults to the original box color/matte. Templates are copied into instances, not referenced across tenants. No new template ID is trusted from a project body.

POST /api/optimizations/preview accepts mixed BOX, CYLINDER, PRISM and EXTRUDED_POLYGON snapshots, including unplaced inventory and locked custom obstacles. It uses the same actual-footprint collision policy as manual saves. Custom shapes remain upright/floor-only/non-stackable. usedVolumeMm3 and remainingVolumeMm3 are floating-point geometric volumes (analytic cylinders and polygon areas), not rounded AABB volumes. See geometry.md and optimization.md for approximation, tolerance and bounded search details.

## Milestone 4C editor state

There are no new endpoints or schema fields. Direct dragging, library drops, SVG editing and history produce the same validated Project write fields and stable instance snapshots. Pose previews, snap preferences, selection/visibility, X-Ray, measurements, object clipboard and undo stacks are client-session state, never accepted as authority or persisted project fields. A save/accepted optimization remains a CSRF-protected, role/tenant-scoped versioned PUT. Backend geometry/RLS policies are unchanged.


## Milestone 5: compatible space definition

No new endpoints. /api/scenarios now enables CUSTOM. Existing project create/update/duplicate and optimization preview DTOs accept optional space.definition version 1. CUSTOM requires it. Existing records without it remain rectangular. Definition includes name/description, footprint, visual wallThickness, obstacles and zones; height and validated derived envelope remain in space.size. NO_PLACEMENT spans full usable height. Preview responses add spaceMetrics with grossFloorAreaMm2, usableFloorAreaMm2, heightMm, grossVolumeMm3, usableVolumeApproxMm3 and approximation text. Existing metrics/identity/version semantics are retained. Geometry failures are rejected; authentication, CSRF, organization scope and Viewer restrictions are unchanged. See [typed geometry contract](spaces.md).

## Milestone 5.1

Furniture catalog, multipart GLB import, versioned calibration/archive and authorized binary routes are documented in [Furniture API](furniture.md#api).


## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
