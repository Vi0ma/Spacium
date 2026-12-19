package com.spacium;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.ShapeGeometry.Vertex;
import com.spacium.geometry.SpaceGeometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.api.OptimizationController.Request;
import com.spacium.optimization.api.OptimizationPreviews.Response;
import com.spacium.optimization.domain.PackingModel.*;
import com.spacium.optimization.domain.SolutionValidator;
import com.spacium.project.api.ProjectDtos.Write;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.NullSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;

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

    private static final String PREVIEWS = "/api/optimizations/previews";
    private static final Space THREE_LAYOUT_SPACE = new Space(new Size(250,40,180),1000);

    static Box cargo(int id, int width) {
        return new Box(new UUID(0,id),"Cargo","SKU",new Size(width,40,40),100,Set.of(Orientation.XYZ),
            true,false,Orientation.XYZ,new Position(0,0,0));
    }

    static Request threeLayouts() {
        return new Request("TRUCK", THREE_LAYOUT_SPACE, List.of(cargo(1,70), cargo(2,50), cargo(3,30)), null);
    }

    private Response previews(ObjectNode request) throws Exception {
        return json.readValue(mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(request.toString()))
            .andExpect(status().isOk()).andExpect(content().contentTypeCompatibleWith(APPLICATION_JSON))
            .andReturn().getResponse().getContentAsByteArray(), Response.class);
    }

    private ObjectNode draft(Request request) {
        return json.valueToTree(request);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"null", "1", "2", "3"})
    void defaultNullAndExplicitCountsLimitTheActualSearch(String count) throws Exception {
        var body = draft(threeLayouts());
        if (count != null) body.set("maxProposals", json.readTree(count));
        int expected = count == null || count.equals("null") ? 3 : Integer.parseInt(count);
        var response = previews(body);
        assertThat(response.requestedProposals()).isEqualTo(expected);
        assertThat(response.returnedProposals()).isEqualTo(expected);
        assertThat(response.proposals()).hasSize(expected);
        assertThat(response.search().alternativeAttempts()).isEqualTo(expected - 1);
        assertThat(response.search().alternativeEvaluations() == 0).isEqualTo(expected == 1);
        assertThat(response.search().alternativeBudgetExhausted()).isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "4", "2147483648", "1.0", "1e0", "\"2\"", "\"\"", "true", "false", "[]", "{}"})
    void rejectsOutOfRangeAndNonIntegerProposalCounts(String count) throws Exception {
        var body = draft(threeLayouts()).toString();
        var withCount = body.substring(0, body.length() - 1) + ",\"maxProposals\":" + count + "}";
        mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(withCount))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void responseHasDeterministicIdsOrderAndDistinctValidatedLayoutsWithEqualMetrics() throws Exception {
        var request = threeLayouts();
        var result = mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(draft(request).toString()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.requestedProposals").value(3))
            .andExpect(jsonPath("$.returnedProposals").value(3))
            .andExpect(jsonPath("$.proposals[0].result.placements[1].position.x").value(70))
            .andExpect(jsonPath("$.proposals[0].result.placements[0].orientation").value("XYZ"))
            .andExpect(jsonPath("$.proposals[0].result.unplaced").isEmpty())
            .andExpect(jsonPath("$.search.maxCandidatePoints").value(4096))
            .andExpect(jsonPath("$.search.maxReferenceEvaluations").value(2000000))
            .andExpect(jsonPath("$.search.maxAlternativeEvaluations").value(2000000))
            .andExpect(jsonPath("$.search.maxAlternativeContactOperations").value(1000000))
            .andReturn().getResponse().getContentAsByteArray();
        var actual = json.readValue(result,Response.class);
        assertThat(actual.proposals()).extracting(p -> p.id()).containsExactly("proposal-1","proposal-2","proposal-3");
        assertThat(actual.proposals()).extracting(p -> p.result().placements()).doesNotHaveDuplicates();
        assertThat(actual.proposals()).extracting(p -> p.result().metrics()).containsOnly(actual.proposals().getFirst().result().metrics());
        assertThat(withoutTime(actual.proposals().getFirst().result())).isEqualTo(withoutTime(optimize(request)));
        assertValid(request, actual);
        var reordered = new Request(request.scenario(), request.space(), request.objects().reversed(), null);
        var again = previews(draft(reordered));
        assertThat(again.search()).isEqualTo(actual.search());
        for (int i=0; i<actual.returnedProposals(); i++) {
            assertThat(again.proposals().get(i).id()).isEqualTo(actual.proposals().get(i).id());
            assertThat(withoutTime(again.proposals().get(i).result())).isEqualTo(withoutTime(actual.proposals().get(i).result()));
        }
    }

    @ParameterizedTest @ValueSource(strings={"TRUCK","PALLET","CONTAINER"})
    void pluralPreviewRespectsScenarioAndKeepsPartialInventory(String scenario) throws Exception {
        var request = new Request(scenario, new Space(new Size(40,40,40),100), List.of(cargo(1,40),cargo(2,40)), null);
        var response = previews(draft(request));
        assertThat(response.returnedProposals()).isOne();
        var result = response.proposals().getFirst().result();
        assertThat(result.metrics().placedCount()).isOne();
        assertThat(result.unplaced()).singleElement().satisfies(item -> {
            assertThat(item.object().unplaced()).isTrue();
            assertThat(item.reason()).isEqualTo(Reason.WEIGHT_CAPACITY);
        });
        assertValid(request,response);
    }

    @Test
    void emptyAndLockedScenesHaveOneProposalAndNoAlternativeWork() throws Exception {
        var b = cargo(1,40);
        var locked = new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),
            true,false,b.orientation(),new Position(40,0,50),true,false);
        for (var objects : List.of(List.<Box>of(),List.of(locked))) {
            var response = previews(draft(new Request("TRUCK",space,objects,null)));
            assertThat(response.returnedProposals()).isOne();
            assertThat(response.proposals().getFirst().result().placements()).isEqualTo(objects);
            assertThat(response.search().alternativeAttempts()).isZero();
        }
    }

    @Test
    void pluralPreviewExpandsBatchesWithTheSameStableIdsAsLegacy() throws Exception {
        var request = new Request("PALLET",space,List.of(),List.of(new Batch(cargo(1,40),3)));
        var response = previews(draft(request).put("maxProposals",1));
        var result = response.proposals().getFirst().result();
        assertThat(result.placements()).hasSize(3).extracting(Box::id).doesNotHaveDuplicates();
        assertThat(result.placements()).extracting(Box::id).contains(cargo(1,40).id());
        assertThat(withoutTime(result)).isEqualTo(withoutTime(optimize(request)));
    }

    static Request customDraft(List<Box> inventory) {
        var floor = List.of(new Vertex(0,0),new Vertex(300,0),new Vertex(300,120),new Vertex(180,120),
            new Vertex(180,200),new Vertex(0,200));
        var zone = new SpaceGeometry.Zone(new UUID(0,1000),"Clearance","",SpaceGeometry.ZoneType.NO_PLACEMENT,
            List.of(new Vertex(100,0),new Vertex(150,0),new Vertex(150,40),new Vertex(100,40)),"#101010");
        var column = new SpaceGeometry.Obstacle(new UUID(0,1001),"Column","",SpaceGeometry.ObstacleType.RECTANGULAR_COLUMN,
            new ShapeGeometry.BoxShape(15,50,15),new Position(60,0,60),Orientation.XYZ,true);
        return new Request("CUSTOM",new Space(new Size(300,80,200),10000,
            new SpaceGeometry.Definition(1,"Concave room","",floor,5,List.of(column),List.of(zone))),inventory,null);
    }

    @Test
    void customConcaveSceneEnforcesExclusionsMixedGeometryAndLocks() throws Exception {
        var locked = com.spacium.geometry.FootprintsTest.object(10,new ShapeGeometry.Cylinder(20,40,16),0,0,0,true);
        var prism = com.spacium.geometry.FootprintsTest.object(11,new ShapeGeometry.Prism(
            List.of(new Vertex(0,0),new Vertex(50,0),new Vertex(0,40)),30,true),0,0,0,false);
        var request = customDraft(List.of(locked,prism,cargo(12,40)));
        var response = previews(draft(request));
        assertThat(response.returnedProposals()).isGreaterThan(1);
        assertThat(response.search().alternativeContactOperations()).isPositive();
        assertThat(response.proposals()).allSatisfy(proposal -> {
            assertThat(proposal.result().placements()).hasSize(3).contains(locked);
            assertThat(proposal.result().spaceMetrics().usableFloorAreaMm2())
                .isLessThan(proposal.result().spaceMetrics().grossFloorAreaMm2());
        });
        assertValid(request,response);
    }

    @Test
    void pluralPreviewDoesNotChangeSavedProjectAndSelectedAlternativeUsesVersionedPut() throws Exception {
        var request = threeLayouts();
        var created = json.readTree(mvc.perform(post("/api/projects").contentType(APPLICATION_JSON)
            .content(json.writeValueAsBytes(new Write("Plural preview","TRUCK",request.space(),List.of(),0))))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsByteArray());
        String path = "/api/projects/" + created.path("id").asText();
        String listing = mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString();

        var selection = previews(draft(request)).proposals().get(1).result();

        assertThat(json.readTree(mvc.perform(get(path)).andReturn().getResponse().getContentAsByteArray())).isEqualTo(created);
        assertThat(mvc.perform(get("/api/projects")).andReturn().getResponse().getContentAsString()).isEqualTo(listing);
        var accepted = new Write("Plural preview","TRUCK",request.space(),selection.placements(),created.path("version").asLong());
        byte[] payload = json.writeValueAsBytes(accepted);
        var saved = json.readTree(mvc.perform(put(path).contentType(APPLICATION_JSON).content(payload))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
        assertThat(json.treeToValue(saved.path("objects"),Box[].class)).containsExactlyElementsOf(selection.placements());
        assertThat(json.readTree(mvc.perform(get(path)).andReturn().getResponse().getContentAsByteArray())).isEqualTo(saved);
        mvc.perform(put(path).contentType(APPLICATION_JSON).content(payload)).andExpect(status().isConflict());
    }

    @Test
    void rejectsInvalidDraftsAndProtectsLegacyAndPluralJsonContracts() throws Exception {
        var invalidRequests = List.of(new Request("ROOM",space,List.of(),null),new Request("CUSTOM",space,List.of(),null),
            new Request("TRUCK",space,List.of(box(1),box(1)),null),
            new Request("TRUCK",space,List.of(box(2)),List.of(new Batch(box(1),500))),
            new Request("TRUCK",space,Arrays.asList((Box)null),null));
        for (var invalid : invalidRequests) {
            mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(draft(invalid).toString()))
                .andExpect(status().isUnprocessableEntity());
        }
        var invalidSpace = new Request("TRUCK",new Space(new Size(0,40,40),100),List.of(),null);
        var listTooLarge = new Request("TRUCK",space,Collections.nCopies(501,box(1)),null);
        var batchesTooLarge = new Request("TRUCK",space,List.of(),Collections.nCopies(501,new Batch(box(1),1)));
        for (var invalid : List.of(invalidSpace,listTooLarge,batchesTooLarge)) {
            mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(draft(invalid).toString()))
                .andExpect(status().isBadRequest());
        }
        var legacy = draft(threeLayouts()).put("maxProposals",2);
        mvc.perform(post("/api/optimizations/preview").contentType(APPLICATION_JSON).content(legacy.toString()))
            .andExpect(status().isBadRequest());
        mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).content(draft(threeLayouts()).put("projectId","unexpected").toString()))
            .andExpect(status().isBadRequest());
    }

    @Test
    void enforcesJsonBodySizeWithAndWithoutAnExplicitContentLength() throws Exception {
        byte[] oversized = new byte[16 * 1024 * 1024 + 1];
        Arrays.fill(oversized,(byte)' ');
        oversized[0] = '{';
        mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).header("Content-Length",oversized.length).content("{}"))
            .andExpect(status().isPayloadTooLarge());
        mvc.perform(post(PREVIEWS).contentType(APPLICATION_JSON).header("Transfer-Encoding","chunked").content(oversized))
            .andExpect(status().isPayloadTooLarge());
    }

    private static void assertValid(Request request, Response response) {
        var validator = new SolutionValidator();
        for (var proposal : response.proposals()) {
            var result = proposal.result();
            assertThat(result.validation().valid()).isTrue();
            assertThat(validator.validate(request.space(),request.objects(),result.placements(),result.unplaced()).errors()).isEmpty();
        }
    }

    private static Result withoutTime(Result r) {
        return new Result(r.algorithm(),r.placements(),r.unplaced(),r.metrics(),0,r.evaluatedCandidates(),
            r.generatedCandidates(),r.collisionChecks(),r.searchLimited(),r.validation(),r.spaceMetrics());
    }
}
