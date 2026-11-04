# Real furniture and GLB assets - Milestone 5.1

SPACIUM renders genuine local textured GLB meshes. A separate calibrated footprint is authoritative for placement. Detailed mesh triangles are never used as a claim of physical mesh simulation or ergonomic design.

## Bundled CC0 catalog

Ten Poly Haven assets cover beds, sofas, chairs, desks, tables, storage, shelves, nightstands, plants and decor. See `backend/assets/bundled/manifest.json` for original asset URLs, provider file MD5s, final GLB SHA-256, sizes, measured dimensions and generated thumbnails. `backend/assets/bundled/LICENSE.md` records provenance. Poly Haven publishes its assets under CC0: https://polyhaven.com/license . These thumbnails are our own renders, not provider preview images.

`scripts/assets/acquire-furniture.py` uses official API metadata with the identifying User-Agent `SPACIUM-Furniture-Acquisition/5.1 (local development; CC0 catalog)`. Source identification is visible in the catalog. https://polyhaven.com/our-api . The script verifies source checksums and losslessly embeds glTF JSON, BIN and images into GLB. It does not simplify or replace meshes. All runtime assets are local; no live provider service is required. Connected discovery is deferred.

## Import another model

1. Sign in as OWNER, ADMIN or EDITOR and open Furniture Library, or the Studio Furniture tab.
2. Click **Import 3D Model** and choose/drop a self-contained static `.glb`, select a complete glTF folder, or choose a ZIP package. See [Direct glTF imports](gltf-import.md).
3. Wait for the actual model preview; inspect measured bounds. Set its name, category and planning dimensions. Source glTF units are meters; Studio coordinates are millimeters. Bounds are measured, not independently verified real-world dimensions.
4. Choose rectangular, circular or custom polygon collision proxy. Keep the visible envelope inside the proxy envelope; inspect its footprint carefully. Configure an appropriate weight, acknowledge model usage rights and save.
5. Choose **Add to Room**, or drag the saved card into the viewport. Each addition gets a new UUID and independent metadata. Save the project explicitly.

Calibrated visual dimensions and collision dimensions are separate snapshots. Proportional scaling is the default; explicitly disabling it permits deliberate nonuniform calibration. Models are centered horizontally and placed with their lowest transformed point on the floor. Upright 0/90 degree Y rotations are supported. Furniture is floor-only, non-stackable and cannot support boxes. Labels, direct drag, XYZ translation, Top/Split View, history, duplicate/delete and optimization use the same instance IDs.

The Inspector exposes the approximation and an optional proxy overlay. A rectangular proxy may overestimate free space around legs or foliage. Polygon/circular proxies still approximate a constant-height occupied solid. Volume and weight metrics are labeled as collision-proxy volume and configured planning weight; bundled default weight is 1000g, not a provider measurement. Packing is a geometric heuristic, not interior design intelligence.

## Storage and security

Flyway V9 adds `furniture_assets` with organization-scoped metadata, optimistic versions and ENABLE/FORCE RLS. Private uploads use generated `<organization UUID>/<asset UUID>/model.glb` paths below `spacium.assets.upload-root` (default `.local/assets/furniture`). Binary data is not embedded in project JSON. `spacium.assets.bundle-root` can override the bundled root. Run the JAR from the repository root by default.

All delivery uses authenticated `/api/furniture/{id}/model` and `/thumbnail` endpoints. Membership/tenant checks precede file access; private responses use `private, no-store`. User filenames never determine storage paths. No arbitrary URL import exists. Vite explicitly denies `.local`, environment, Git and backend asset paths to prevent development `/@fs` access. Server authorization and PostgreSQL RLS remain authoritative. Viewer cannot import, edit, archive or save projects. Scope changes clear catalog/model caches and editor history.

Uploaded binaries are immutable. Template calibration edits affect future instances; saved instances keep their geometry/calibration snapshots. Existing UUIDs cannot switch source model IDs. Catalog deletion archives metadata and retains binaries for saved projects. There is intentionally no destructive binary-delete UI. Back up both PostgreSQL and the private asset directory together; restoring only one is insufficient. Bundled models are included in source checkpoints.

## Supported format and budgets

Static GLB 2, one scene, embedded PNG/JPEG textures and uncompressed TRIANGLES are supported. Original transforms, UVs, normals, materials and texture maps are retained. External/data URIs, Draco/Meshopt, skins, animation, morphs, sparse accessors and unsupported material extensions are rejected explicitly. Export an uncompressed static GLB rather than renaming formats. Direct glTF folders and ZIP packages are now packaged locally into the same GLB workflow; see [Direct glTF imports](gltf-import.md). OBJ and Blender uploads remain unsupported.

Default per-file limit: 25 MiB (`spacium.assets.max-file-bytes`); organization quota 512 MiB (`spacium.assets.organization-quota-bytes`), including thumbnails and retained archives. Multipart request limit is 27MB. At most two imports process concurrently and 200 uploaded records are retained per organization. GLB inspection bounds JSON/accessors, node traversal, finite transformed vertices, image decode sizes and actual indices. Per asset: 250k triangles, 500k declared positions, 16,777,216 texture pixels, maximum image dimension 4096px. Preview thumbnails are bounded PNGs.

Saved/optimized inventory budgets: 100 furniture instances, 24 distinct models, 2 million rendered triangles, 64 million unique texture pixels and 128 MiB unique GLB data. Repeated instances share source geometry/textures and clone scene graphs/materials. Loading is lazy and scope-aware; inactive cached assets are disposed with an LRU policy. Missing/corrupt assets show explicit errors; no fake furniture cubes replace failures.

## API

- `GET /api/furniture`, `GET /api/furniture/limits`, `GET /api/furniture/{id}`
- `POST /api/furniture`: multipart `file`, JSON `template`, optional PNG `thumbnail`; CSRF and edit role required.
- `PUT /api/furniture/{id}`: `{template, version}`; optimistic locking.
- `DELETE /api/furniture/{id}?version=...`: archive, never delete referenced binary.
- `GET /api/furniture/{id}/model`, `GET /api/furniture/{id}/thumbnail`: authorized binary delivery.

Project instances add optional `furniture: {assetId, dimensions}` alongside existing source geometry, appearance and identity fields. Old records omit this field and preserve their previous behavior. Preview, acceptance and save all resolve asset authorization and use the existing geometry validator/optimizer with the explicit proxy.

## Smart furniture assets

See [source preservation, worker processing, large-dimension precision, adaptive detail, scene budgets and authenticated asset delivery](adaptive-furniture.md). The existing authoritative geometry/packing workflow remains unchanged; modes are presentation-only.
