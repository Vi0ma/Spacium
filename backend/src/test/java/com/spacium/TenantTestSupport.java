package com.spacium;
import com.spacium.security.AppPrincipal;
import com.spacium.tenant.TenantFilter;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import java.sql.*;
import java.util.UUID;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
abstract class TenantTestSupport {
    static final UUID DEMO=UUID.fromString("40000000-0000-4000-8000-000000000001");
    static final UUID OWNER=UUID.fromString("50000000-0000-4000-8000-000000000001");
    @Autowired WebApplicationContext web;@Autowired PasswordEncoder passwords;
    protected MockMvc mvc;
    static Connection admin() throws SQLException {return DriverManager.getConnection(System.getenv("TEST_ADMIN_URL"),System.getenv("TEST_ADMIN_USER"),System.getenv("TEST_ADMIN_PASSWORD"));}
    @BeforeEach void authorizedLegacyFixture() throws Exception {
        try(var c=admin()){
            try(var s=c.prepareStatement("INSERT INTO users(id,email,display_name,password_hash) VALUES (?,'legacy-test@example.test','Legacy tests',?) ON CONFLICT(id) DO NOTHING")){s.setObject(1,OWNER);s.setString(2,passwords.encode("Legacy-test-password-123"));s.executeUpdate();}
            try(var s=c.prepareStatement("INSERT INTO organization_memberships(id,tenant_id,user_id,role) VALUES (?,?,?,'OWNER') ON CONFLICT(tenant_id,user_id) DO UPDATE SET role='OWNER',active=true")){s.setObject(1,UUID.randomUUID());s.setObject(2,DEMO);s.setObject(3,OWNER);s.executeUpdate();}
        }
        var principal=new AppPrincipal(OWNER,"legacy-test@example.test","Legacy tests","");
        mvc=MockMvcBuilders.webAppContextSetup(web).apply(springSecurity()).defaultRequest(get("/").with(user(principal)).with(csrf()).sessionAttr(TenantFilter.ACTIVE_ORG,DEMO.toString())).build();
    }
}
