CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE CHECK(email=lower(email)),
    display_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE organizations (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE organization_memberships (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES organizations(id),
    user_id UUID NOT NULL REFERENCES users(id),
    role VARCHAR(10) NOT NULL CHECK(role IN ('OWNER','ADMIN','EDITOR','VIEWER')),
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id,user_id)
);
CREATE INDEX memberships_user_idx ON organization_memberships(user_id,active);
INSERT INTO organizations(id,name) VALUES ('40000000-0000-4000-8000-000000000001','SPACIUM Demo — legacy workspace');
ALTER TABLE projects ADD COLUMN tenant_id UUID;
ALTER TABLE library_items ADD COLUMN tenant_id UUID;
UPDATE projects SET tenant_id='40000000-0000-4000-8000-000000000001';
UPDATE library_items SET tenant_id='40000000-0000-4000-8000-000000000001';
ALTER TABLE projects ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE library_items ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE projects ADD CONSTRAINT projects_organization_fk FOREIGN KEY(tenant_id) REFERENCES organizations(id);
ALTER TABLE library_items ADD CONSTRAINT library_organization_fk FOREIGN KEY(tenant_id) REFERENCES organizations(id);
ALTER TABLE projects ADD CONSTRAINT projects_tenant_id_unique UNIQUE(tenant_id,id);
ALTER TABLE library_items ADD CONSTRAINT library_tenant_id_unique UNIQUE(tenant_id,id);
CREATE INDEX projects_tenant_updated_idx ON projects(tenant_id,updated_at DESC);
CREATE INDEX library_tenant_idx ON library_items(tenant_id);
CREATE TABLE audit_events (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES organizations(id),
    actor_id UUID NOT NULL REFERENCES users(id),
    action VARCHAR(80) NOT NULL,
    subject_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id,id)
);
CREATE INDEX audit_tenant_created_idx ON audit_events(tenant_id,created_at DESC);

-- Spring Session persists authentication across a backend restart. Global identity infrastructure.
CREATE TABLE spring_session (
    primary_id CHAR(36) PRIMARY KEY,
    session_id CHAR(36) NOT NULL UNIQUE,
    creation_time BIGINT NOT NULL,
    last_access_time BIGINT NOT NULL,
    max_inactive_interval INT NOT NULL,
    expiry_time BIGINT NOT NULL,
    principal_name VARCHAR(100)
);
CREATE INDEX spring_session_expiry_idx ON spring_session(expiry_time);
CREATE INDEX spring_session_principal_idx ON spring_session(principal_name);
CREATE TABLE spring_session_attributes (
    session_primary_id CHAR(36) NOT NULL REFERENCES spring_session(primary_id) ON DELETE CASCADE,
    attribute_name VARCHAR(200) NOT NULL,
    attribute_bytes BYTEA NOT NULL,
    PRIMARY KEY(session_primary_id,attribute_name)
);
