package com.spacium;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.geometry.Geometry.*;
import com.spacium.project.api.ProjectDtos.Write;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.ActiveProfiles;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class ProjectWorkflowTest extends TenantTestSupport {
    @Autowired ObjectMapper json;
    Box box=new Box(UUID.randomUUID(),"Carton","C1",new Size(200,300,400),100,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(10,0,20));
    Write data=new Write("API journey","TRUCK",new Space(new Size(1000,1000,1000),500),List.of(box),0);
    @Test void persistsLoadsUpdatesDuplicatesAndDeletes() throws Exception {
        JsonNode created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(data))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        assertThat(created.get("space").has("definition")).isFalse();
        String path="/api/projects/"+created.get("id").asText();
        JsonNode loaded=json.readTree(mvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(loaded.get("objects")).isEqualTo(created.get("objects"));
        assertThat(loaded.get("createdAt")).isEqualTo(created.get("createdAt"));
        assertThat(loaded.get("updatedAt")).isEqualTo(created.get("updatedAt"));
        assertThat(loaded.at("/objects/0/position/x").asInt()).isEqualTo(10);
        var renamed=new Write("Renamed","TRUCK",data.space(),data.objects(),created.get("version").asLong());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(renamed))).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Renamed"));
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(renamed))).andExpect(status().isConflict());
        mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.objects[0].position.x").value(10));
        mvc.perform(delete(path)).andExpect(status().isNoContent());mvc.perform(get(path)).andExpect(status().isNotFound());
    }
    @Test void invalidGeometryIsRejectedAndDoesNotPersist() throws Exception {
        int count=json.readTree(mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString()).size();
        var invalid=new Write("Invalid","TRUCK",data.space(),List.of(box,new Box(UUID.randomUUID(),box.name(),box.sku(),box.size(),box.weightGrams(),box.allowedOrientations(),true,false,box.orientation(),box.position())),0);
        mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(invalid))).andExpect(status().isUnprocessableEntity());
        assertThat(json.readTree(mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString()).size()).isEqualTo(count);
    }
    @Test void rejectsPlannedScenariosAndInvalidFields() throws Exception {
        mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("Room","ROOM",data.space(),List.of(),0)))).andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("","TRUCK",data.space(),List.of(),0)))).andExpect(status().isBadRequest());
    }
    @Test void libraryCreationAndScenarioRegistry() throws Exception {
        mvc.perform(get("/api/scenarios")).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("TRUCK"));
        String item="""
        {"name":"New carton","sku":"NEW","size":{"width":100,"height":100,"depth":100},"weightGrams":500,"quantity":1,"category":"Cartons","allowedOrientations":["XYZ"],"stackable":true,"fragile":false}
        """;
        mvc.perform(post("/api/library").contentType("application/json").content(item)).andExpect(status().isCreated());
        mvc.perform(get("/api/library")).andExpect(status().isOk());
    }
    @Test void independentInstanceMetadataSurvivesUpdateLoadAndDuplication() throws Exception {
        var a=new Box(UUID.randomUUID(),"Grandmother gift","BOX-40",box.size(),100,box.allowedOrientations(),true,false,box.orientation(),new Position(0,0,0),false,false,"2446","Personal gift shipment");
        var b=new Box(UUID.randomUUID(),"Documents","BOX-40",box.size(),100,box.allowedOrientations(),true,false,box.orientation(),new Position(300,0,0),false,false,"2447","Administrative documents");
        var body=new Write("Identity","TRUCK",data.space(),List.of(a,b),0);
        var created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String path="/api/projects/"+created.get("id").asText();
        var updatedA=new Box(a.id(),"Renamed gift",a.sku(),a.size(),a.weightGrams(),a.allowedOrientations(),true,false,a.orientation(),a.position(),false,false,"2446-updated","Updated note");
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Identity","TRUCK",data.space(),List.of(updatedA,b),created.get("version").asLong())))).andExpect(status().isOk());
        var loaded=json.readTree(mvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(json.treeToValue(loaded.at("/objects/0"),Box.class)).isEqualTo(updatedA);assertThat(json.treeToValue(loaded.at("/objects/1"),Box.class)).isEqualTo(b);
        mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.objects[0].instanceReference").value("2446-updated")).andExpect(jsonPath("$.objects[0].description").value("Updated note")).andExpect(jsonPath("$.objects[1].instanceReference").value("2447"));
    }
    @Test void customSpaceAggregatePersistsAndRejectsStructuralPenetration() throws Exception {
        var vertices=List.of(new com.spacium.geometry.ShapeGeometry.Vertex(0,0),new com.spacium.geometry.ShapeGeometry.Vertex(1000,0),new com.spacium.geometry.ShapeGeometry.Vertex(1000,1000),new com.spacium.geometry.ShapeGeometry.Vertex(0,1000));
        var obstacle=new com.spacium.geometry.SpaceGeometry.Obstacle(UUID.randomUUID(),"Fixed column","",com.spacium.geometry.SpaceGeometry.ObstacleType.RECTANGULAR_COLUMN,new com.spacium.geometry.ShapeGeometry.BoxShape(200,1000,200),new Position(500,0,500),Orientation.XYZ,true);
        var definition=new com.spacium.geometry.SpaceGeometry.Definition(1,"Room","Notes",vertices,100,List.of(obstacle),List.of());
        var custom=new Space(new Size(1000,1000,1000),10000,definition);
        var body=new Write("Custom room","CUSTOM",custom,List.of(box.at(new Position(0,0,0),Orientation.XYZ)),0);
        var created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String path="/api/projects/"+created.get("id").asText();
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.space.definition.obstacles[0].name").value("Fixed column"));
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Custom room","CUSTOM",custom,List.of(box.at(new Position(500,0,500),Orientation.XYZ)),0)))).andExpect(status().isUnprocessableEntity());
        mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.space.definition.name").value("Room"));
        var empty=new Space(custom.size(),custom.maxWeightGrams(),new com.spacium.geometry.SpaceGeometry.Definition(1,"Room","",vertices,100,List.of(),List.of()));
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Custom room","CUSTOM",empty,body.objects(),0)))).andExpect(status().isUnprocessableEntity());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isOk());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isConflict());
    }
}
