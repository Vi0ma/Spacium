# SPACIUM

SPACIUM is a full-stack, organization-based 3D spatial planning and optimization platform. Model a usable space, add objects, and arrange them manually or generate a placement proposal in the interactive 3D Studio. The optimization engine uses deterministic packing rules and geometric validation. It is a heuristic, with no AI model involved.

| Project type | What you can plan |
| --- | --- |
| Truck Loading | Cargo inside a configurable truck bay |
| Container Loading | Packages inside a configurable container envelope |
| Pallet Optimization | Cargo stacked within a pallet footprint, height and payload limit |
| Custom Space | Rectangular or irregular interiors, general-purpose spaces, and warehouse or logistics layouts modeled with fixed structures and reserved zones |

[Windows setup](#getting-started-on-windows) | [Workflows](#usage-and-workflows) | [Testing](#testing-and-verification) | [Security](#security) | [Documentation](#documentation)

## Key features

- **3D Studio** — synchronized 3D and top views, validated drag-and-drop, XYZ controls, snapping, measurements, selection tools and fullscreen editing.
- **Spatial optimization** — mixed-geometry packing with locks, collision checks, orientation and support rules, and an explicit preview and save workflow.
- **Modeling and imports** — reusable shape templates, custom floorplans, PDF/DXF outlines, Excel/CSV package inventories, and calibrated furniture models.
- **Organization workspaces** — private projects and catalogs, role-based editing, session authentication, and PostgreSQL-backed persistence.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript 5.9, Vite 7, Three.js, React Three Fiber, Drei, Zustand, TanStack Query |
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Security, Spring Session JDBC, Spring Data JPA / Hibernate, Jakarta Validation, JTS |
| Data and local tooling | PostgreSQL 17, Flyway, Docker Compose, Maven, Vitest and Playwright |
| Imports and asset processing | PDF.js, @dxfjs/parser, Papa Parse, read-excel-file, glTF Transform and meshoptimizer |

## System architecture

The React frontend calls a Spring Boot modular monolith. Its modules cover identity and organizations, tenant scope, projects, scenarios, libraries, geometry, furniture and optimization. The Studio maintains a shared draft across views. Browser-side validation gives immediate feedback, and Java validation is authoritative for saves and optimization results.

A project contains a scenario, space definition and inventory of individually identified objects. Its versioned geometry snapshot is stored in PostgreSQL JSONB, including positions, geometry, handling settings and instance metadata. Optimistic version checks protect against conflicting saves. Older snapshots retain compatibility with rectangular spaces and legacy BOX objects. Organization-scoped object and shape templates produce independent project instances. Furniture metadata lives in PostgreSQL and private uploaded model files live under the configured asset directory.

**Optimize Space** sends the current draft to `POST /api/optimizations/preview`. Java runs `ExtremePointPacker` synchronously within that Spring request. The endpoint checks editing access and validates input definitions and furniture references. It returns a proposal without saving the arrangement. React presents the result in the Studio, and **Accept & save arrangement** uses the regular versioned project API. [Architecture](docs/architecture.md) · [API](docs/api.md)

## Getting started on Windows

Use Java 21, Node.js 22.12+ and Docker Desktop with Linux containers and Compose. The validation Compose file supplies Maven 3.9.12 with Java 21. Native Maven 3.9+ is optional. Run the commands below from the repository root unless stated otherwise.

### Configure PostgreSQL and build the backend

Keep your existing `.env`. For a new installation, copy the example and edit it before starting Docker.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set three different long random passwords in `POSTGRES_PASSWORD` (bootstrap/operator), `MIGRATION_DB_PASSWORD` and `RUNTIME_DB_PASSWORD`. Keep `.env` out of version control. The examples use the default names in [the environment template](.env.example). Substitute your configured PostgreSQL user and database in operator commands if you changed those defaults.

```powershell
docker compose up -d --wait
docker compose -f docker-compose.yml -f compose.validation.yml run --rm db-provision
# Create the dedicated test database once on a new installation.
docker compose exec -T postgres createdb -U spacium spacium_test
docker compose -f docker-compose.yml -f compose.validation.yml run --rm db-provision-test
# Stop Spring before rebuilding the executable JAR.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven
```

Provisioning creates separate non-superuser runtime and migration roles and can be repeated with the same credentials. Reuse an existing `spacium_test` database. The Maven build runs unit, API and security tests against the dedicated PostgreSQL test database. The application database is outside the test suite's reset scope. Flyway applies local application migrations on startup using the migration account.

### Start Spring Boot and Vite

In the first PowerShell terminal, start Spring from the repository root.

```powershell
$settings = ConvertFrom-StringData (Get-Content .env -Raw)
$env:DB_URL = "jdbc:postgresql://localhost:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
$env:DB_USER = 'spacium_runtime'
$env:DB_PASSWORD = $settings.RUNTIME_DB_PASSWORD
$env:MIGRATION_DB_USER = 'spacium_migrator'
$env:MIGRATION_DB_PASSWORD = $settings.MIGRATION_DB_PASSWORD
java -jar backend\target\spacium-0.1.0-SNAPSHOT.jar
```

In a second PowerShell terminal, start the frontend.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Vite proxies `/api` to Spring at `127.0.0.1:8080` on the same browser origin. PostgreSQL binds to localhost on port 5432 by default. Stop the application processes with Ctrl+C. `docker compose stop` retains the database volume. Reuse the JAR on later starts unless backend source changes.

## Usage and workflows

### Accounts and organizations

Register in the browser to create a private organization. Passwords require at least 12 characters and at most 72 UTF-8 bytes. The switcher lists active memberships. Switching from an open editor requires confirmation, closes the editor and clears the previous organization's client state and caches.

| Role | Access |
| --- | --- |
| `OWNER` | Edit and manage the organization, including owner memberships. The last active owner cannot leave. |
| `ADMIN` | Edit and manage non-owner memberships. |
| `EDITOR` | Edit projects and catalogs, import assets and inventory, and run optimization. |
| `VIEWER` | Inspect saved organization data with read-only access. |

Owners and admins add previously registered users by email in **Organization** settings. This grants membership directly without sending an email invitation. New organizations start with a private, empty Object Library.

### 3D Studio and object inventory

Create a project with its actual usable dimensions and payload. Add objects from the **Library**, **Shapes** or **Furniture** tabs, or drag a catalog card into the viewport for a placement preview. Select an object in the scene or in **Objects → Scene Explorer**. The explorer includes unplaced items and supports search, filters and a stacking hierarchy. Double-click an object or open its detailed inspector to review geometry, handling flags, support relationships and validation errors.

- **Move and position** — use **Direct Drag**, **Transform XYZ** or numeric X/Y/Z coordinates. Snap to grid, floor or eligible envelope faces. Grid presets are 10, 50 and 100 mm, with a custom increment. The top view preserves height, and eligible boxes can use a vertical drag plane in 3D. Invalid direct drags and catalog drops are rejected. Invalid numeric or XYZ drafts block saving.
- **Rotate and inspect** — choose permitted orientations for cargo and shapes. Placed, unlocked furniture also supports **Rotate** handles and precise numeric yaw around Y. Use **3D Perspective**, **2D Top View** or synchronized **Split View**, with pan, zoom and height filtering in the top view.
- **Track and display** — object UUIDs are stable within a project. Instance names (120 characters), individual references (80) and notes (2,000) are separate from the reusable definition and SKU. **Show Object Labels** displays names and references on visible placed objects. Focus frames a visible placed object. X-Ray, visibility and labels are display controls. Visibility and labels are session display settings. Hidden objects still participate in validation and optimization and remain in saved inventory. **Measurement** reads distances between two world points in mm, cm or m.
- **Edit and save** — use **Undo/Redo** (Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z). Ctrl+D duplicates an object as an independent unplaced copy with a cleared tracking reference, and Ctrl+C/V uses a session-local object clipboard outside text fields. Save, load, accepted optimization and organization changes clear draft history.
- **Work fullscreen** — choose **Fullscreen** or Alt+Shift+F. The same Studio retains its toolbar, both sidebars and unsaved edits. Browsers that deny native fullscreen use an expanded in-page layout. [Editor guide](docs/editor.md) · [Fullscreen Studio](docs/fullscreen-studio.md) · [Furniture rotation](docs/furniture-rotation.md)

### Spatial optimization

The bounded **Extreme Point** heuristic attempts BOX, CYLINDER, PRISM and EXTRUDED_POLYGON inventory, including calibrated furniture proxies. It reserves locked placements first, sorts movable objects by decreasing geometric volume with a UUID tie-break, and tests candidate positions in low-Y, then Z, then X order. It uses permitted orientations and takes the first valid candidate. Defaults are 4,096 candidate points and 2,000,000 evaluations. The preview reports when a search bound was reached.

X is width, Y is height, Z is depth, and the floor is Y = 0. Geometry is stored in whole millimeters and weight in whole grams. Placement checks cover usable boundaries, structural obstacles, prohibited zones, overlap, orientation, support and payload. Contact is allowed. Elevated boxes require full footprint support from one stackable, non-fragile object. Fragile cargo stays on the floor. Non-BOX shape instances and furniture are upright, floor-only and non-stackable. An elevated locked object requires locked support. Unlock and save before removing a saved locked placement. Furniture with explicit yaw retains that yaw during packing.

Click **Optimize Space** to propose placements, even if unlocked draft objects initially overlap. Inspect placed and unplaced inventory, explanations and server validation. The preview shows inventory and loaded weights, remaining payload, geometric or proxy volume, utilization, before/after figures for a valid starting arrangement, processing time and search counters. **Cancel preview** restores the previous draft, including unsaved changes. **Accept & save arrangement** persists the proposed snapshot. Unplaced objects retain their identity and remain in inventory, outside the viewport, loaded weight and occupied volume. [Algorithm and search limits](docs/optimization.md) · [Geometry policy](docs/geometry.md) · [Mixed-geometry verification](docs/verification-milestone-4b2.md)

### Custom Shape Studio

Open **Shape Studio** to create versioned BOX, CYLINDER, PRISM or EXTRUDED_POLYGON templates with geometry, appearance, SKU, weight and handling rules. For an L-shaped object, choose **New Extruded polygon**, start a **New contour**, draw and close it, refine the vertices and set the extrusion height. The sketch supports coordinate entry, snapping and undo/redo, with a 3D mesh preview before saving. In the Studio, use **Shapes → Add shape instance** or drag in a card. Editing or deleting a template leaves existing instances intact.

A contour has 3–128 distinct vertices, a simple closed nonzero-area boundary, and no holes, overlapping or zero-length edges, consecutive collinear edges or self-intersections. Sketch capacity starts at 64 vertices and can be raised to 128. Dimensions and heights are capped at 1,000,000 mm, with cylinder radius up to 500,000 mm and 8–128 display segments. Custom non-BOX shapes use permitted upright XYZ/ZYX orientations. Collisions follow actual polygon footprints, including concave recesses, with a conservative circumscribed 64-gon for cylinders. [Geometry policy](docs/geometry.md) · [Template migration](docs/custom-geometry-migration.md)

### Custom Space Builder

In **Create a project → Custom Space**, start with a rectangle or draw a simple closed polygon, including an L-shaped floorplan. Set room height and payload, then open the Studio. Use **Space Builder** to refine the outline and configure rectangular or circular columns, blocks, thick wall obstacles, and full-height prohibited zones. Visual zones annotate the plan without excluding placements. The perimeter wall rendering sits outside the usable boundary. Add internal walls as explicit structural obstacles.

Use **Apply space edits** to update both Studio views as one undoable edit, then **Save project**. The optimizer checks actual polygon containment and fixed exclusions. Capacity metrics use actual floor area and union overlapping exclusions. The usable-volume figure is a conservative estimate that extends excluded footprints through the full height. Utilization uses gross volume. [Custom space model and workflow](docs/spaces.md) · [Milestone 5 verification](docs/verification-milestone-5.md)

### Furniture and 3D assets

The **Furniture Library** includes ten textured CC0 Poly Haven models. Authorized users can open **Import 3D Model**, choose a self-contained static GLB or a complete glTF 2.0 folder or ZIP, preview the model, and calibrate dimensions, a collision proxy and planning weight. The browser packages local glTF dependencies into GLB. Save the model to the private organization catalog, then use **Add to Room** or drag a card into the Studio. Meshes and proxies rotate together, and collision and optimization use the calibrated proxies.

The pipeline preserves exact original GLB bytes or the losslessly packaged GLB for folder and ZIP sources. It can generate separate validated rendering derivatives. **Performance**, **Balanced** (default) and **Quality** manage rendering detail, with resource sharing and scene budgets. Over-budget instances may render at lower detail or pause visually while remaining in the plan. Resource limits are separate from physical calibration. Private source files and database metadata should be backed up together. Supported inputs are static, uncompressed models with local PNG/JPEG textures. Animation, skins, morph targets, external resources and Draco/Meshopt-compressed input are outside the supported format. [Furniture guide](docs/furniture.md) · [glTF package import](docs/gltf-import.md) · [Rendering and asset limits](docs/adaptive-furniture.md)

### Milestone 5.5 — PDF/DXF floorplan import

Open **Create a project → Custom Space → Import 2D Plan** and choose a nonempty PDF or DXF up to 20 MiB. The browser reads the file locally. The workflow produces a single closed floor boundary in whole millimeters.

**PDF workflow**

1. Choose the **PDF page** when the file has multiple pages. Use zoom, pan or opacity controls as needed.
2. Use **Pick scale points** to mark two endpoints of a known distance and enter it in **Measured distance**, in mm or m. This calibrates the conversion from drawing coordinates to physical size.
3. Choose **Trace boundary**, click the corners of the usable floor, refine vertices as needed and choose **Close polygon**. The trace defines the shape independently of scale calibration.
4. Check the resulting dimensions and area, then choose **Use this floorplan**. Set **Room height** in the builder, select **Create & open studio**, and add structural walls, columns or zones with the Studio's **Space Builder**.

Try [the PDF sample](samples/plan-import-trace.pdf) on page 2 using the marked 4 m reference. The page serves as a visual tracing reference. Room outlines, doors, windows and architectural details require manual input. There is no automatic or AI-based recognition.

**DXF workflow**

1. Choose an ASCII DXF with model-space geometry. Select a **Room boundary** from compatible closed, straight-edged 2D `LWPOLYLINE` or `POLYLINE` contours with 3–128 vertices. Compatible open polylines and planar `LINE` entities appear as preview context. Separate lines are not joined into a boundary.
2. Verify **Length of one drawing unit** in mm or m. The importer can prefill the scale from `$INSUNITS` for inches, feet, millimeters, centimeters and meters. Enter the conversion manually if units are missing or unsupported, or correct it if necessary.
3. Check the dimensions and area, choose **Use this floorplan**, then set the height and open the Studio as above.

Try the first contour of [the DXF sample](samples/plan-import-l-room.dxf). With the declared millimeter scale, it previews a 6 × 5 m envelope and a 24 m² L-shaped floor. Curves, bulged or 3D polylines, paper-space outlines and holes are outside the supported boundary model. [Floorplan browser acceptance](scripts/validate-plan-import.mjs)

### Milestone 5.6 — Bulk Excel/CSV inventory import

Use **Objects → Import Excel / CSV** in the Studio to add BOX inventory from a UTF-8 `.csv` (comma or semicolon delimited) or an `.xlsx` workbook. Parsing runs locally in a browser worker. Select a worksheet when the workbook has several, then configure units. The preview shows converted dimensions, per-package weight, quantities, row errors and totals. Use **Download CSV Template** for a ready-to-fill header and sample rows.

| reference | name | width | height | depth | weight | quantity |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| BOX-001 | Small carton | 400 | 300 | 250 | 5 | 10 |
| BOX-002 | Medium carton | 600 | 400 | 350 | 12 | 5 |

All seven headers are required exactly once. Matching ignores case and surrounding whitespace. Dimensions accept **mm, cm or m** (default mm) and weight accepts **kg or g** (default kg). Use a decimal point and omit thousands separators. Values must convert exactly to whole millimeters (1–1,000,000 per dimension) and whole grams (1–1,000,000,000 per package). Reference and name are required and limited to 80 and 120 characters respectively. Repeated references are allowed as shared SKUs. Blank data rows are skipped during validation, and any invalid row blocks confirmation.

The importer accepts files up to **2 MiB**, up to **500 rows below the header** per CSV or selected sheet, and quantities from **1 to 500**. The whole project can hold **500 objects**, including existing inventory. A quantity of 10 creates ten independent BOX instances, each with its own UUID and generated individual reference. The spreadsheet reference is retained as the shared SKU. The imported boxes are stackable, non-fragile and allow all six axis-aligned orientations by default.

Create a Truck or Container project and open its Studio. In **Objects**, click **Import Excel / CSV**, select the file, configure units and review the preview before clicking **Confirm import**. Check the inventory in Scene Explorer. Items start unplaced until you use **Place manually at origin** in Object Properties and position them, or run **Optimize Space**. Confirming adds the batch to the current draft as one undoable action. Redo restores the same identities. Use **Save project** or accept an optimization to persist the draft and reopen it later. Viewers can inspect saved objects with the import action disabled. [Bulk-import browser acceptance](scripts/validate-bulk-import.mjs)

### End-to-end example — Container Loading

1. Create a **Container Loading** project with the default envelope and open the Studio.
2. In **Objects**, import [container-packages.csv](samples/bulk-import/container-packages.csv) with mm and kg. Verify four valid rows, 50 packages and 488 kg total, then confirm.
3. Run **Optimize Space**. Review the 3D proposal, unplaced reasons, remaining payload and utilization. The retained local browser acceptance run recorded **49 placed**, **one oversized crate unplaced**, **448 kg loaded** and **9.90% volume utilization** for this fixture.
4. Click **Accept & save arrangement**, return to **Projects**, and reopen the container. The unplaced crate remains in the inventory.
5. To exercise workbook selection and conversion, import [container-additions.xlsx](samples/bulk-import/container-additions.xlsx). Choose **Packages (cm and g)** with cm and g. The preview should show two packages at 4.5 kg each and 325 × 220 × 260 mm. Confirm, save, and reopen to check that the additions persist as unplaced items.

## Testing and verification

Run `npm.cmd test` and `npm.cmd run build` in `frontend` for Vitest and the TypeScript/Vite build. From the repository root, use the provisioned `spacium_test` database for the backend unit, REST API and PostgreSQL security tests. Both `maven` and `maven-postgres` Compose services use that database.

```powershell
docker compose -f docker-compose.yml -f compose.validation.yml run --rm maven
# Install browser tooling once. Start the frontend and backend before browser checks.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm browser-install
```

Browser scripts use installed Chrome by default. Scripts that honor `BROWSER_CHANNEL` can try Edge with `$env:BROWSER_CHANNEL='msedge'`. Run from the repository root against the running app. Some feature scripts create test organizations, projects and assets. See the linked verification records for fixture prerequisites and recorded runs.

| Coverage | Commands |
| --- | --- |
| SaaS, CSRF, organization roles and isolation | `node scripts/validate-saas.mjs` |
| Scene Explorer, dragging, references and labels | `node scripts/validate-scene.mjs`, `node scripts/validate-dragging.mjs --labels`, `node scripts/validate-identity.mjs` |
| Shape templates and mixed optimization | `node scripts/validate-shapes.mjs`, `node scripts/validate-mixed-optimization.mjs` |
| Studio editing and fullscreen | `node scripts/validate-editor-4c.mjs --drops --snap --history --top --tools --full`, `node scripts/validate-fullscreen-workspace.mjs --headed` |
| Custom Space Builder | `node scripts/validate-spaces.mjs` |
| GLB, glTF, adaptive rendering and rotation | `node scripts/validate-furniture.mjs`, `node scripts/validate-gltf-import.mjs`, `node scripts/validate-adaptive-assets.mjs`, `node scripts/validate-rotation.mjs` |
| PDF/DXF floorplans | `node scripts/validate-plan-import.mjs` |
| Excel/CSV, optimization and persistence | `node scripts/validate-bulk-import.mjs` |

For persistence checks, first run the corresponding acceptance script, restart Spring with the same database, and wait for `/api/auth/csrf` to return JSON. Then repeat the script with `--reopen` for SaaS, box optimization, identity, shapes, mixed optimization, Studio 4C, custom spaces, rotation or bulk import as applicable. Browser fixtures stay in ignored local storage. Furniture rotation and native fullscreen require the existing local furniture acceptance fixtures. Optional workload measurements are available by running `node scripts/benchmark-shapes.mjs`, `node scripts/benchmark-editor-4c.mjs` or `node scripts/benchmark-spaces.mjs`. See the respective reports for session fixtures.

### Legacy browser verification

Legacy manual and box optimization checks require temporary Demo ADMIN access for the dedicated acceptance account. Prepare it through normal registration using `node scripts/prepare-browser-account.mjs`. For a new fixture, configure an unused `E2E_EMAIL` in `.env` and keep the generated local fixture private. This workflow requires a provisioned Demo workspace.

```powershell
docker compose -f docker-compose.yml -f compose.validation.yml run --rm demo-test-access
node scripts/validate-browser.mjs
node scripts/validate-optimization.mjs
# After restarting Spring with the same database:
node scripts/validate-saas.mjs --reopen
node scripts/validate-optimization.mjs --reopen
node scripts/validate-reopen.mjs
# Revoke the temporary QA membership when finished.
docker compose -f docker-compose.yml -f compose.validation.yml run --rm demo-test-revoke
```

The SaaS restart check uses the fixture from the earlier `validate-saas.mjs` run. Revocation disables the temporary Demo ADMIN membership while preserving real owners. [Verification record](docs/verification.md)

## Security

- **Authentication** — registration creates the account and private organization atomically. PostgreSQL-backed sessions survive Spring restarts until expiry or logout. Logout invalidates the server session. The cookie is HttpOnly and SameSite=Lax with a 30-minute inactivity timeout. Local HTTP uses Secure=false, and the production profile uses Secure cookies with HTTPS.
- **Authorization and CSRF** — organization scope is resolved from authenticated membership, with role enforcement in request and service paths. CSRF covers registration, login and mutations. Passwords, session IDs and authentication tokens are kept out of frontend storage.
- **Tenant isolation** — the shared schema enables and forces PostgreSQL Row-Level Security on organization-owned tables. Policies check membership and role and deny missing or invalid scope. Tenant settings are transaction-local on Hibernate's JDBC connection. New tenant-owned tables must have tenant-aware keys and FORCE RLS before exposing an API.
- **Database roles** — `spacium_runtime` has no superuser, BYPASSRLS, table ownership, schema creation, role administration or migration role membership. Flyway uses `spacium_migrator`. Operator/bootstrap credentials are reserved for database provisioning and explicit maintenance.

For production, run migrations in a separate deployment step, then launch with `--spring.profiles.active=production` and supply only runtime credentials to that process. The production profile disables startup Flyway. A hardened HTTPS reverse proxy, secret management, dependency/security review, rate limits, operational monitoring and backups are prerequisites for public deployment. [Security architecture](docs/security.md)

### Legacy workspace access

The SaaS migration preserved pre-SaaS projects and library records with their IDs and content under the private **SPACIUM Demo — legacy workspace** (`40000000-0000-4000-8000-000000000001`). To assign its first real owner, register the intended owner's email first, then have the database operator run the command below using the default database names.

```powershell
docker compose exec -T postgres psql -U spacium -d spacium -v owner_email=you@example.com -f /operator/grant-demo-owner.sql
```

The command refuses to replace another active owner. Refresh the browser and select Demo. Use the secured organization settings for subsequent membership management. [Migration and backup record](docs/multitenancy-migration.md)

## Current limitations

- The heuristic can leave feasible objects unplaced. It has no global optimality guarantee, backtracking, continuous angle search or engineering analysis for bridging, load strength, stability, center of gravity or axle loads.
- Each project persists one arrangement. Optimization history, saved alternative runs and reporting/export workflows remain future work.
- Warehouse layouts can use Custom Space and its structural exclusions. Dedicated Warehouse Planning, Room Arrangement and Shelf Optimization scenarios are still marked as planned.
- A floor boundary is a single simple polygon. Custom spaces support up to 100 structural obstacles and 100 zones. Architectural openings and multi-contour spaces are outside the current model. Structural edits use the builder's numeric controls. Group transforms remain deferred.
- Large or detailed 3D assets can still have noticeable interaction cost. Resource-aware rendering protects the editor within configurable budgets. Furniture collision proxies serve planning purposes with approximate occupied geometry.
- Account recovery, MFA, email invitations and public-service rate limiting remain deployment-hardening work.

## Future improvements

Planned improvements include saved arrangement alternatives and run history, comparison and reporting/export features, broader accessibility and performance review, and improved account recovery and invitations.

### Future Architecture — Asynchronous Optimization

The proposed design keeps the Spring Boot application and adds persistent optimization jobs. Spring would enqueue a job through RabbitMQ, and an independent **Optimization Worker** would execute it, reusing the existing algorithm where technically feasible. Persistent job metadata and results would support status tracking through `QUEUED`, `RUNNING`, `COMPLETED` and `FAILED`. Users could keep working while jobs run, then review completed proposals and explicitly apply them to an eligible project version.

RabbitMQ and the worker are future components. The goals are asynchronous processing, workload isolation and the ability to scale throughput with multiple worker instances. Packing quality would continue to depend on the heuristic and its constraints.

## Documentation

- **Architecture and API** · [System architecture](docs/architecture.md) · [API reference](docs/api.md) · [Security and RLS](docs/security.md)
- **Modeling and optimization** · [Geometry](docs/geometry.md) · [Packing algorithm](docs/optimization.md) · [Custom spaces](docs/spaces.md)
- **Studio and furniture** · [Editor](docs/editor.md) · [Fullscreen](docs/fullscreen-studio.md) · [Furniture](docs/furniture.md) · [glTF import](docs/gltf-import.md) · [Adaptive rendering](docs/adaptive-furniture.md)
- **Verification** · [Core verification record](docs/verification.md) · [Studio 4C](docs/verification-milestone-4c.md) · [Furniture GLB](docs/verification-milestone-51.md) · [Furniture rotation](docs/verification-milestone-53.md) · [Fullscreen correction](docs/verification-fullscreen-correction.md) · [Adaptive assets](docs/verification-adaptive-furniture.md)
- **Academic project** · [SPACIUM specification (PDF)](docs/cahier-des-charges/SPACIUM_Cahier_des_Charges.pdf)
