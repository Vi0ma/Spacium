\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE tbl text;
BEGIN
  IF current_user <> 'spacium_runtime' OR EXISTS(
      SELECT FROM pg_roles r WHERE r.rolname=current_user AND
        (r.rolsuper OR r.rolbypassrls OR r.rolcreatedb OR r.rolcreaterole OR
         EXISTS (SELECT FROM pg_auth_members m WHERE m.member=r.oid)))
      OR EXISTS (SELECT FROM pg_tables WHERE tableowner=current_user)
      OR has_schema_privilege(current_user,'public','CREATE')
      OR has_table_privilege(current_user,'public.flyway_schema_history','UPDATE') THEN
      RAISE EXCEPTION 'Unsafe runtime permissions';
  END IF;
  FOREACH tbl IN ARRAY ARRAY['organizations','organization_memberships','projects','library_items',
      'shape_templates','furniture_assets','audit_events','organization_messages'] LOOP
    IF NOT EXISTS(SELECT FROM pg_class WHERE oid=to_regclass('public.' || tbl)
             AND relrowsecurity AND relforcerowsecurity) THEN
       RAISE EXCEPTION 'Missing FORCE RLS on %',tbl;
    END IF;
  END LOOP;
  IF EXISTS(SELECT FROM organization_messages) OR EXISTS(SELECT FROM projects)
     OR EXISTS(SELECT FROM furniture_assets) THEN
     RAISE EXCEPTION 'Rows visible without tenant identity';
  END IF;
  IF has_table_privilege(current_user,'organization_messages','UPDATE')
     OR has_table_privilege(current_user,'organization_messages','DELETE') THEN
     RAISE EXCEPTION 'Chat is not append-only';
  END IF;
  PERFORM 1 FROM users LIMIT 0;
  PERFORM 1 FROM spring_session LIMIT 0;
  PERFORM 1 FROM spring_session_attributes LIMIT 0;
END $$;
ROLLBACK;
