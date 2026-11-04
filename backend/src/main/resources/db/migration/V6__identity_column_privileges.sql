ALTER FUNCTION app_membership_role(UUID) SET search_path=pg_catalog,pg_temp;
REVOKE UPDATE ON organizations FROM spacium_runtime;
GRANT UPDATE(name) ON organizations TO spacium_runtime;
REVOKE UPDATE ON organization_memberships FROM spacium_runtime;
GRANT UPDATE(role,active) ON organization_memberships TO spacium_runtime;
