\set ON_ERROR_STOP on
BEGIN;
SELECT id FROM organizations WHERE id='40000000-0000-4000-8000-000000000001' FOR UPDATE;
SELECT EXISTS(SELECT 1 FROM users WHERE email=lower(:'owner_email')) AS account_exists \gset
\if :account_exists
\else
\echo Register this account before assigning the Demo organization.
ROLLBACK;
\quit 1
\endif
SELECT EXISTS(SELECT 1 FROM organization_memberships m JOIN users u ON u.id=m.user_id
 WHERE m.tenant_id='40000000-0000-4000-8000-000000000001' AND m.role='OWNER' AND m.active AND u.email<>lower(:'owner_email')) AS already_claimed \gset
\if :already_claimed
\echo Demo already has an owner. An existing owner must manage further access through the application.
ROLLBACK;
\quit 1
\endif
INSERT INTO organization_memberships(id,tenant_id,user_id,role)
 SELECT gen_random_uuid(),'40000000-0000-4000-8000-000000000001',id,'OWNER' FROM users WHERE email=lower(:'owner_email')
 ON CONFLICT(tenant_id,user_id) DO UPDATE SET role='OWNER',active=true;
UPDATE organizations SET created_by=(SELECT id FROM users WHERE email=lower(:'owner_email'))
 WHERE id='40000000-0000-4000-8000-000000000001' AND created_by IS NULL;
COMMIT;
