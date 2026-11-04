# Identity, organization isolation and database security

Inspected versions: Java 21.0.10, Spring Boot 3.5.16, Spring Framework/ORM 6.2.19, Spring Security 6.5.11, Hibernate 6.6.53.Final, PostgreSQL 17.11, JDBC driver 42.7.11. No Hibernate-version-specific tenant API is assumed. Explicit tenant predicates and Spring's JPA transaction manager are combined with PostgreSQL RLS.

```mermaid
erDiagram
    USERS ||--o{ ORGANIZATION_MEMBERSHIPS : belongs
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : contains
    ORGANIZATIONS ||--o{ PROJECTS : owns
    ORGANIZATIONS ||--o{ LIBRARY_ITEMS : owns
    ORGANIZATIONS ||--o{ AUDIT_EVENTS : owns
    USERS ||--o{ AUDIT_EVENTS : acts
    USERS {
        uuid id PK
        string email UK
        string password_hash
    }
    ORGANIZATIONS {
        uuid id PK
        string name
        uuid created_by FK
    }
    ORGANIZATION_MEMBERSHIPS {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string role
        boolean active
    }
    PROJECTS {
        uuid id PK
        uuid tenant_id FK
        jsonb geometry
        bigint version
    }
    LIBRARY_ITEMS {
        uuid id PK
        uuid tenant_id FK
        jsonb item
    }
    AUDIT_EVENTS {
        uuid id PK
        uuid tenant_id FK
        uuid actor_id FK
        string action
        uuid subject_id
    }
```

Memberships are unique by `(tenant_id,user_id)`. Projects/library/audit provide `(tenant_id,id)` unique keys and tenant-first indexes. Email is a global unique identity. Project names and SKU labels retain their previous semantics and need not be globally unique. Existing object/placement data is nested within the tenant-owned project aggregate. There are no separate arrangement/run/report/export/custom-model persistence tables yet. Any such table must use `tenant_id`, a composite foreign key such as `(tenant_id,project_id) REFERENCES projects(tenant_id,id)`, tenant-first indexes and forced RLS with read/write policies before release.

## Request and transaction lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Spring Security
    participant R as Tenant filter
    participant A as Authorized service
    participant T as JPA transaction manager
    participant D as PostgreSQL runtime connection
    B->>S: HttpOnly session cookie + CSRF for mutations
    S->>R: Authenticated AppPrincipal
    R->>T: User-scoped membership lookup transaction
    T->>D: SET LOCAL app.user_id, empty tenant
    D-->>R: Active membership + database role
    R->>A: Trusted user / organization / role
    A->>T: Begin domain transaction
    T->>D: SET LOCAL user + verified tenant on bound JDBC connection
    A->>D: Tenant predicate + domain validation / RBAC
    D->>D: RLS membership, tenant and write-role checks
    D-->>B: Tenant-owned DTOs
    R->>R: finally clear ThreadLocal
```

`TenantFilter` accepts a requested `X-Organization-ID` or the active organization stored in the server session. It verifies active membership from PostgreSQL on every request. It does not trust body/query/header tenant IDs as authorization. Missing selection returns 403; unknown membership returns 403; foreign project UUID under another valid scope returns 404. DTO unknown fields are rejected. Only `/auth/*`, organization discovery/creation, and explicit membership-verified selection are global control-plane routes. Login's initial selection is an actual active membership, never an unrestricted default tenant.

`TenantTransactionManager` calls `JpaTransactionManager.doBegin`, then uses `DataSourceUtils` to retrieve Hibernate's transaction-bound JDBC connection and executes prepared `set_config(..., true)` for both user and tenant. Empty values are deliberately set for global transactions. Protected queries occur only after this initialization. Integration tests compare JPA and JDBC backend PIDs/settings on the same transaction, test commit/rollback, and repeatedly borrow pooled runtime connections. No session-wide SET is used. See [Spring transaction-manager source](https://github.com/spring-projects/spring-framework/blob/v6.2.19/spring-orm/src/main/java/org/springframework/orm/jpa/JpaTransactionManager.java).

The context uses a plain ThreadLocal cleared in a filter `finally` block; it is not inherited by worker threads. There are no tenant background jobs yet. Future jobs must receive a trusted user/organization identity explicitly, revalidate access according to their job policy, and establish transaction-local scope; they must not assume request context propagation. Spring Session's expiry cleanup touches only global identity-session tables.

## RLS and database roles

Migration role: `spacium_migrator`, non-superuser/non-BYPASSRLS, owns application tables/functions and performs Flyway DDL. Runtime role: `spacium_runtime`, non-owner, non-superuser/non-BYPASSRLS, no CREATE/role/database administration privileges and no inherited migration-role membership. Startup refuses unsafe runtime roles. Runtime has only required table/column/function privileges; identity updates are restricted to permitted columns, and audit records are append-only.

RLS is enabled **and forced** on `projects`, `library_items`, `organizations`, `organization_memberships`, `audit_events`, and `shape_templates`. Each has explicit SELECT/INSERT/UPDATE/DELETE policies, including WITH CHECK for insert/update. Unsupported operations deny access or lack ACL privileges. Missing/invalid UUID settings resolve to NULL and fail closed. Policies independently check active membership and write roles, not just tenant equality. A forged tenant setting with the original user identity cannot read another organization's private data.

Membership discovery is necessarily a narrow global exception: a user can read their own memberships. Organization creation permits inserting a server-generated organization owned by the authenticated user, followed by its first owner membership. Registration/user/workspace creation is atomic. Bootstrap sets transaction-local identity from a freshly server-generated user UUID, not request-supplied tenant authority.

To avoid recursive membership policies, a narrowly scoped `app_membership_role(uuid)` function returns only the current authenticated user's active role in one organization. It uses SECURITY DEFINER under the migration owner, a fixed `pg_catalog,pg_temp` search path, fully qualified table/function references, and revoked PUBLIC execution. Its owner has an explicit membership-read RLS policy; FORCE RLS stays enabled. Runtime can call this fixed lookup but cannot alter it or assume the owner role. It does not expose membership lists, arbitrary SQL, another user's identity or project data. See [PostgreSQL policy behavior](https://www.postgresql.org/docs/17/ddl-rowsecurity.html) and [safe definer functions](https://www.postgresql.org/docs/17/sql-createfunction.html).

The database settings carry trusted application identity. Runtime database credentials remain a trusted infrastructure secret: this is defense against omitted scope predicates and application authorization mistakes, not protection against complete application-process/database-credential compromise that can forge both settings. They are never given to tenant users. Tests use a separate operator connection only for test fixtures/migration inspection; all protected application and direct RLS checks use the real restricted runtime role. RLS is not disabled in tests, and H2 is not used for RLS evidence.

Global exceptions are explicit: users, JDBC sessions/attributes and Flyway history are identity/infrastructure tables, not organization-private domain data. Users/password hashes and session bytes never have public read APIs.

## Authentication, RBAC and browser state

Passwords use BCrypt cost 12, with byte-length validation to prevent silent 72-byte truncation. Spring Security authenticates and erases credentials; persisted principals contain no plaintext password. Spring Session JDBC stores server-side authentication and active selection, allowing verified restart persistence. The HttpOnly cookie uses SameSite=Lax, session fixation protection at login, logout invalidation and 30-minute idle expiry. CSRF covers registration/login and all mutations. Production uses Secure cookies and HTTPS; local HTTP explicitly uses Secure=false. No localStorage/sessionStorage authentication secrets are used.

| Capability | OWNER | ADMIN | EDITOR | VIEWER |
| --- | --- | --- | --- | --- |
| Read organization projects/library/scenarios | Yes | Yes | Yes | Yes |
| Modify projects/library, compute packing | Yes | Yes | Yes | No |
| Rename organization, add/manage ordinary members | Yes | Yes | No | No |
| Assign/manage owners | Yes | No | No | No |
| Read audit events | Yes | Yes | No | No |

Changing the last active owner is rejected, with a row lock serializing competing ownership changes. Self-demotion/deactivation is allowed only if another active owner remains; audit and membership changes commit together. Membership deactivation takes effect on the next request and in RLS itself.

Frontend organization data keys contain the active organization. Switching confirms closure of an open editor, hides the previous workspace during the request, cancels queries, clears caches/editor state, remounts the organization subtree and navigates to Dashboard. Late responses from a previous scope are discarded by the HTTP layer. Roles come from the server, and frontend disabled controls are UX only; backend and RLS checks remain authoritative.

Application audit records cover project/library writes, organization creation/rename and membership changes. Operator bootstrap commands run outside the application identity plane and must be recorded by operator/database operational auditing; they are not falsely attributed to a tenant user.

## Deployment limits

Registered-user membership management is implemented; email invitations, email verification, password recovery, MFA, distributed abuse/rate limiting and public-service operational hardening are not. Production needs HTTPS, a reverse proxy, secret management/rotation, backups/restore drills, monitoring and a security/dependency review. The production profile disables application-startup Flyway so migration credentials can stay in a separate deployment step. This locally verified implementation is production-oriented architecture, not a certification of public deployment readiness.

## Shape templates (4B)

Flyway V7 adds shape_templates as the sixth organization-owned table. It has tenant_id referencing organizations, a tenant/id unique key, an index and explicit SELECT/INSERT/UPDATE/DELETE FORCE RLS policies. Read requires matching transaction-local tenant and active membership. Writes additionally require OWNER/ADMIN/EDITOR. Runtime receives only SELECT/INSERT/UPDATE/DELETE and is neither owner nor BYPASSRLS. Template versions and project versions independently prevent stale writes.

```mermaid
erDiagram
  organizations ||--o{ shape_templates : owns
  organizations ||--o{ projects : owns
  shape_templates {
    uuid id PK
    uuid tenant_id FK
    jsonb definition
    bigint version
    timestamptz created_at
    timestamptz updated_at
  }
```

No cross-tenant template reference is dereferenced from project data. Project instances contain validated copied geometry snapshots. Template deletion/edits leave existing projects intact. Shape API tests use the restricted runtime DataSource against a separate PostgreSQL test database: foreign UUID read/duplicate/delete, Viewer writes, direct SQL SELECT/INSERT/UPDATE/DELETE isolation, missing scope, and post-commit connection reuse. The existing security suite now verifies FORCE RLS and 24 runtime policies across all six owned tables. Native operator credentials are used only for database administration/test fixtures, not application queries.
