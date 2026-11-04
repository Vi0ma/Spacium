\set ON_ERROR_STOP on
UPDATE organization_memberships m SET active=false FROM users u
 WHERE u.id=m.user_id AND u.email=lower(:'test_email')
 AND m.tenant_id='40000000-0000-4000-8000-000000000001' AND m.role='ADMIN';
