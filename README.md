# SPACIUM

Organization-based 3D space planning and deterministic heuristic optimization. React/TypeScript, Java 21/Spring Boot, PostgreSQL, Spring Security and shared-schema Row-Level Security. Truck, Pallet and Container support manual editing, validated packing previews, explicit acceptance and persistent geometry.

## Windows setup

Prerequisites: Java 21, Node 22.12+, Docker Desktop with Linux containers. Maven is available through the validated Java 21 build container; native Maven 3.9+ is optional. Start in `C:\Users\ZainabCore\Desktop\spacium`.

Keep an existing `.env`. For a new installation:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set three **different** long random passwords: `POSTGRES_PASSWORD` (operator/bootstrap), `MIGRATION_DB_PASSWORD`, `RUNTIME_DB_PASSWORD`. Do not commit this file. The existing local installation is already provisioned and migrated.

```powershell
docker compose up -d --wait
# Provision separate non-superuser roles; safe to repeat using the same .env credentials.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm db-provision
# Create once on a new installation; retain it if it already exists.
docker compose exec -T postgres createdb -U spacium spacium_test
docker compose -f docker-compose.yml -f compose.validation.yml run --rm db-provision-test
# Stop Spring before rebuilding its JAR.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven
```

The full build runs unit, API and PostgreSQL security/RLS tests without disabling security or skipping tests. Both `maven` and `maven-postgres` now target the dedicated PostgreSQL test database; H2 is not used as an RLS substitute. The application database is never reset by the test suite.

Launch Spring natively on Windows in this terminal:

```powershell
$settings = ConvertFrom-StringData (Get-Content .env -Raw)
$env:DB_URL = "jdbc:postgresql://localhost:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
$env:DB_USER = 'spacium_runtime'
$env:DB_PASSWORD = $settings.RUNTIME_DB_PASSWORD
$env:MIGRATION_DB_USER = 'spacium_migrator'
$env:MIGRATION_DB_PASSWORD = $settings.MIGRATION_DB_PASSWORD
java -jar backend\target\spacium-0.1.0-SNAPSHOT.jar
```

Second terminal, repository root:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Spring listens on **127.0.0.1:8080**; Vite proxies `/api` on the same browser origin. PostgreSQL is bound to localhost on 5432. Stop servers with Ctrl+C; `docker compose stop` retains the database. Reuse the built JAR on subsequent launches unless backend source changes.

## Accounts and organizations

Create an account in the browser. Passwords require at least 12 characters and at most 72 UTF-8 bytes. Registration creates your own private organization atomically; there is no shared default login or automatically accessible Demo tenant.

The organization switcher lists only active memberships. Roles are OWNER, ADMIN, EDITOR and VIEWER, independently assigned in each organization. Owners/admins manage registered members in **Organization** settings; only owners can assign/manage owners, and the last active owner cannot leave. Editors modify projects/library and optimize. Viewers read saved data. Switching closes the open editor after explicit confirmation and clears old organization caches/state. Logout invalidates the server session.

Sessions are stored in PostgreSQL and survive Spring restarts until expiry/logout. The cookie is HttpOnly, SameSite=Lax and expires after 30 minutes of inactivity. Local HTTP requires Secure=false; the production profile sets Secure=true and requires HTTPS. CSRF protects login, registration and all mutations. No passwords, session IDs or auth tokens are persisted in frontend storage.

Email invitations are not implemented. The actual member workflow adds a previously registered account by email; no email is sent. Password reset, MFA and public-service rate limiting remain deployment-hardening work.

## Preserved legacy workspace

All pre-SaaS projects and library items were migrated without changing their IDs/content into **SPACIUM Demo — legacy workspace**, UUID `40000000-0000-4000-8000-000000000001`. This is private organization data, not a global template library. Its first real owner is assigned explicitly by a database operator **after registering that email**:

```powershell
docker compose exec -T postgres psql -U spacium -d spacium -v owner_email=you@example.com -f /operator/grant-demo-owner.sql
```

The command refuses to replace another active owner. Refresh the browser, then select Demo. Subsequent membership management uses the secured application. Registration alone never claims legacy data. Backup and migration details are in [the migration record](docs/multitenancy-migration.md).

## Design and optimize

1. Create a project and select Truck, Pallet or Container. Configure usable internal dimensions and payload.
2. Create reusable object types in Object Library (new organizations start with an empty private library). Add them to the studio.
3. Select boxes, edit integer-millimeter positions or drag the translation control. Choose an allowed orientation. Grid, axes and camera reset are available.
4. Save a valid manual arrangement, or click **Optimize Space** even when new objects overlap at the origin.
5. Inspect calculated placements, validation, real metrics and unplaced reasons. **Cancel preview** preserves the entire previous draft. **Accept & save arrangement** explicitly saves through the normal versioned API.
6. Refresh/reopen the project. Unplaced objects remain identified in inventory; they do not occupy geometry or count toward the loaded weight.

X = width, Y = vertical height, Z = depth; floor Y=0. Internal positions/sizes are integer millimeters; weights are integer grams. Face contact is valid. Elevated boxes need full footprint support from one stackable, non-fragile object. Fragile objects stay on the floor. Locked placements remain fixed; unlock before moving, and unlock/save before removal.

## Validation commands

```powershell
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven
# Browser tooling, once; services must be running for browser tests.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm browser-install
node scripts/validate-saas.mjs
```

The SaaS suite creates isolated real accounts/organizations and exercises role changes, switching, private data, CSRF, logout and refresh. For legacy manual/optimization regression tests, the operator first provisions the clearly identified acceptance account through normal registration (local ignored credentials in `.local/e2e-account.json`) and grants it explicit **temporary Demo ADMIN** membership:

```powershell
docker compose -f docker-compose.yml -f compose.validation.yml run --rm demo-test-access
node scripts/validate-browser.mjs
node scripts/validate-optimization.mjs
# Stop and restart Spring, then:
node scripts/validate-saas.mjs --reopen
node scripts/validate-optimization.mjs --reopen
node scripts/validate-reopen.mjs
# Revoke the temporary QA membership when finished:
docker compose -f docker-compose.yml -f compose.validation.yml run --rm demo-test-revoke
```

Prepare the fixture with `node scripts/prepare-browser-account.mjs` before granting access. It uses real registration/login and never prints its generated password. Retain `.local/e2e-account.json`; for a new fixture use an unused `E2E_EMAIL` in `.env`. The acceptance account is not a default product account. The revoke command disables its temporary Demo ADMIN membership without affecting real owners. Browser tooling uses installed Chrome (set `$env:BROWSER_CHANNEL='msedge'` to try Edge). See [verification](docs/verification.md) for exact observed results and evidence.

## Security and production deployment

Runtime uses `spacium_runtime`: no superuser, BYPASSRLS, table ownership, schema CREATE, role administration or membership in migration roles. Flyway uses the separate `spacium_migrator`. RLS is enabled and forced on every organization-owned table, verifies membership/roles and denies missing or invalid scope. Service predicates/RBAC and request membership validation remain in addition to database policies. Transaction-local settings are applied on Hibernate's actual JDBC connection; they are never pooled session defaults.

For production, run migrations in a separate deployment step and launch with `--spring.profiles.active=production`; that profile disables application-startup Flyway and requires Secure cookies. Supply only runtime credentials to that process. A hardened HTTPS reverse proxy, secret management, dependency/security review, rate limits, operational monitoring and backup policy are prerequisites for public deployment. This repository is verified locally, not certified as a publicly deployable service.

See [security architecture and database diagram](docs/security.md), [API](docs/api.md), [geometry/optimization](docs/optimization.md), [architecture](docs/architecture.md), [roadmap](docs/roadmap.md) and [verification](docs/verification.md).

## Current product limits

Packing is a bounded deterministic heuristic, not a global optimum proof. No bridging, load-bearing strength, physical stability, center-of-gravity or axle-load engineering is modeled. One arrangement is saved per project. Optimization history, separate runs, reports/exports, imported GLB/glTF models and further scenarios remain unimplemented; their disabled navigation is not advertised as functional. Future owned tables must include tenant-aware keys and FORCE RLS before any API is enabled.

## Scene Explorer and detailed inspector (Milestone 4A)

Open a project's 3D Studio, then use **Objects → Scene Explorer**. Every inventory instance appears, including unplaced cargo. Search names/SKUs, filter placement/lock/fragility status, collapse the explorer, or enable the expandable **Stacking hierarchy**. Counts always describe the full inventory, regardless of filters or viewport visibility.

Single-click a list entry or mesh to select it. Double-click either to open the detailed inspector; the right panel scrolls to its details. **Back to quick properties** returns to position/orientation editing. Inspect geometry type, dimensions, volume, weight, SKU, allowed orientations, flags, support relationships and per-object errors. Authorized changes modify the current project draft and use the existing validated, versioned Save. Locked placements require unlocking before changing size/position/orientation; VIEWER access is read-only.

The eye button only hides an object visually for this editor session. It does not delete/unplace it, alter weight or bypass support/collision checks. Hidden objects remain in optimization and saved inventory. Visibility is not persisted as a project property. Focus actions frame a visible placed object; Reset camera returns to the whole configured space. Existing translation handles, orbit/zoom and optimization preview/cancel/accept remain available.

Milestone 4B below extends the original box inspector to cylinders, prisms and extruded polygons. Additional geometry types still require real domain/API/rendering/validation work before exposure. Stacking is exact full-footprint support by one non-fragile stackable object, not physics. Filtered hierarchy results are displayed flat so matching children are not hidden under filtered/collapsed parents. In an invalid ambiguous support configuration, the first matching inventory object is shown; saving still requires server validation.

Additional verification:

```powershell
node scripts/validate-scene.mjs
node scripts/validate-dragging.mjs
```

These create private authenticated test organizations and require the already running frontend/backend. Existing Windows startup commands above remain unchanged. See docs/verification.md and docs/architecture.md for implementation details and actual results.

## Individual object identity and labels (Milestone 4A.1)

Each project object has its own stable UUID and editable **Object name**, **Individual reference** and **Description / notes**. Product SKU remains separate. Two instances from the same library item can have different names, tracking references and notes. Editing an instance never edits its sibling or reusable library definition. References are optional strings (80 characters maximum, preserving leading zeros); notes are plain text (2,000 characters maximum); individual names retain the existing 120-character limit.

Select an object to edit these fields in quick properties, or double-click it to inspect the metadata alongside its detailed geometry. Viewers can read but cannot edit. New fields are stored in the existing tenant-scoped geometry JSONB snapshot. Older projects read with empty reference/notes; library records and database schema are unchanged.

Use the tag icon **Show Object Labels** at the top-right of the viewport. The highlighted/pressed state means ON. Labels show the instance name and optional reference, follow oriented top faces through dragging and packing previews, and never receive mouse input. Hidden and unplaced objects have no label. Labels compact at distance; nearby labels move into limited screen-space slots with leader lines. Remaining overlaps/offscreen labels are suppressed, selected objects take priority, and long text is ellipsized (full identity is available in the inspector). Labels are an optional editor display setting, reset when reopening/switching projects or organizations, not saved geometry.

Packing, explicit acceptance, project duplication and persistence retain each instance's descriptive metadata. Project duplication currently retains instance UUIDs within the newly created project aggregate. Batch expansion creates distinct deterministic UUIDs while copying descriptive defaults; references are descriptive, not a uniqueness constraint.

```powershell
node scripts/validate-identity.mjs
node scripts/validate-dragging.mjs --labels
# After stopping/restarting Spring and waiting for /api/auth/csrf to return JSON:
node scripts/validate-identity.mjs --reopen
```

The identity suite uses normal authentication/private organizations, exercises actual library quantity addition, optimization and PostgreSQL persistence, and measures 100 objects. Credentials/session fixtures remain ignored under .local. See verification.md for actual results and measured limitations. Existing Windows setup/startup commands above are unchanged.

## Custom Shape Studio (Milestone 4B)

**Shape Studio** in navigation creates real BOX, CYLINDER, PRISM and EXTRUDED_POLYGON templates. Choose a primitive, edit integer-mm parameters, name/SKU/description, gram weight, color/finish and handling settings. The active preview is a real Three.js mesh; saved cards show their actual top-down footprints. Search/filter, edit, duplicate and confirmed deletion use your organization's backend library and optimistic versions.

To draw an L-shaped footprint:

1. Choose **New Extruded polygon → New contour**.
2. Click the grid to add vertices, then **Close polygon** (or click the first vertex). Closing normalizes minimum X/Z to zero.
3. Drag vertices; use **Vertex coordinates** for precision. Select a vertex and Delete it. Undo/redo covers sketch operations. Grid snapping/step/extent and the sketch vertex limit are adjustable.
4. Set extrusion height, review the actual 3D preview/volume, then **Save shape template**.
5. Open an existing project's 3D Studio → **Shapes → Add shape instance**. New objects start at the floor origin; move overlaps manually before saving.
6. Use the existing gizmo, numeric coordinates, permitted orientation, focus, visibility, inspector, individual identity and labels. Save and reopen as usual.

Templates are snapshots copied into independent instances: editing/deleting a template does not change placed objects. Custom shapes are upright and floor-only, non-stackable, with XYZ or proper 90-degree Y-axis yaw (ZYX). Collisions use actual polygon footprints, including concave recesses; cylinders use a conservative circumscribed 64-gon independent of display tessellation. Box-to-box support is unchanged. No physical stability analysis is claimed.

**Mixed-shape automatic packing is supported (Milestone 4B.2).** The existing deterministic Extreme Point engine attempts the complete BOX/CYLINDER/PRISM/EXTRUDED_POLYGON inventory, preserves locked obstacles and all instance metadata, and validates every returned arrangement. Optimize Space -> Preview -> Compare -> Accept & save / Cancel remains explicit and versioned. Actual source volumes, weights, placement counts, execution time and search counters appear in the preview. See [the algorithm](docs/optimization.md), [geometry policy](docs/geometry.md) and [4B.2 verification](docs/verification-milestone-4b2.md).

Limits: polygons need 3–128 distinct vertices, a closed simple nonzero-area contour, no collinear/zero-length segments or self-touching/intersections. Sketch limit defaults to 64 and is adjustable up to the server's hard cap of 128. Coordinates/heights use whole millimeters up to 1,000,000; cylinder radius up to 500,000 and tessellation 8–128. No holes, arcs, imported models, arbitrary tilt, or multiple contours. Source geometry and appearance live alongside individual metadata/pose, with size as a validated derived envelope. Legacy objects default to BOX without rewriting old records. Flyway V7 adds only the RLS-protected template table.

Windows startup commands at the top of this README remain valid. Rebuild/restart Spring after backend changes; do not overwrite a running JAR. Additional tests, with the app running:

```powershell
node scripts/validate-shapes.mjs
node scripts/benchmark-shapes.mjs
# Stop/restart Spring, wait until /api/auth/csrf returns JSON, then:
node scripts/validate-shapes.mjs --reopen
```

The benchmark uses the authenticated session fixture created by the preceding browser suite. It saves 100 real mixed-geometry objects in that test organization's project. Evidence/screenshots are ignored under .local/shape-validation. See [geometry policy](docs/geometry.md), [migration safety](docs/custom-geometry-migration.md), [API](docs/api.md), [architecture](docs/architecture.md) and [verification](docs/verification.md).

Milestone 4B.2 acceptance: `node scripts/validate-mixed-optimization.mjs`; after restarting Spring, run the same command with `--reopen`. The fixture creates a private realistic project with seven individually identified objects, a locked L, two cylinders, a triangular prism and three cartons. Screenshots and measured results are under `.local/mixed-validation/`. No schema migration is required.

## Professional spatial editor (Milestone 4C)

The Studio now has **Select**, **Direct Drag** and preserved **XYZ** modes; a shared grid/floor/box-envelope snapping engine; **3D / Top / Split** views; bounded **Undo/Redo**; real library-to-viewport ghosts/drops; **X-Ray** and a world-coordinate **Measurement** tool. Dragging an actual mesh or top-view footprint previews a pose, then commits one history action. Escape cancels the gesture. Invalid direct/drop placements are rejected with a reason; existing numeric/XYZ invalid drafts still block saving.

Drag Library or Shapes cards into either view to create independent instances. Drops go to the floor. Snapping Options offers 10/50/100 mm presets, a custom increment, floor/alignment controls and an eligible BOX-only vertical drag plane. Top View preserves Y and offers height filters, pan/zoom and focus for stacks. Both views, Explorer, inspector and labels read the same draft.

Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z undo/redo; Ctrl+D or the inspector duplicate button creates an independent unplaced copy with a new UUID and cleared tracking reference. Ctrl+C/V is a session-local object clipboard outside text fields; Delete removes an unlocked selected object. History is cleared at save/load/accepted optimization and tenant boundaries, so it never rolls a server version backwards. Optional multi-selection/group transforms remain deferred.

Measurement picks actual scene/plan coordinates with mm/cm/m readouts. X-Ray changes materials only; obscured objects can be selected through Explorer. Neither tool changes saved geometry. The existing geometry, mixed packing, versioning, RBAC, CSRF and FORCE RLS policies are preserved; no backend/schema changes are needed.

See [editor behavior and architecture](docs/editor.md) and [4C verification, screenshots, performance and startup](docs/verification-milestone-4c.md). Reproduce acceptance with `node scripts/validate-editor-4c.mjs --drops --snap --history --top --tools --full`, then `node scripts/validate-editor-4c.mjs --reopen` after restarting Spring. `node scripts/benchmark-editor-4c.mjs` measures real 10/50/100-object split-view interactions. The original Windows startup commands above remain valid. SPACIUM runs at http://127.0.0.1:5173.


## Custom Space Builder (Milestone 5)

Create Project -> Custom Space supports rectangles and actual concave floorplans. Space Builder reuses the polygon sketcher, with height, structural columns/blocks/thick walls and full-height prohibited or visual-only zones. Apply staged edits to update both Studio views as one undoable action, then Save project. Structural records use the builder's numeric properties; inventory retains Direct Drag, XYZ, library drops and Top/Split editing.

The existing mixed optimizer now respects actual room containment, fixed structures and forbidden zones. Preview/Cancel/Accept remains explicit and versioned. Capacity uses real floor area and union-based exclusions, with a clearly labeled conservative usable-volume approximation. No doors/windows/importers or furniture-specific models are advertised.

See [custom spaces](docs/spaces.md) and [Milestone 5 verification](docs/verification-milestone-5.md). Run `node scripts/validate-spaces.mjs`, `node scripts/benchmark-spaces.mjs`, and after restarting Spring `node scripts/validate-spaces.mjs --reopen`. Existing Windows startup instructions above remain valid. V8 adds CUSTOM to the existing scenario constraint without rewriting project geometry or changing RLS.

## Milestone 5.1 — Real furniture

The Furniture Library includes ten genuine textured CC0 Poly Haven models, including a carved bed and potted plant. Authorized members can import self-contained static GLB files into their private organization catalog without rebuilding. Real meshes work with the existing editor, calibrated collision proxies, custom-space constraints and optimization. See [furniture architecture, import instructions and limits](docs/furniture.md) and [verification evidence](docs/verification-milestone-51.md).

Furniture imports also support **direct glTF 2.0 folders and ZIP packages**: Select Folder -> real textured preview -> calibrate -> Import -> Add to Room. No manual conversion is required. See [workflow, security and verification](docs/gltf-import.md).

## Smart furniture assets

Furniture size calibration is separate from bounded source processing and adaptive rendering. Exact GLB originals and validated derivatives are retained separately; Balanced is the default and configured scene admission protects unsaved drafts. Rendering preferences never change collision geometry or saved poses. See [resource-aware pipeline](docs/adaptive-furniture.md) and [verification](docs/verification-adaptive-furniture.md).
