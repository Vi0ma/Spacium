CREATE TABLE projects (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    scenario VARCHAR(30) NOT NULL CHECK (scenario IN ('TRUCK','PALLET','CONTAINER')),
    geometry JSONB NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX projects_updated_at_idx ON projects(updated_at DESC);
CREATE TABLE library_items (id UUID PRIMARY KEY, item JSONB NOT NULL);
