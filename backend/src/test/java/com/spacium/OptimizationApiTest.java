package com.spacium;

import com.fasterxml.jackson.databind.*;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.api.OptimizationController.Request;
import com.spacium.optimization.domain.PackingModel.*;
import com.spacium.project.api.ProjectDtos.Write;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @ActiveProfiles("test") @AutoConfigureMockMvc
class OptimizationApiTest extends TenantTestSupport {
    @Test void mixedPreviewAndAcceptanceShareActualFootprintValidation() throws Exception {
        var l=com.spacium.geometry.FootprintsTest.object(101,new com.spacium.geometry.ShapeGeometry.ExtrudedPolygon(com.spacium.geometry.FootprintsTest.L,100,true),0,0,0,true);
        var carton=com.spacium.geometry.FootprintsTest.object(102,new com.spacium.geometry.ShapeGeometry.BoxShape(150,100,150),0,0,0,false);
        var small=new Space(new Size(600,100,600),1000);
        var created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("Mixed recess","TRUCK",small,List.of(l,carton.asUnplaced()),0))))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String path="/api/projects/"+created.get("id").asText();
        var r=optimize(new Request("TRUCK",small,List.of(l,carton),null));
        assertThat(r.placements()).hasSize(2).contains(l);
        assertThat(r.placements().get(1).position()).isEqualTo(new Position(200,0,200));
        assertThat(json.readTree(mvc.perform(get(path)).andReturn().getResponse().getContentAsString())).isEqualTo(created);
        var saved=json.readTree(mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Mixed recess","TRUCK",small,r.placements(),0))))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(Arrays.asList(json.treeToValue(saved.get("objects"),Box[].class))).isEqualTo(r.placements());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Collision","TRUCK",small,List.of(l,carton.at(new Position(199,0,200),Orientation.XYZ)),saved.get("version").asLong()))))
            .andExpect(status().isUnprocessableEntity());
        assertThat(json.readTree(mvc.perform(get(path)).andReturn().getResponse().getContentAsString())).isEqualTo(saved);
    }
    @Autowired ObjectMapper json;
    Space space=new Space(new Size(1000,1000,1000),10000);
    Box box(int id) {return new Box(new UUID(1,id),"Box "+id,"S"+id,new Size(200,300,400),100,EnumSet.allOf(Orientation.class),true,false,Orientation.XYZ,new Position(0,0,0));}
    Result optimize(Request body) throws Exception {
        return json.readValue(mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(body)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),Result.class);
    }
    @ParameterizedTest @ValueSource(strings={"TRUCK","PALLET","CONTAINER"})
    void unsavedOverlapsOptimizeWithoutModifyingDatabase(String scenario) throws Exception {
        String before=mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString();
        var r=optimize(new Request(scenario,space,List.of(box(1),box(2)),null));
        assertThat(r.placements()).hasSize(2);assertThat(r.validation().valid()).isTrue();
        assertThat(r.metrics().utilizationPercent()).isEqualTo(4.8);
        assertThat(mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString()).isEqualTo(before);
    }
    @Test void emptyInventoryAndBatchQuantitiesWork() throws Exception {
        assertThat(optimize(new Request("TRUCK",space,List.of(),null)).metrics().placedCount()).isZero();
        var result=optimize(new Request("TRUCK",space,List.of(),List.of(new Batch(box(1),3))));
        assertThat(result.placements()).hasSize(3);assertThat(result.placements()).extracting(Box::id).doesNotHaveDuplicates();
    }
    @Test void malformedSpaceDimensionsAndInventoryAreRejected() throws Exception {
        mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(new Request("TRUCK",new Space(new Size(0,1,1),10),List.of(),null)))).andExpect(status().isBadRequest());
        Box bad=new Box(UUID.randomUUID(),"Bad","B",new Size(-1,1,1),1,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(0,0,0));
        mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(new Request("TRUCK",space,List.of(bad),null)))).andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(new Request("ROOM",space,List.of(),null)))).andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(new Request("TRUCK",space,Arrays.asList((Box)null),null)))).andExpect(status().isUnprocessableEntity());
    }
    @Test void invalidLockedArrangementHasClearError() throws Exception {
        Box b=box(1);Box locked=new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),true,false,b.orientation(),new Position(0,500,0),true,false);
        mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(new Request("TRUCK",space,List.of(locked),null))))
            .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("Invalid locked arrangement")));
    }
    @Test void acceptedPlacementsPersistWithConcurrencyAndInvalidSaveProtection() throws Exception {
        JsonNode created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("Optimization API","TRUCK",space,List.of(),0)))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String path="/api/projects/"+created.get("id").asText();
        var result=optimize(new Request("TRUCK",space,List.of(box(1),box(2)),null));
        var accepted=new Write("Optimization API","TRUCK",space,result.placements(),created.get("version").asLong());
        var saved=json.readTree(mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(accepted))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(accepted))).andExpect(status().isConflict());
        var loaded=json.readTree(mvc.perform(get(path)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(loaded.get("objects")).isEqualTo(saved.get("objects"));
        Box floating=box(3).at(new Position(0,600,0),Orientation.XYZ);
        mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Invalid","TRUCK",space,List.of(floating),saved.get("version").asLong())))).andExpect(status().isUnprocessableEntity());
        assertThat(json.readTree(mvc.perform(get(path)).andReturn().getResponse().getContentAsString())).isEqualTo(loaded);
    }
    @Test void unplacedInventoryIsRetainedWhenPartialSolutionIsSaved() throws Exception {
        Space small=new Space(new Size(200,300,400),10000);
        var result=optimize(new Request("PALLET",small,List.of(box(1),box(2)),null));
        assertThat(result.unplaced()).hasSize(1);
        var all=new ArrayList<>(result.placements());result.unplaced().forEach(u->all.add(u.object()));
        var response=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("Partial","PALLET",small,all,0)))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        var loaded=json.readTree(mvc.perform(get("/api/projects/"+response.get("id").asText())).andReturn().getResponse().getContentAsString());
        assertThat(loaded.get("objects")).hasSize(2);assertThat(loaded.at("/objects/1/unplaced").asBoolean()).isTrue();
    }
    @Test void persistedLocksCannotMoveOrDisappearWhileLocked() throws Exception {
        Box b=box(1);Box locked=new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),true,false,b.orientation(),b.position(),true,false);
        var created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(new Write("Locked","TRUCK",space,List.of(locked),0)))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String path="/api/projects/"+created.get("id").asText();long version=created.get("version").asLong();
        for(List<Box> changed:List.of(List.of(locked.at(new Position(100,0,0),Orientation.XYZ)),List.<Box>of()))
            mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Write("Locked","TRUCK",space,changed,version)))).andExpect(status().isUnprocessableEntity());
    }
}
