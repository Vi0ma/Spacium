package com.spacium;
import com.fasterxml.jackson.databind.*;
import com.spacium.security.AppPrincipal;
import com.spacium.tenant.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import jakarta.persistence.*;
import javax.sql.DataSource;
import java.sql.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

@SpringBootTest @ActiveProfiles("test") @AutoConfigureMockMvc
class SaasSecurityTest {
    @Autowired MockMvc mvc;@Autowired ObjectMapper json;@Autowired PasswordEncoder encoder;
    @Autowired DataSource ds;@Autowired PlatformTransactionManager tx;@Autowired JdbcTemplate jdbc;
    @PersistenceContext EntityManager em;
    UUID a,b,editor,viewer,orgA,orgB;String emailA;
    AppPrincipal principal(UUID id){return new AppPrincipal(id,id+"@example.test","Security test","");}
    @BeforeEach void fixture() throws Exception {
        a=UUID.randomUUID();b=UUID.randomUUID();editor=UUID.randomUUID();viewer=UUID.randomUUID();orgA=UUID.randomUUID();orgB=UUID.randomUUID();emailA=a+"@example.test";
        try(var c=TenantTestSupport.admin()){
            for(UUID id:List.of(a,b,editor,viewer))try(var s=c.prepareStatement("INSERT INTO users(id,email,display_name,password_hash) VALUES (?,?,?,?)")){s.setObject(1,id);s.setString(2,id+"@example.test");s.setString(3,"Security test");s.setString(4,encoder.encode("Security-test-password-123"));s.executeUpdate();}
            for(UUID id:List.of(orgA,orgB))try(var s=c.prepareStatement("INSERT INTO organizations(id,name,created_by) VALUES (?,?,?)")){s.setObject(1,id);s.setString(2,"Security test "+id);s.setObject(3,id.equals(orgA)?a:b);s.executeUpdate();}
            member(c,a,orgA,"OWNER");member(c,b,orgB,"OWNER");member(c,editor,orgA,"EDITOR");member(c,viewer,orgA,"VIEWER");
        }
    }
    void member(Connection c,UUID user,UUID org,String role)throws Exception{try(var s=c.prepareStatement("INSERT INTO organization_memberships(id,tenant_id,user_id,role) VALUES (?,?,?,?)")){s.setObject(1,UUID.randomUUID());s.setObject(2,org);s.setObject(3,user);s.setString(4,role);s.executeUpdate();}}
    ResultActions perform(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,UUID user,UUID org)throws Exception{return mvc.perform(request.with(user(principal(user))).with(csrf()).header("X-Organization-ID",org.toString()));}
    private static final String CHAT = "/api/organizations/current/chat/messages";

    private ResultActions sendChat(UUID user, UUID org, String text) throws Exception {
        return perform(post(CHAT).contentType("application/json")
            .content(json.writeValueAsString(Map.of("content",text))),user,org);
    }

    @Test void memberChatIsChronologicalAndScoped() throws Exception {
        sendChat(a,orgA,"first").andExpect(status().isCreated());
        var second = sendChat(viewer,orgA,"<b>plain text</b>").andExpect(status().isCreated())
            .andExpect(jsonPath("$.authorId").value(viewer.toString()))
            .andExpect(jsonPath("$.createdAt").exists()).andReturn();
        sendChat(editor,orgA,"last").andExpect(status().isCreated());
        perform(get(CHAT).param("limit","2"),viewer,orgA)
            .andExpect(jsonPath("$.messages.length()").value(2))
            .andExpect(jsonPath("$.messages[0].content").value("<b>plain text</b>"))
            .andExpect(jsonPath("$.messages[1].content").value("last"))
            .andExpect(jsonPath("$.hasOlder").value(true));
        String cursor = json.readTree(second.getResponse().getContentAsString()).get("id").asText();
        perform(get(CHAT).param("before",cursor),editor,orgA)
            .andExpect(jsonPath("$.messages[0].content").value("first"))
            .andExpect(jsonPath("$.hasOlder").value(false));
        perform(get(CHAT),b,orgB).andExpect(jsonPath("$.messages").isEmpty());
        perform(get(CHAT),b,orgA).andExpect(status().isForbidden());
        sendChat(b,orgA,"wrong organization").andExpect(status().isForbidden());
        perform(patch("/api/organizations/current/members/"+viewer).contentType("application/json")
            .content("{\"role\":\"VIEWER\",\"active\":false}"),a,orgA).andExpect(status().isNoContent());
        perform(get(CHAT),viewer,orgA).andExpect(status().isForbidden());
        sendChat(viewer,orgA,"inactive").andExpect(status().isForbidden());
    }

    @Test void chatRequiresSessionCsrfAndValidPayload() throws Exception {
        mvc.perform(get(CHAT)).andExpect(status().isUnauthorized());
        mvc.perform(post(CHAT).with(user(principal(a))).header("X-Organization-ID",orgA)
            .contentType("application/json").content("{\"content\":\"message\"}")).andExpect(status().isForbidden());
        for (String text : List.of(" ","x".repeat(2001),String.valueOf((char)0)))
            sendChat(a,orgA,text).andExpect(status().isBadRequest());
        for (String body : List.of("{}","{\"content\":42}","{\"content\":\"hi\",\"authorId\":\"spoof\"}"))
            perform(post(CHAT).contentType("application/json").content(body),a,orgA).andExpect(status().isBadRequest());
        perform(get(CHAT).param("limit","51"),a,orgA).andExpect(status().isBadRequest());
    }

    @Test void runtimeSqlCannotCrossChatBoundaryOrImpersonate() throws Exception {
        sendChat(a,orgA,"private").andExpect(status().isCreated());
        try(var c=ds.getConnection()) {
            c.setAutoCommit(false);
            for (UUID tenant : List.of(orgB,orgA)) {
                setIdentity(c,b.toString(),tenant.toString());
                try(var rows=c.createStatement().executeQuery("SELECT count(*) FROM organization_messages")) {
                    rows.next();
                    assertThat(rows.getInt(1)).isZero();
                }
                c.rollback();
            }
            for (UUID author : List.of(a,b)) {
                setIdentity(c,author.equals(a)?viewer.toString():b.toString(),orgA.toString());
                try(var stmt=c.prepareStatement("INSERT INTO organization_messages(tenant_id,author_id,content) VALUES (?,?,'bad')")) {
                    stmt.setObject(1,orgA);
                    stmt.setObject(2,author);
                    assertThatThrownBy(stmt::executeUpdate).isInstanceOf(SQLException.class).hasMessageContaining("row-level security");
                }
                c.rollback();
            }
        }
    }

    String projectBody(){return "{\"name\":\"Private plan\",\"scenario\":\"TRUCK\",\"space\":{\"size\":{\"width\":1000,\"height\":1000,\"depth\":1000},\"maxWeightGrams\":10000},\"objects\":[],\"version\":0}";}
    String create(UUID user,UUID org)throws Exception{return json.readTree(perform(post("/api/projects").contentType("application/json").content(projectBody()),user,org).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();}
    @Test void foreignUuidReadWriteDeleteAndDuplicateAllFail()throws Exception{
        String id=create(a,orgA);perform(get("/api/projects/"+id),a,orgA).andExpect(status().isOk());
        perform(get("/api/projects/"+id),b,orgB).andExpect(status().isNotFound());
        perform(put("/api/projects/"+id).contentType("application/json").content(projectBody()),b,orgB).andExpect(status().isNotFound());
        perform(delete("/api/projects/"+id),b,orgB).andExpect(status().isNotFound());
        perform(post("/api/projects/"+id+"/duplicate"),b,orgB).andExpect(status().isNotFound());
    }
    @Test void privateLibrariesAreIsolated()throws Exception{
        String body="{\"name\":\"Private carton\",\"sku\":\"PRIVATE\",\"size\":{\"width\":100,\"height\":100,\"depth\":100},\"weightGrams\":10,\"quantity\":1,\"category\":\"Private\",\"allowedOrientations\":[\"XYZ\"],\"stackable\":true,\"fragile\":false}";
        var added=perform(post("/api/library").contentType("application/json").content(body),a,orgA).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        assertThat(perform(get("/api/library"),b,orgB).andReturn().getResponse().getContentAsString()).doesNotContain("PRIVATE");
        assertThat(perform(get("/api/library"),a,orgA).andReturn().getResponse().getContentAsString()).contains(json.readTree(added).get("id").asText());
    }
    @Test void viewerCannotModifyOrOptimize()throws Exception{
        String id=create(a,orgA);perform(get("/api/projects/"+id),viewer,orgA).andExpect(status().isOk());
        perform(post("/api/projects").contentType("application/json").content(projectBody()),viewer,orgA).andExpect(status().isForbidden());
        perform(put("/api/projects/"+id).contentType("application/json").content(projectBody()),viewer,orgA).andExpect(status().isForbidden());
        perform(delete("/api/projects/"+id),viewer,orgA).andExpect(status().isForbidden());
        var body=json.readTree(projectBody());((com.fasterxml.jackson.databind.node.ObjectNode)body).remove(List.of("name","version"));
        perform(post("/api/optimizations/preview").contentType("application/json").content(body.toString()),viewer,orgA).andExpect(status().isForbidden());
        perform(post("/api/optimizations/previews").contentType("application/json").content(body.toString()),viewer,orgA).andExpect(status().isForbidden());
    }

    @Test void pluralPreviewRequiresAnAuthenticatedSessionValidCsrfAndEditingMembership() throws Exception {
        String path = "/api/optimizations/previews";
        byte[] body = json.writeValueAsBytes(OptimizationApiTest.threeLayouts());
        mvc.perform(post(path).with(csrf()).contentType("application/json").content(body))
            .andExpect(status().isUnauthorized());
        perform(post(path).contentType("application/json").content(body),b,orgA).andExpect(status().isForbidden());
        perform(post(path).contentType("application/json").content(body),editor,orgA).andExpect(status().isOk());

        var login = mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
            .content(json.writeValueAsBytes(Map.of("email",emailA,"password","Security-test-password-123"))))
            .andExpect(status().isOk()).andReturn();
        var cookie = login.getResponse().getCookie("SPACIUM_SESSION");
        assertThat(cookie).isNotNull();
        mvc.perform(post(path).cookie(cookie).header("X-Organization-ID",orgA)
            .contentType("application/json").content(body)).andExpect(status().isForbidden());
        var token = json.readTree(mvc.perform(get("/api/auth/csrf").cookie(cookie))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
        String header = token.path("headerName").asText();
        mvc.perform(post(path).cookie(cookie).header("X-Organization-ID",orgA).header(header,"invalid")
            .contentType("application/json").content(body)).andExpect(status().isForbidden());
        mvc.perform(post(path).cookie(cookie).header("X-Organization-ID",orgA).header(header,token.path("token").asText())
            .contentType("application/json").content(body)).andExpect(status().isOk());
    }
    @Test void editorCannotManageMembersOwnerCanAndFinalOwnerIsProtected()throws Exception{
        String add="{\"email\":\""+b+"@example.test\",\"role\":\"VIEWER\"}";
        perform(post("/api/organizations/current/members").contentType("application/json").content(add),editor,orgA).andExpect(status().isForbidden());
        perform(post("/api/organizations/current/members").contentType("application/json").content(add),a,orgA).andExpect(status().isCreated());
        perform(patch("/api/organizations/current/members/"+b).contentType("application/json").content("{\"role\":\"EDITOR\",\"active\":true}"),a,orgA).andExpect(status().isNoContent());
        perform(patch("/api/organizations/current/members/"+a).contentType("application/json").content("{\"role\":\"VIEWER\",\"active\":true}"),a,orgA).andExpect(status().isConflict());
        perform(get("/api/organizations/current/audit"),editor,orgA).andExpect(status().isForbidden());
    }
    @Test void organizationHeadersAndBodyCannotForgeMembership()throws Exception{
        String id=create(a,orgA);perform(get("/api/projects/"+id),b,orgA).andExpect(status().isForbidden());
        perform(post("/api/organizations/"+orgA+"/select"),b,orgB).andExpect(status().isForbidden());
        perform(post("/api/projects").contentType("application/json").content(projectBody().replace("\"name\"","\"tenantId\":\""+orgB+"\",\"name\"")),a,orgA).andExpect(status().isBadRequest());
        perform(get("/api/projects/"+id).param("tenant_id",orgB.toString()),a,orgA).andExpect(status().isOk());
    }
    @Test void noActiveOrganizationAndNoAuthenticationAreRejected()throws Exception{
        mvc.perform(get("/api/projects")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/projects").with(user(principal(a)))).andExpect(status().isForbidden());
        perform(get("/api/projects"),a,UUID.randomUUID()).andExpect(status().isForbidden());
    }
    @Test void dualMembershipUsesSelectedRoleAndDoesNotShareProjects()throws Exception{
        try(var c=TenantTestSupport.admin()){member(c,a,orgB,"VIEWER");}
        String privateA=create(a,orgA);create(b,orgB);
        perform(post("/api/organizations/"+orgB+"/select"),a,orgA).andExpect(status().isNoContent());
        assertThat(perform(get("/api/projects"),a,orgB).andReturn().getResponse().getContentAsString()).doesNotContain(privateA);
        perform(post("/api/projects").contentType("application/json").content(projectBody()),a,orgB).andExpect(status().isForbidden());
        perform(get("/api/projects/"+privateA),a,orgA).andExpect(status().isOk());
    }
    @Test void runtimeSqlPoliciesDenyCrossTenantReadsAndWrites()throws Exception{
        create(a,orgA);String foreignId=create(b,orgB);
        try(var c=ds.getConnection()){c.setAutoCommit(false);setIdentity(c,a.toString(),orgA.toString());
            try(var s=c.prepareStatement("SELECT count(*) FROM projects WHERE tenant_id=?")){s.setObject(1,orgB);try(var r=s.executeQuery()){r.next();assertThat(r.getInt(1)).isZero();}}
            try(var s=c.prepareStatement("DELETE FROM projects WHERE id=?")){s.setObject(1,UUID.fromString(foreignId));assertThat(s.executeUpdate()).isZero();}
            try(var s=c.prepareStatement("UPDATE projects SET name='Forbidden' WHERE id=?")){s.setObject(1,UUID.fromString(foreignId));assertThat(s.executeUpdate()).isZero();}
            assertThatThrownBy(()->{try(var s=c.prepareStatement("UPDATE projects SET tenant_id=? WHERE tenant_id=?")){s.setObject(1,orgB);s.setObject(2,orgA);s.executeUpdate();}}).isInstanceOf(SQLException.class);c.rollback();
            setIdentity(c,a.toString(),orgA.toString());
            assertThatThrownBy(()->{try(var s=c.prepareStatement("INSERT INTO projects(id,tenant_id,name,scenario,geometry,version,created_at,updated_at) VALUES (?,?,'Forbidden','TRUCK','{}',0,now(),now())")){s.setObject(1,UUID.randomUUID());s.setObject(2,orgB);s.executeUpdate();}}).isInstanceOf(SQLException.class);c.rollback();
        }
    }
    @Test void missingInvalidAndReusedConnectionSettingsFailClosed()throws Exception{
        create(a,orgA);
        for(String tenant:List.of("", "not-a-uuid",orgA.toString(),orgB.toString(),""))try(var c=ds.getConnection()){
            c.setAutoCommit(false);setIdentity(c,a.toString(),tenant);
            try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM projects")){r.next();if(!tenant.equals(orgA.toString()))assertThat(r.getInt(1)).isZero();else assertThat(r.getInt(1)).isPositive();}
            c.commit();c.setAutoCommit(true);
            try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM projects")){r.next();assertThat(r.getInt(1)).isZero();}
        }
    }
    @Test void jpaAndJdbcUseSameTransactionConnectionAndContextIsNotInherited()throws Exception{
        TenantContext.set(new TenantContext.Identity(a,orgA,TenantContext.Role.OWNER));
        try{new TransactionTemplate(tx).execute(status->{
            var nativeTenant=em.createNativeQuery("SELECT current_setting('app.tenant_id',true)").getSingleResult();assertThat(nativeTenant).isEqualTo(orgA.toString());
            Number jpa=(Number)em.createNativeQuery("SELECT pg_backend_pid()").getSingleResult();assertThat(jpa.intValue()).isEqualTo(jdbc.queryForObject("SELECT pg_backend_pid()",Integer.class));return null;
        });
        final TenantContext.Identity[] child={null};Thread t=new Thread(()->child[0]=TenantContext.current());t.start();t.join();assertThat(child[0]).isNull();
        }finally{TenantContext.clear();}
        new TransactionTemplate(tx).execute(status->{assertThat(jdbc.queryForObject("SELECT count(*) FROM projects",Integer.class)).isZero();return null;});
    }
    @Test void runtimeRoleCannotOwnTablesBypassRlsOrBecomeMigrator()throws Exception{
        assertThat(jdbc.queryForObject("SELECT rolsuper OR rolbypassrls OR rolcreaterole FROM pg_roles WHERE rolname=current_user",Boolean.class)).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tableowner=current_user",Integer.class)).isZero();
        try(var c=ds.getConnection()){assertThatThrownBy(()->c.createStatement().execute("SET ROLE spacium_migrator")).isInstanceOf(SQLException.class);}
    }
    @Test void legacyDemoSeedSurvivesWithExplicitTenant()throws Exception{
        try(var c=TenantTestSupport.admin();var s=c.createStatement();var r=s.executeQuery("SELECT tenant_id,geometry->'objects' FROM projects WHERE id='30000000-0000-4000-8000-000000000001'")){
            assertThat(r.next()).isTrue();assertThat(r.getObject(1,UUID.class)).isEqualTo(TenantTestSupport.DEMO);assertThat(json.readTree(r.getString(2))).hasSize(12);
        }
    }
    @Test void registrationLoginCookieCsrfAndPersistedSessionWork()throws Exception{
        String email=UUID.randomUUID()+"@example.test",password="Secure-registration-password-123";
        mvc.perform(post("/api/auth/register").contentType("application/json").content("{}")).andExpect(status().isForbidden());
        var registration=mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json").content(json.writeValueAsString(Map.of("email",email,"displayName","Registered","password",password)))).andExpect(status().isCreated()).andReturn();
        var session=json.readTree(registration.getResponse().getContentAsString());assertThat(session.get("organizations")).hasSize(1);
        var cookie=registration.getResponse().getCookie("SPACIUM_SESSION");assertThat(cookie).isNotNull();assertThat(cookie.isHttpOnly()).isTrue();
        mvc.perform(get("/api/auth/me").cookie(cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.email").value(email));
        mvc.perform(post("/api/projects").cookie(cookie).contentType("application/json").content(projectBody())).andExpect(status().isForbidden());
        assertThat(jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email)).startsWith("$2").isNotEqualTo(password);
        mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json").content(json.writeValueAsString(Map.of("email",email,"password","Wrong-password-123")))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/logout").cookie(cookie).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").cookie(cookie)).andExpect(status().isUnauthorized());
    }
    @Test void revokedMembershipIsRecheckedOnNextRequest()throws Exception{
        perform(get("/api/projects"),viewer,orgA).andExpect(status().isOk());
        perform(patch("/api/organizations/current/members/"+viewer).contentType("application/json").content("{\"role\":\"VIEWER\",\"active\":false}"),a,orgA).andExpect(status().isNoContent());
        perform(get("/api/projects"),viewer,orgA).andExpect(status().isForbidden());
        assertThat(TenantContext.current()).isNull();
    }
    @Test void rlsAlsoRejectsForgedTenantSettingsAndViewerSqlWrites()throws Exception{
        create(a,orgA);create(b,orgB);
        try(var c=ds.getConnection()){
            c.setAutoCommit(false);setIdentity(c,a.toString(),orgB.toString());
            try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM projects")){r.next();assertThat(r.getInt(1)).isZero();}c.rollback();
            setIdentity(c,viewer.toString(),orgA.toString());
            assertThatThrownBy(()->c.createStatement().executeUpdate("INSERT INTO library_items(id,tenant_id,item) VALUES (gen_random_uuid(),app_tenant_id(),'{}')")).isInstanceOf(SQLException.class);c.rollback();
        }
    }
    @Test void everyOwnedTableHasForcedRlsAndFourOperationPolicies(){
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pg_class WHERE relname IN ('projects','library_items','audit_events','organizations','organization_memberships','shape_templates','furniture_assets') AND relnamespace='public'::regnamespace AND relrowsecurity AND relforcerowsecurity",Integer.class)).isEqualTo(7);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pg_policies WHERE tablename IN ('projects','library_items','audit_events','organizations','organization_memberships','shape_templates','furniture_assets') AND roles @> ARRAY['spacium_runtime']::name[]",Integer.class)).isEqualTo(28);
    }
    @Test void ownerMayLeaveWhenAnotherActiveOwnerRemainsAndAuditIsAtomic()throws Exception{
        perform(post("/api/organizations/current/members").contentType("application/json").content("{\"email\":\""+b+"@example.test\",\"role\":\"OWNER\"}"),a,orgA).andExpect(status().isCreated());
        perform(patch("/api/organizations/current/members/"+a).contentType("application/json").content("{\"role\":\"VIEWER\",\"active\":false}"),a,orgA).andExpect(status().isNoContent());
        perform(get("/api/projects"),a,orgA).andExpect(status().isForbidden());
        assertThat(perform(get("/api/organizations/current/audit"),b,orgA).andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).contains("MEMBER_CHANGED");
    }
    @Test void optimizedGeometryCannotBeRetrievedByAnotherOrganization()throws Exception{
        String id=create(a,orgA);
        var result=perform(post("/api/optimizations/preview").contentType("application/json").content("{\"scenario\":\"TRUCK\",\"space\":{\"size\":{\"width\":1000,\"height\":1000,\"depth\":1000},\"maxWeightGrams\":10000},\"objects\":[]}"),a,orgA).andExpect(status().isOk()).andReturn();
        assertThat(json.readTree(result.getResponse().getContentAsString()).at("/validation/valid").asBoolean()).isTrue();
        perform(put("/api/projects/"+id).contentType("application/json").content(projectBody()),a,orgA).andExpect(status().isOk());
        perform(get("/api/projects/"+id),b,orgB).andExpect(status().isNotFound());
        perform(post("/api/optimizations/preview").contentType("application/json").content("{\"scenario\":\"TRUCK\",\"space\":{\"size\":{\"width\":1000,\"height\":1000,\"depth\":1000},\"maxWeightGrams\":10000},\"objects\":[],\"projectId\":\""+id+"\"}"),b,orgB).andExpect(status().isBadRequest());
    }
    private void setIdentity(Connection c,String user,String tenant)throws SQLException{try(var s=c.prepareStatement("SELECT set_config('app.user_id',?,true),set_config('app.tenant_id',?,true)")){s.setString(1,user);s.setString(2,tenant);s.execute();}}
}

