CREATE FUNCTION app_tenant_id() RETURNS UUID LANGUAGE SQL STABLE AS $$
 SELECT CASE WHEN current_setting('app.tenant_id',true) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 THEN current_setting('app.tenant_id',true)::uuid ELSE NULL END
$$;
CREATE FUNCTION app_user_id() RETURNS UUID LANGUAGE SQL STABLE AS $$
 SELECT CASE WHEN current_setting('app.user_id',true) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 THEN current_setting('app.user_id',true)::uuid ELSE NULL END
$$;
REVOKE ALL ON FUNCTION app_tenant_id(),app_user_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_tenant_id(),app_user_id() TO spacium_runtime;

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;
ALTER TABLE library_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_items FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events FORCE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_memberships FORCE ROW LEVEL SECURITY;

CREATE POLICY project_read ON projects FOR SELECT TO spacium_runtime USING (tenant_id=app_tenant_id());
CREATE POLICY project_insert ON projects FOR INSERT TO spacium_runtime WITH CHECK (tenant_id=app_tenant_id());
CREATE POLICY project_update ON projects FOR UPDATE TO spacium_runtime USING (tenant_id=app_tenant_id()) WITH CHECK (tenant_id=app_tenant_id());
CREATE POLICY project_delete ON projects FOR DELETE TO spacium_runtime USING (tenant_id=app_tenant_id());
CREATE POLICY library_read ON library_items FOR SELECT TO spacium_runtime USING (tenant_id=app_tenant_id());
CREATE POLICY library_insert ON library_items FOR INSERT TO spacium_runtime WITH CHECK (tenant_id=app_tenant_id());
CREATE POLICY library_update ON library_items FOR UPDATE TO spacium_runtime USING (tenant_id=app_tenant_id()) WITH CHECK (tenant_id=app_tenant_id());
CREATE POLICY library_delete ON library_items FOR DELETE TO spacium_runtime USING (tenant_id=app_tenant_id());
CREATE POLICY audit_read ON audit_events FOR SELECT TO spacium_runtime USING (tenant_id=app_tenant_id());
CREATE POLICY audit_insert ON audit_events FOR INSERT TO spacium_runtime WITH CHECK (tenant_id=app_tenant_id() AND actor_id=app_user_id());
CREATE POLICY audit_update ON audit_events FOR UPDATE TO spacium_runtime USING (false) WITH CHECK (false);
CREATE POLICY audit_delete ON audit_events FOR DELETE TO spacium_runtime USING (false);

-- Global organization discovery exposes only the authenticated user's memberships.
CREATE POLICY membership_read ON organization_memberships FOR SELECT TO spacium_runtime
 USING (user_id=app_user_id() OR tenant_id=app_tenant_id());
CREATE POLICY organization_read ON organizations FOR SELECT TO spacium_runtime
 USING (id=app_tenant_id() OR created_by=app_user_id() OR EXISTS (
  SELECT 1 FROM organization_memberships m WHERE m.tenant_id=organizations.id AND m.user_id=app_user_id() AND m.active));
CREATE POLICY organization_insert ON organizations FOR INSERT TO spacium_runtime WITH CHECK(created_by=app_user_id());
CREATE POLICY organization_update ON organizations FOR UPDATE TO spacium_runtime USING(id=app_tenant_id()) WITH CHECK(id=app_tenant_id());
CREATE POLICY organization_delete ON organizations FOR DELETE TO spacium_runtime USING(false);
CREATE POLICY membership_insert ON organization_memberships FOR INSERT TO spacium_runtime WITH CHECK (
 tenant_id=app_tenant_id() OR (user_id=app_user_id() AND role='OWNER' AND active AND EXISTS (
 SELECT 1 FROM organizations o WHERE o.id=tenant_id AND o.created_by=app_user_id()) AND NOT EXISTS (
 SELECT 1 FROM organization_memberships m WHERE m.tenant_id=organization_memberships.tenant_id)));
CREATE POLICY membership_update ON organization_memberships FOR UPDATE TO spacium_runtime USING(tenant_id=app_tenant_id()) WITH CHECK(tenant_id=app_tenant_id());
CREATE POLICY membership_delete ON organization_memberships FOR DELETE TO spacium_runtime USING(tenant_id=app_tenant_id());

GRANT USAGE ON SCHEMA public TO spacium_runtime;
GRANT SELECT,INSERT ON users TO spacium_runtime;
GRANT SELECT,INSERT,UPDATE ON organizations TO spacium_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON organization_memberships,projects,library_items TO spacium_runtime;
GRANT SELECT,INSERT ON audit_events TO spacium_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON spring_session,spring_session_attributes TO spacium_runtime;
-- Runtime has no schema ownership, CREATE, TRUNCATE, policy or role administration privileges.
