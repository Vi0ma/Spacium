# Direct glTF folder and ZIP import

Furniture Library → Import 3D Model supports existing GLB files, complete glTF 2.0 folders and ZIP packages. No Blender, external converter, source edit, rebuild or backend restart is needed.

1. Download a model and all its dependencies. Keep the BIN and texture directories together.
2. Click **Select Folder** and choose the downloaded directory, or select/drop its ZIP. Folder selection preserves nested paths. Flat packages can also be selected as multiple files.
3. A single `.gltf`/`.glb` is detected automatically. If several are present, choose **Main model** explicitly; the importer never guesses between different models.
4. Wait for local dependency validation/packaging and the actual textured 3D preview. Inspect dimensions, name, category, configured weight and collision proxy.
5. Confirm usage rights, save into the organization's catalog and select **Add to Room** or drag the card. Save the project explicitly.

## Packaging and preservation

`frontend/src/furniture/packageImport.ts` resolves local relative URIs against the selected main file, checks dependencies and embeds their bytes into a new GLB. Multiple buffers are aligned to four bytes; buffer-view offsets are rebased and external PNG/JPEG images become embedded buffer views. Accessors, meshes, UVs, normals, PBR materials, samplers, texture references and node transforms are retained. No triangulation, mesh simplification, image re-encoding, coordinate rotation or texture downsampling is performed. Existing rendering normalization/calibration still applies after loading.

The generated GLB passes the existing client preflight before GLTFLoader sees it. The same multipart GLB endpoint then performs authoritative Java inspection and stores the binary using existing tenant-scoped generated paths, quotas, CSRF, edit roles and RLS. No folder, archive or user-supplied path is extracted onto the server. No schema change or new runtime dependency was introduced. Existing GLB projects and asset references are unchanged.

## Safety and limits

- No remote fetching: HTTP(S), protocol-relative, data, drive-letter and absolute URIs are rejected. Relative references may traverse parents only while staying inside the selected package. Missing dependencies identify the exact unresolved path.
- Package paths reject traversal, separators unsafe on Windows, duplicate/case-ambiguous names and invalid control characters. ZIP local and central paths/sizes must agree.
- ZIP32 stored or DEFLATE entries only. Encrypted, symlink, multi-disk, ZIP64 and unsupported compression are rejected. Every member is CRC32-verified, including unused files. Expanded streams are bounded and cancellable. Archive data is never extracted to disk.
- At most 256 entries and 64 MiB total source/expanded bytes; ZIP input also at most 64 MiB. Excessive declared compression ratios are rejected. glTF JSON is limited to 2 MB. The final GLB must fit the existing configured file limit (default 25 MiB).
- Existing geometry/texture budgets remain: static, uncompressed, single-scene furniture; PNG/JPEG, at most 4096px per image and **16,777,216 pixels across all images**. A 4K package with several 4K maps can exceed that budget even when its compressed file is small. Choose a provider's smaller-texture download in that case; the application does not silently degrade textures. Animation, skins, morphs, sparse accessors, Draco/Meshopt and unsupported material extensions remain explicitly unsupported.
- Folder input uses the browser directory picker (`webkitdirectory`). ZIP DEFLATE uses native streaming `DecompressionStream('deflate-raw')`; unsupported browsers show a Select Folder fallback. Verified in installed Chrome on Windows.
- Cancel/close aborts packaging and upload work. No asset is persisted until the user explicitly saves. Local preview failures cannot bypass backend validation.

## Verification

Actual source: [Poly Haven Arm Chair 01](https://polyhaven.com/a/ArmChair_01), CC0, original `.gltf`, 154,012-byte BIN and three 1K texture maps. Provider MD5 checksums were verified for every file before testing. This is the real multi-file download, not a procedural fixture or GLB renamed to glTF.

Authenticated browser acceptance clicks **Select Folder**, selects that directory, renders the real chair and saves its generated GLB. It compares the stored meshes/accessors/materials/samplers/nodes/scenes to the source JSON and compares source BIN and every texture **byte for byte**. Bounds remain 849 × 1066 × 766mm, with 5,626 triangles and three textures. A deflated ZIP with nested directories produces the identical SHA-256 GLB. Both instances retain independent UUIDs/references in a saved room and participate in actual optimization preview/cancel/accept.

The journey additionally tests missing textures, external URLs, zip-slip, corrupt ZIP, explicit multiple-model choice and the existing real bed GLB preview. Unit tests cover buffer rebasing, PBR/transform preservation, URI encoding, missing/unsafe paths, limits, ZIP checksums/stored/DEFLATE and cancellation.

Run `python scripts/assets/prepare-gltf-import-fixture.py` to prepare the checksum-verified original source and ZIP fixtures (downloads original files only if absent; does not change the bundled catalog), then `node scripts/validate-gltf-import.mjs`. Run `node scripts/validate-gltf-import.mjs --reopen` after a backend restart. Evidence: [.local/gltf-import/results.json](../.local/gltf-import/results.json), [source provenance/checksums](../.local/gltf-import/provenance.json), [folder preview](../.local/gltf-import/folder-preview.png), [ZIP preview](../.local/gltf-import/zip-preview.png), [real chairs in Split View](../.local/gltf-import/two-real-chairs.png). Fixture credentials and private artifacts remain ignored.

Verified 2026-10-30: **105 frontend tests** (18 new packaging cases), **131 backend tests**, production TypeScript/Vite build, **six authenticated browser acceptance checks** and post-backend-restart reopen all pass. The existing large Three.js chunk warning remains. No backend/application schema or authorization code changed. Actual browser checks used installed Windows Chrome/SwiftShader. The initial browser assertion was corrected for the local French thousands separator; model loading itself succeeded.

Pre-change source is independently preserved in `.local/checkpoints/pre-gltf-import.git` and its integrity was verified. The protected primary `.git` was untouched. Fresh PostgreSQL and private-file backups were restored to separate verification destinations before changes; details and hashes are in [.local/gltf-import/pre-backup.json](../.local/gltf-import/pre-backup.json). Full-row comparisons confirm all original **279 projects, 68 library items, 84 shapes, 198 users, 244 organizations, 316 memberships and three private furniture assets** are unchanged. All six original private model/thumbnail files are byte-identical. New acceptance accounts/models/projects are additive. [Database comparison](../.local/gltf-import/original-data-verification.json), [original-file comparison](../.local/gltf-import/original-assets-verification.json), [restart evidence](../.local/gltf-import/restart-results.json).

Final source checkpoint: `.local/checkpoints/gltf-import-verified.git`; commit/integrity record `.local/gltf-import/checkpoint.json`. Restore source by cloning this checkpoint into a **new directory**, never resetting the protected repository. Restore database and private asset backups together only into explicit separate verification destinations. SPACIUM remains running at http://127.0.0.1:5173 using the existing startup instructions in README.
