package com.spacium;
import com.fasterxml.jackson.databind.*;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.shapes.ShapeTemplates.*;
import com.spacium.project.api.ProjectDtos;
import com.spacium.security.AppPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import javax.sql.DataSource;
import java.sql.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

@SpringBootTest @ActiveProfiles("test") @AutoConfigureMockMvc
class ShapeApiTest extends TenantTestSupport {
    @Autowired ObjectMapper json;@Autowired DataSource ds;
    Template template(Definition shape){return new Template("Private shape","CUSTOM","Shape notes",shape,new Appearance("#238a91",Finish.MATTE),1000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false);}
    JsonNode create(Template t)throws Exception{return json.readTree(mvc.perform(post("/api/shapes").contentType("application/json").content(json.writeValueAsBytes(new Write(t,0)))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());}
    @Test void shapesCreateLoadUpdateDuplicateDeleteAndVersions()throws Exception{
        for(Definition shape:List.of(new BoxShape(600,400,300),new Cylinder(200,500,32),new Prism(List.of(new Vertex(0,0),new Vertex(600,0),new Vertex(0,400)),300,true),new ExtrudedPolygon(List.of(new Vertex(0,0),new Vertex(800,0),new Vertex(800,200),new Vertex(200,200),new Vertex(200,800),new Vertex(0,800)),400,true))){
            var t=template(shape);var made=create(t);String path="/api/shapes/"+made.get("id").asText();
            mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.template.sku").value("CUSTOM"));
            mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write(t,0)))).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
            mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write(t,0)))).andExpect(status().isConflict());
            mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.template.description").value("Shape notes"));
            mvc.perform(delete(path).param("version","0")).andExpect(status().isConflict());mvc.perform(delete(path).param("version","1")).andExpect(status().isNoContent());mvc.perform(get(path)).andExpect(status().isNotFound());
        }
    }
    @Test void rejectsMalformedAndInvalidGeometries()throws Exception{
        mvc.perform(post("/api/shapes").contentType("application/json").content(json.writeValueAsBytes(new Write(template(new Cylinder(-1,500,32)),0)))).andExpect(status().isUnprocessableEntity());
        var crossed=new ExtrudedPolygon(List.of(new Vertex(0,0),new Vertex(100,100),new Vertex(0,100),new Vertex(100,0)),300,true);
        mvc.perform(post("/api/shapes").contentType("application/json").content(json.writeValueAsBytes(new Write(template(crossed),0)))).andExpect(status().isUnprocessableEntity());
        String invalid=json.writeValueAsString(new Write(template(new Cylinder(100,500,32)),0)).replace("CYLINDER","SPHERE");
        mvc.perform(post("/api/shapes").contentType("application/json").content(invalid)).andExpect(status().isBadRequest());
        String fractional=json.writeValueAsString(new Write(template(new Cylinder(100,500,32)),0)).replace("\"radius\":100","\"radius\":100.5");
        mvc.perform(post("/api/shapes").contentType("application/json").content(fractional)).andExpect(status().isBadRequest());
    }
    @Test void customProjectSnapshotsPersistAndDuplicateAndPackingAcceptsThem()throws Exception{
        var geometry=new Cylinder(200,500,32);var object=new Box(UUID.randomUUID(),"Individual cylinder","CUSTOM",ShapeGeometry.bounds(geometry),1000,Set.of(Orientation.XYZ),false,false,Orientation.XYZ,new Position(100,0,200),false,false,"CYL-1","Instance notes",geometry,new Appearance("#238a91",Finish.GLOSS));
        var data=new ProjectDtos.Write("Custom project","TRUCK",new Space(new Size(3000,2000,3000),100000),List.of(object),0);
        var made=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(data))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());String path="/api/projects/"+made.get("id").asText();
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.objects[0].geometry.radius").value(200)).andExpect(jsonPath("$.objects[0].instanceReference").value("CYL-1"));
        mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.objects[0].geometry.type").value("CYLINDER"));
        for(var b:List.of(object,object.asUnplaced())){
            var request=new com.spacium.optimization.api.OptimizationController.Request("TRUCK",data.space(),List.of(b),null);
            mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(request))).andExpect(status().isOk()).andExpect(jsonPath("$.validation.valid").value(true));
        }
        var floating=object.at(new Position(100,100,200),Orientation.XYZ);
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new ProjectDtos.Write(data.name(),data.scenario(),data.space(),List.of(floating),0)))).andExpect(status().isUnprocessableEntity());
        var locked=new Box(object.id(),object.name(),object.sku(),object.size(),object.weightGrams(),object.allowedOrientations(),false,false,object.orientation(),object.position(),true,false,object.instanceReference(),object.description(),object.geometry(),object.appearance());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new ProjectDtos.Write(data.name(),data.scenario(),data.space(),List.of(locked),0)))).andExpect(status().isOk());
        var changed=new Box(locked.id(),locked.name(),locked.sku(),locked.size(),locked.weightGrams(),locked.allowedOrientations(),false,false,locked.orientation(),locked.position(),true,false,locked.instanceReference(),locked.description(),new Cylinder(200,500,64),locked.appearance());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new ProjectDtos.Write(data.name(),data.scenario(),data.space(),List.of(changed),1)))).andExpect(status().isUnprocessableEntity());
    }
    UUID otherOrganization()throws Exception{
        UUID org=UUID.randomUUID();try(var c=admin()){
            try(var s=c.prepareStatement("INSERT INTO organizations(id,name,created_by) VALUES (?,'Shape foreign',?)")){s.setObject(1,org);s.setObject(2,OWNER);s.executeUpdate();}
            try(var s=c.prepareStatement("INSERT INTO organization_memberships(id,tenant_id,user_id,role) VALUES (?,?,?,'OWNER')")){s.setObject(1,UUID.randomUUID());s.setObject(2,org);s.setObject(3,OWNER);s.executeUpdate();}
        }return org;
    }
    @Test void foreignShapeIdsAndViewerWritesAreRejected()throws Exception{
        var made=create(template(new Cylinder(100,200,16)));String path="/api/shapes/"+made.get("id").asText();UUID other=otherOrganization();
        mvc.perform(get(path).header("X-Organization-ID",other)).andExpect(status().isNotFound());mvc.perform(post(path+"/duplicate").header("X-Organization-ID",other)).andExpect(status().isNotFound());mvc.perform(delete(path).param("version","0").header("X-Organization-ID",other)).andExpect(status().isNotFound());
        UUID viewer=UUID.randomUUID();try(var c=admin()){
            try(var s=c.prepareStatement("INSERT INTO users(id,email,display_name,password_hash) VALUES (?,?,'Viewer','unused')")){s.setObject(1,viewer);s.setString(2,viewer+"@example.test");s.executeUpdate();}
            try(var s=c.prepareStatement("INSERT INTO organization_memberships(id,tenant_id,user_id,role) VALUES (?,?,?,'VIEWER')")){s.setObject(1,UUID.randomUUID());s.setObject(2,DEMO);s.setObject(3,viewer);s.executeUpdate();}
        }
        var principal=new AppPrincipal(viewer,viewer+"@example.test","Viewer","");
        mvc.perform(get(path).with(user(principal))).andExpect(status().isOk());
        mvc.perform(post("/api/shapes").with(user(principal)).contentType("application/json").content(json.writeValueAsBytes(new Write(template(new Cylinder(100,200,16)),0)))).andExpect(status().isForbidden());mvc.perform(delete(path).with(user(principal)).param("version","0")).andExpect(status().isForbidden());
    }
    void scope(Connection c,UUID tenant)throws Exception{try(var s=c.prepareStatement("SELECT set_config('app.user_id',?,true),set_config('app.tenant_id',?,true)")){s.setString(1,OWNER.toString());s.setString(2,tenant.toString());s.execute();}}
    @Test void runtimeShapeRlsFailsClosedAcrossScopesAndPoolReuse()throws Exception{
        var made=create(template(new Cylinder(100,200,16)));UUID id=UUID.fromString(made.get("id").asText()),other=otherOrganization();
        try(var c=ds.getConnection()){
            try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM shape_templates")){r.next();assertThat(r.getInt(1)).isZero();}
            c.setAutoCommit(false);scope(c,other);
            try(var s=c.prepareStatement("SELECT count(*) FROM shape_templates WHERE id=?")){s.setObject(1,id);try(var r=s.executeQuery()){r.next();assertThat(r.getInt(1)).isZero();}}
            try(var s=c.prepareStatement("DELETE FROM shape_templates WHERE id=?")){s.setObject(1,id);assertThat(s.executeUpdate()).isZero();}
            try(var s=c.prepareStatement("UPDATE shape_templates SET version=99 WHERE id=?")){s.setObject(1,id);assertThat(s.executeUpdate()).isZero();}
            assertThatThrownBy(()->{try(var s=c.prepareStatement("INSERT INTO shape_templates(id,tenant_id,definition,version,created_at,updated_at) VALUES (?,?,'{}',0,now(),now())")){s.setObject(1,UUID.randomUUID());s.setObject(2,DEMO);s.executeUpdate();}}).isInstanceOf(SQLException.class);c.rollback();
            scope(c,DEMO);try(var s=c.prepareStatement("SELECT count(*) FROM shape_templates WHERE id=?")){s.setObject(1,id);try(var r=s.executeQuery()){r.next();assertThat(r.getInt(1)).isEqualTo(1);}}c.commit();c.setAutoCommit(true);
            try(var s=c.createStatement();var r=s.executeQuery("SELECT count(*) FROM shape_templates")){r.next();assertThat(r.getInt(1)).isZero();}
        }
    }
}
