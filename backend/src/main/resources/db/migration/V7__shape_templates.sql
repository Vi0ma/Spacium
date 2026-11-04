CREATE TABLE shape_templates (
 id UUID PRIMARY KEY,
 tenant_id UUID NOT NULL REFERENCES organizations(id),
 definition JSONB NOT NULL,
 version BIGINT NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL,
 UNIQUE(tenant_id,id)
);
CREATE INDEX shape_templates_tenant_idx ON shape_templates(tenant_id);
ALTER TABLE shape_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE shape_templates FORCE ROW LEVEL SECURITY;
CREATE POLICY shape_read ON shape_templates FOR SELECT TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL);
CREATE POLICY shape_insert ON shape_templates FOR INSERT TO spacium_runtime
 WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
CREATE POLICY shape_update ON shape_templates FOR UPDATE TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'))
 WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
CREATE POLICY shape_delete ON shape_templates FOR DELETE TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
GRANT SELECT,INSERT,UPDATE,DELETE ON shape_templates TO spacium_runtime;
