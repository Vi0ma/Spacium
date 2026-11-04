-- Narrow control-plane delegation: FORCE RLS still applies. Only the migration owner may
-- read membership rows globally, through the fixed boolean/role lookup below. Runtime is
-- not a member of the migration role and cannot alter the function or policies.
CREATE POLICY membership_migration_read ON organization_memberships FOR SELECT TO spacium_migrator USING(true);
CREATE FUNCTION app_membership_role(organization UUID) RETURNS TEXT
 LANGUAGE SQL STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT m.role FROM public.organization_memberships m
 WHERE m.tenant_id=organization AND m.user_id=public.app_user_id() AND m.active
$$;
REVOKE ALL ON FUNCTION app_membership_role(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_membership_role(UUID) TO spacium_runtime;

ALTER POLICY project_read ON projects USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL);
ALTER POLICY project_insert ON projects WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY project_update ON projects USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR')) WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY project_delete ON projects USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY library_read ON library_items USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL);
ALTER POLICY library_insert ON library_items WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY library_update ON library_items USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR')) WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY library_delete ON library_items USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY audit_read ON audit_events USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN'));
ALTER POLICY audit_insert ON audit_events WITH CHECK(tenant_id=app_tenant_id() AND actor_id=app_user_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
ALTER POLICY membership_read ON organization_memberships USING(user_id=app_user_id() OR (tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL));
ALTER POLICY organization_read ON organizations USING(created_by=app_user_id() OR app_membership_role(id) IS NOT NULL);
ALTER POLICY organization_update ON organizations USING(id=app_tenant_id() AND app_membership_role(id) IN ('OWNER','ADMIN')) WITH CHECK(id=app_tenant_id() AND app_membership_role(id) IN ('OWNER','ADMIN'));
ALTER POLICY membership_insert ON organization_memberships WITH CHECK (
 (tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN') AND (role<>'OWNER' OR app_membership_role(tenant_id)='OWNER'))
 OR (user_id=app_user_id() AND role='OWNER' AND active AND EXISTS (
 SELECT 1 FROM organizations o WHERE o.id=organization_memberships.tenant_id AND o.created_by=app_user_id())
 AND app_membership_role(tenant_id) IS NULL AND NOT EXISTS(SELECT 1 FROM organization_memberships m WHERE m.tenant_id=organization_memberships.tenant_id)));
ALTER POLICY membership_update ON organization_memberships
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN') AND (role<>'OWNER' OR app_membership_role(tenant_id)='OWNER'))
 WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN') AND (role<>'OWNER' OR app_membership_role(tenant_id)='OWNER'));
ALTER POLICY membership_delete ON organization_memberships USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN') AND (role<>'OWNER' OR app_membership_role(tenant_id)='OWNER'));
