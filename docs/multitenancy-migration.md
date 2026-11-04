# Organization security migration plan

Inspected baseline: Spring Boot 3.5.16, Hibernate 6.6.53.Final, PostgreSQL 17.11; schema V2, 18 projects and 7 private library items. Existing tables are owned by the development bootstrap database superuser. That role will no longer be used by Spring at runtime.

1. Before schema changes, take a custom-format pg_dump, verify its archive, restore it into a separate verification database and compare row counts. Keep the backup under ignored `.local/backups/`; do not replace the live database.
2. Provision separate non-superuser, non-BYPASSRLS migration and runtime roles. Transfer existing application table ownership to the migrator. Preserve bootstrap credentials only for local operator/database administration.
3. Flyway V3 adds global users, organizations, memberships and audit events. Backfill every existing project/library row into the explicit **SPACIUM Demo — legacy workspace** organization (`40000000-0000-4000-8000-000000000001`). Preserve all UUIDs, geometry snapshots, versions and timestamps. No default tenant is selected for incoming requests.
4. V4 enables and forces RLS on tenant-owned tables, with explicit operation policies and WITH CHECK constraints. Identity discovery has narrowly defined user-scoped read policies; organization-private data requires a verified active organization.
5. Runtime requests authenticate through HttpOnly sessions and CSRF-protected mutations. Resolve organization membership on each request; initialize transaction-local user/tenant settings on the actual connection bound by JpaTransactionManager. Application repository predicates and RBAC remain mandatory in addition to RLS.
6. Legacy Demo has no automatically assigned public owner. An explicit database-operator command may grant its first owner to a previously registered email. Registration never grants access to existing data. New users receive their own private organization.
7. Validate security against a dedicated PostgreSQL database under the restricted runtime role, including direct SQL and connection-pool reuse. Re-run manual and optimization browser journeys with a legitimately authorized Demo test account.

No destructive table recreation, disabled-RLS test path, tenant header trust, or superuser runtime connection is permitted. Future arrangements, saved runs, reports/exports and custom model tables must include tenant IDs, tenant-aware foreign keys, FORCE RLS and all four operation policies before their endpoints are enabled. These modules do not currently have persistence tables.

## Completed migration evidence — October 28, 2026

Backup: .local/backups/spacium-before-m3.dump, SHA-256 4B2652D9D5C58D5533B4A089630773FF63688627272E2A4E2DF1FEBBAC794C05. Restored independently into spacium_backup_m3_verify: 18 projects and 7 library items. Live database was not replaced.

Ordered JSON content hashes matched before/after migration: projects d91664a128e2b8cab052ccfc2658a004, library bcb5e654a6ea9f4114cc43677a689f42. Project hash includes IDs, names, scenario, geometry, versions and timestamps; library includes IDs/item contents. Later acceptance tests intentionally create additional records.

V3–V6 applied normally under spacium_migrator; V1/V2 unchanged. V5 adds membership-aware policies and a narrow security-definer lookup; V6 fixes its search path and restricts update grants to mutable columns. All five owned tables enforce FORCE RLS. Runtime owns no tables and cannot bypass policies.

Temporary explicit Demo ADMIN access for browser regression was revoked afterward. Registration never grants legacy access. First real Demo ownership requires the documented operator assignment.
