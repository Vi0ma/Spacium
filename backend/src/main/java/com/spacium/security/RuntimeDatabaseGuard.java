package com.spacium.security;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.JdbcTemplate;
@Component
public class RuntimeDatabaseGuard {
    private final JdbcTemplate db;public RuntimeDatabaseGuard(JdbcTemplate db){this.db=db;}
    @EventListener(ApplicationReadyEvent.class) public void verify(){
        boolean unsafe=Boolean.TRUE.equals(db.queryForObject("SELECT rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR EXISTS(SELECT 1 FROM pg_tables WHERE schemaname='public' AND tableowner=current_user) OR EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid) FROM pg_roles WHERE rolname=current_user",Boolean.class));
        if(unsafe)throw new IllegalStateException("Runtime database role must not own tables or bypass row-level security");
    }
}
