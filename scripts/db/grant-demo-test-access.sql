\set ON_ERROR_STOP on
-- Explicit operator-only acceptance fixture. This does not claim ownership of legacy data.
INSERT INTO organization_memberships(id,tenant_id,user_id,role)
 SELECT gen_random_uuid(),'40000000-0000-4000-8000-000000000001',id,'ADMIN'
 FROM users WHERE email=lower(:'test_email')
 ON CONFLICT(tenant_id,user_id) DO UPDATE SET role=CASE WHEN organization_memberships.role='OWNER' THEN 'OWNER' ELSE 'ADMIN' END,active=true;
