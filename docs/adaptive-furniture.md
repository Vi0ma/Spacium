# Smart furniture import and adaptive rendering

Furniture dimensions are independent of rendering complexity. Import does not test whether the calibrated furniture fits a room. Placement, optimization and saving placed inventory still use the authoritative geometry validator, source identity, collision proxy, weight and existing upright/floor-only policies.

## Physical precision

The arbitrary 1,000,000mm furniture dimension ceiling is removed from visual calibration, collision proxies and furniture definition validation. Values remain **positive whole millimeters representable by signed 32-bit coordinates** (1 through 2,147,483,647mm); non-finite, fractional and overflow values are rejected. This is the existing storage/coordinate representation, not a room-size or furniture-category rule. Circular proxy diameters must remain representable. Large polygon area accumulation avoids integer overflow. Legacy room-size limits remain separate. Extremely large GPU scenes still have floating-point/depth precision limits; camera clipping scales with preview size. Sub-millimeter planning is not introduced.

Browser and backend tests import a genuine bed with transformed source dimensions above one million millimeters and verify that a large calibrated object is accepted in the catalog and retained unplaced when a smaller room cannot contain it. Existing BOX and custom-shape geometry policies remain authoritative.

## Non-destructive processing

New GLB imports preserve the exact original bytes as `original.glb`, with SHA-256, source statistics and authenticated download. Folder/ZIP imports retain the **losslessly packaged GLB source**, before optimization; the original ZIP container and individual folder filenames are not separately archived. Source mesh/texture bytes survive packaging. Optimized files are separate `quality.glb`, `balanced.glb` and `performance.glb` derivatives. Existing assets retain their original `model.glb` and remain compatible.

The import worker analyzes scene-instance triangles, attributes, image resolution, transformed bounds and a decoded geometry/texture memory estimate. It uses glTF Transform 4.3.0 and meshoptimizer 0.25.0, with no paid service or external converter. Heavy ZIP inflation/CRC, deep binary preflight, image resizing and simplification run in cancellable module workers. Processing is bounded to 90 seconds. GLTFLoader receives only preflighted rendering data; original-only high-complexity files are not rendered.

Light sources (at most 20,000 triangles and 3,145,728 texture pixels, within rendering file bounds) need no destructive processing and retain original rendering bytes. Other supported sources produce separately validated variants:

| Variant | Triangle target | Maximum texture edge | Simplifier error ceiling |
|---|---:|---:|---:|
| Quality | 250,000 | 2048px | 0.0001 of mesh radius |
| Balanced | 150,000 | 1024px | 0.0005 |
| Performance | 50,000 | 512px | 0.002 |

Targets are **not guarantees**. Exact-attribute welding and border locking protect seams. A variant changing source bounds by more than 1% is discarded in favor of exact source mesh data with resized textures. If that still exceeds rendering safety limits, no unsafe variant is accepted. The UI reports actual output triangles/pixels/bytes. JPEG resizing uses quality 0.94, PNG retains alpha; textures below target size are not re-encoded. These derivatives are explicitly lossy when resized/simplified; originals are never overwritten. Source bounds remain the normalization frame, so LOD does not rescale or reposition the object.

Both client and Java validate generated GLBs. The backend independently inspects all original and derivative data, checks image content and bounds, computes checksums, accounts for every stored byte and atomically persists metadata. Failed transaction files are cleaned up. If tools fail, a valid bounded original can be explicitly retained without a rendering variant. Its catalog entry explains the state and cannot be placed until a safe rendering representation exists. Unsafe/corrupt originals are rejected, not stored as trusted models.

## Adaptive scene rendering

The toolbar offers **Performance / Balanced / Quality**, with Balanced as default. Preferences and admission reset on organization changes. Quality is presentation-only: it never changes transforms, proxies, physical dimensions, project versions or history.

- Distance/size selects detail periodically, without project-state updates per frame. Existing geometry remains visible while the replacement LOD loads.
- Repeated instances share source geometry/textures and clone material state only where independent selection requires it.
- At most two assets decode/load concurrently. Deep cached-model validation runs in a worker. Inactive cache entries are evicted by count and a 256MiB estimated-resource target; active resources cannot be arbitrarily disposed. This is not a total browser-memory limit.
- Performance uses DPR 1 and no shadows; Balanced caps DPR at 1.5 and furniture shadow work primarily to selection; Quality allows DPR up to 2 and more shadows. Catalog cards remain lazy thumbnail images, not hundreds of GLB canvases.
- Resource metadata is resolved before admitting furniture render instances. If requested detail exceeds scene budgets, the renderer selects a lighter mode. If even Performance exceeds them, excess instances are **paused from rendering with a visible message**, not deleted or replaced with fake meshes. Selecting an object prioritizes it. Collision, inventory, optimization and saved geometry still include every object.
- Existing bundled/legacy assets have no automatically fabricated LOD. Their real source meshes are reused, with DPR/shadow controls and admission safeguards. Reimporting a source generates variants where useful.

## Configurable quotas and fixed safety bounds

These remain resource limits, not physical furniture restrictions:

| Resource | Default / bound |
|---|---|
| Original uploaded GLB | `ASSET_MAX_FILE_BYTES=26214400` and servlet `ASSET_MAX_FILE_SIZE=25MB` |
| Multipart request (original + up to three variants + thumbnail) | `ASSET_MAX_REQUEST_SIZE=105MB` |
| Organization storage, including retained originals/variants/archives | `ASSET_ORG_QUOTA_BYTES=536870912` |
| Source processing | 2048 declared / 4096 scene primitives, 2M declared/rendered triangles, 2M declared positions, 4M scene vertices, 24M scalar accessor values, 64M image pixels, 8192px edge |
| Rendering GLB | At most 25MiB, 512 declared/scene primitives, 250k rendered triangles, 500k declared positions, 1M scene vertices, 8M scalar values, 16M image pixels, 4096px edge |
| ZIP/folder package | 256 files, 64MiB expanded source; bounded ratio and CRC checks |
| Simultaneous backend imports / retained assets per organization | 2 / 200 |
| Scene defaults | 100 furniture instances, 24 distinct models, 2M triangles, 2000 estimated draw calls, 64M unique texture pixels, 256MiB estimated geometry/texture memory, 128MiB unique GLB bytes |

Scene policy properties are `spacium.assets.scene.max-instances`, `max-unique-models`, `max-triangles`, `max-draw-calls`, `max-texture-pixels`, `max-memory-bytes`. For example pass `-Dspacium.assets.scene.max-triangles=1500000` before `-jar`. Limits are returned by `/api/furniture/limits`. Quality workload estimates include an additional shadow pass. Many tiny primitives are bounded independently of triangle counts. Source file and servlet request settings must be configured coherently. Higher storage/upload quotas do not disable rendering safety bounds. Estimates include geometry attributes, indices and RGBA texture mip storage; they exclude much of browser/driver/worker/render-target overhead and are not exact physical memory measurements.

## Persistence and authorization

No database migration is required: optional processing metadata extends the existing tenant-isolated JSONB asset aggregate. Source and variant paths use generated tenant/asset UUIDs and fixed filenames. File delivery always checks current organization membership; private originals/variants use `private, no-store` and `nosniff`. Original download is authorized read access, including Viewer; importing/calibration/archive remain edit operations. Viewer mutations are rejected in the tenant filter **before multipart parsing**. CSRF, RLS, optimistic locking, archived-reference retention and private Vite filesystem denials remain active.

- `GET /api/furniture/{id}/original`: authenticated original download.
- `GET /api/furniture/{id}/variants/{quality|balanced|performance}`: authorized derivative or compatible original fallback.
- Existing `/model` supplies validated Balanced data, or an explicitly verified lightweight original.
- Multipart import optionally accepts `quality`, `balanced`, `performance`; server-generated statistics and bounds are authoritative, not client claims.

Back up PostgreSQL and the private asset directory together. Do not delete originals or referenced variants when archiving catalog entries. Rollback source into a separate checkout with its matching pre-change database backup; do not run older metadata readers against newly written live aggregates.

## Verification and remaining limits

See [measured verification report](verification-adaptive-furniture.md) and ignored `.local/adaptive-assets/` evidence. The actual plant demonstrated a 75% texture-pixel reduction in Performance mode (6,291,456 to 1,572,864); conservative mesh-envelope checks retained all 176,226 triangles. No mesh reduction is claimed for that plant. A separate dense synthetic sphere processor fixture verifies actual reduction from 65,024 triangles to at most 50,000 with unchanged original bytes and validated bounds; that fixture is not furniture and is never bundled in the catalog. Detailed source geometry therefore still has a draw cost, and a 100-instance scene can retain noticeable drag latency. GPU/shader setup can briefly stall even with worker processing; no universal zero-stall or unlimited-capacity guarantee is made.

Static self-contained uncompressed GLB/packaged glTF, supported PBR extensions and PNG/JPEG remain required. Draco/Meshopt-encoded input, animation/skins/morphs, external resources and other previously unsupported formats remain rejected explicitly. Meshoptimizer is used for conservative simplification, not as a claim that compressed inputs are supported.
