CREATE TABLE furniture_assets (
 id UUID PRIMARY KEY,
 tenant_id UUID NOT NULL REFERENCES organizations(id),
 definition JSONB NOT NULL,
 version BIGINT NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL,
 UNIQUE(tenant_id,id)
);
CREATE INDEX furniture_assets_tenant_idx ON furniture_assets(tenant_id);
ALTER TABLE furniture_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE furniture_assets FORCE ROW LEVEL SECURITY;
CREATE POLICY furniture_read ON furniture_assets FOR SELECT TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL);
CREATE POLICY furniture_insert ON furniture_assets FOR INSERT TO spacium_runtime
 WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
CREATE POLICY furniture_update ON furniture_assets FOR UPDATE TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'))
 WITH CHECK(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
CREATE POLICY furniture_delete ON furniture_assets FOR DELETE TO spacium_runtime
 USING(tenant_id=app_tenant_id() AND app_membership_role(tenant_id) IN ('OWNER','ADMIN','EDITOR'));
GRANT SELECT,INSERT,UPDATE,DELETE ON furniture_assets TO spacium_runtime;
