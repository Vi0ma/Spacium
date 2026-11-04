-- Additive project type; geometry remains in the tenant-isolated JSONB aggregate.
ALTER TABLE projects DROP CONSTRAINT projects_scenario_check;
ALTER TABLE projects ADD CONSTRAINT projects_scenario_check CHECK (scenario IN ('TRUCK','PALLET','CONTAINER','CUSTOM'));
