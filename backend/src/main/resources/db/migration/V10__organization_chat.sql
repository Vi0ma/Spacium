CREATE TABLE organization_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES organizations(id),
    author_id uuid NOT NULL REFERENCES users(id),
    content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000 AND content ~ '[^[:space:]]'),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX organization_messages_history ON organization_messages (tenant_id, created_at DESC, id DESC);

ALTER TABLE organization_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_messages FORCE ROW LEVEL SECURITY;

CREATE POLICY message_read ON organization_messages FOR SELECT TO spacium_runtime
    USING (tenant_id = app_tenant_id() AND app_membership_role(tenant_id) IS NOT NULL);
CREATE POLICY message_send ON organization_messages FOR INSERT TO spacium_runtime
    WITH CHECK (tenant_id = app_tenant_id() AND author_id = app_user_id()
                AND app_membership_role(tenant_id) IS NOT NULL);

GRANT SELECT, INSERT (tenant_id, author_id, content) ON organization_messages TO spacium_runtime;
