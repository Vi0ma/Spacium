package com.spacium;
import com.fasterxml.jackson.databind.*;
import com.spacium.furniture.*;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.project.api.ProjectDtos;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.mock.web.MockMultipartFile;
import java.nio.file.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest @ActiveProfiles("test") @AutoConfigureMockMvc
class FurnitureApiTest extends TenantTestSupport {
 @Test void pluralPreviewPreservesImportedFurnitureAndRejectsItInAnotherOrganization() throws Exception {
  var imported=upload();
  var size=template().dimensions();
  var ref=new Furniture.Reference(UUID.fromString(imported.path("id").asText()),size);
  var chair=new Box(UUID.randomUUID(),"Rotated bed","BED",size,50000,Set.of(Orientation.XYZ,Orientation.ZYX),
      false,false,Orientation.ZYX,new Position(1500,0,1500),true,false,"BED-01","",template().proxy(),null,ref,37.5);
  var room=new Space(new Size(6000,3000,6000),1000000);
  var payload=json.writeValueAsBytes(Map.of("scenario","TRUCK","space",room,"objects",List.of(chair)));
  String path="/api/optimizations/previews";
  mvc.perform(post(path).contentType("application/json").content(payload)).andExpect(status().isOk())
      .andExpect(jsonPath("$.returnedProposals").value(1))
      .andExpect(jsonPath("$.proposals[0].result.placements[0].furniture.assetId").value(ref.assetId().toString()))
      .andExpect(jsonPath("$.proposals[0].result.placements[0].orientation").value("ZYX"))
      .andExpect(jsonPath("$.proposals[0].result.placements[0].rotationYDegrees").value(37.5));
  var other=json.readTree(mvc.perform(post("/api/organizations").contentType("application/json")
      .content("{\"name\":\"Another P1 validation organization\"}")).andExpect(status().isCreated())
      .andReturn().getResponse().getContentAsByteArray());
  mvc.perform(post(path).header("X-Organization-ID",other.path("id").asText()).contentType("application/json").content(payload))
      .andExpect(status().isNotFound());
 }
 @Test void yawPersistsThroughSaveDuplicateAndLockedPlacementValidation()throws Exception{
  var asset=upload();var size=template().dimensions();var id=UUID.randomUUID();var ref=new Furniture.Reference(UUID.fromString(asset.path("id").asText()),size);
  var b=new Box(id,"Rotated bed","ROT",size,1000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(1500,0,1500),true,false,"","",template().proxy(),null,ref,37.5);
  var room=new Space(new Size(6000,3000,6000),1000000);var body=new ProjectDtos.Write("Yaw persistence","TRUCK",room,List.of(b),0);
  var created=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isCreated()).andExpect(jsonPath("$.objects[0].rotationYDegrees").value(37.5)).andReturn().getResponse().getContentAsString());
  String path="/api/projects/"+created.path("id").asText();mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.objects[0].rotationYDegrees").value(37.5));
  mvc.perform(post(path+"/duplicate")).andExpect(status().isCreated()).andExpect(jsonPath("$.objects[0].rotationYDegrees").value(37.5));
  var changed=new Box(id,b.name(),b.sku(),size,1000,b.allowedOrientations(),false,false,b.orientation(),b.position(),true,false,"","",b.geometry(),b.appearance(),ref,45.0);
  mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new ProjectDtos.Write(body.name(),body.scenario(),room,List.of(changed),created.path("version").asLong())))).andExpect(status().isUnprocessableEntity());
  mvc.perform(get(path)).andExpect(jsonPath("$.objects[0].rotationYDegrees").value(37.5));
 }
 @Autowired ObjectMapper json;
 byte[] bed()throws Exception{var manifest=json.readTree(Files.readAllBytes(Path.of("assets/bundled/manifest.json")));return Files.readAllBytes(Path.of("assets/bundled").resolve(manifest.get(0).path("modelFile").asText()));}
 Furniture.Template template(){return new Furniture.Template("Private bed","Beds","Independent snapshot",new Size(1500,1600,2100),new ShapeGeometry.BoxShape(1500,1600,2100),50000);}
 JsonNode upload()throws Exception{return json.readTree(mvc.perform(multipart("/api/furniture").file(new MockMultipartFile("file","../../bed.glb","model/gltf-binary",bed())).file(new MockMultipartFile("template","","application/json",json.writeValueAsBytes(template())))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());}
 @Test void genuineUploadMetadataBinaryCalibrationArchiveAndProjectSnapshot()throws Exception{
  var asset=upload();String path="/api/furniture/"+asset.path("id").asText();
  mvc.perform(get(path+"/model")).andExpect(status().isOk()).andExpect(header().string("Cache-Control","private, no-store")).andExpect(content().bytes(bed()));
  var model=new Furniture.Reference(UUID.fromString(asset.path("id").asText()),template().dimensions());var b=new Box(UUID.randomUUID(),"My bed","BED-1",template().dimensions(),50000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(0,0,0),false,false,"BED-INSTANCE","Notes",template().proxy(),null,model);
  var body=new ProjectDtos.Write("Furniture project","TRUCK",new Space(new Size(5000,3000,5000),1000000),List.of(b),0);
  var project=json.readTree(mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
  mvc.perform(post("/api/optimizations/preview").contentType("application/json").content(json.writeValueAsBytes(Map.of("scenario","TRUCK","space",body.space(),"objects",body.objects())))).andExpect(status().isOk()).andExpect(jsonPath("$.placements[0].furniture.assetId").value(asset.path("id").asText()));
  var smaller=new Furniture.Template("Updated template","Beds","New description",new Size(1000,1000,2000),new ShapeGeometry.BoxShape(1000,1000,2000),10000);
  mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Furniture.Write(smaller,0)))).andExpect(status().isOk());
  mvc.perform(put(path).contentType("application/json").content(json.writeValueAsBytes(new Furniture.Write(smaller,0)))).andExpect(status().isConflict());
  mvc.perform(get("/api/projects/"+project.path("id").asText())).andExpect(jsonPath("$.objects[0].furniture.dimensions.width").value(1500));
  mvc.perform(delete(path).param("version","1")).andExpect(status().isNoContent());mvc.perform(get(path+"/model")).andExpect(status().isOk());mvc.perform(get(path)).andExpect(status().isOk());
 }
 @Test void rejectsCorruptAndUnknownModels()throws Exception{
  mvc.perform(multipart("/api/furniture").file(new MockMultipartFile("file","bad.glb","model/gltf-binary",new byte[40])).file(new MockMultipartFile("template","","application/json",json.writeValueAsBytes(template())))).andExpect(status().isUnprocessableEntity());
  mvc.perform(get("/api/furniture/"+UUID.randomUUID()+"/model")).andExpect(status().isNotFound());
 }
 @Test void bundledCatalogContainsGenuineBedPlantAndImmutableModels()throws Exception{var list=json.readTree(mvc.perform(get("/api/furniture")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());assertThat(list.findValuesAsText("provider")).contains("Poly Haven");var manifest=json.readTree(Files.readAllBytes(Path.of("assets/bundled/manifest.json")));mvc.perform(get("/api/furniture/"+manifest.get(0).path("id").asText()+"/model")).andExpect(status().isOk()).andExpect(content().contentType("model/gltf-binary"));}
 @Test void preservesOriginalAndValidatesSeparateDerivatives()throws Exception{
  byte[] original=bed();var asset=json.readTree(mvc.perform(multipart("/api/furniture").file(new MockMultipartFile("file","bed.glb","model/gltf-binary",original)).file(new MockMultipartFile("balanced","balanced.glb","model/gltf-binary",original)).file(new MockMultipartFile("performance","performance.glb","model/gltf-binary",original)).file(new MockMultipartFile("template","","application/json",json.writeValueAsBytes(template())))).andExpect(status().isCreated()).andExpect(jsonPath("$.processing.status").value("VALIDATED_DERIVATIVES")).andReturn().getResponse().getContentAsString());
  String path="/api/furniture/"+asset.path("id").asText();mvc.perform(get(path+"/original")).andExpect(status().isOk()).andExpect(content().bytes(original));mvc.perform(get(path+"/variants/performance")).andExpect(status().isOk()).andExpect(content().bytes(original));mvc.perform(get(path+"/variants/../../secrets")).andExpect(status().is4xxClientError());
  mvc.perform(multipart("/api/furniture").file(new MockMultipartFile("file","bed.glb","model/gltf-binary",original)).file(new MockMultipartFile("balanced","bad.glb","model/gltf-binary",new byte[40])).file(new MockMultipartFile("template","","application/json",json.writeValueAsBytes(template())))).andExpect(status().isUnprocessableEntity());
 }
 @Test void importDimensionsAreIndependentFromRoomFit()throws Exception{
  var huge=new Furniture.Template("Large planning asset","Other","Calibration only",new Size(2000001,1500,3000),new ShapeGeometry.BoxShape(2000001,1500,3000),1000);
  var imported=json.readTree(mvc.perform(multipart("/api/furniture").file(new MockMultipartFile("file","large.glb","model/gltf-binary",bed())).file(new MockMultipartFile("template","","application/json",json.writeValueAsBytes(huge)))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());assertThat(imported.path("template").path("dimensions").path("width").asInt()).isEqualTo(2000001);
  var b=new Box(UUID.randomUUID(),"Large asset","LARGE",huge.dimensions(),1000,Set.of(Orientation.XYZ),false,false,Orientation.XYZ,new Position(0,0,0),false,false,"LARGE-1","",huge.proxy(),null,new Furniture.Reference(UUID.fromString(imported.path("id").asText()),huge.dimensions()));
  var body=new ProjectDtos.Write("Too small room","TRUCK",new Space(new Size(5000,3000,5000),1000000),List.of(b),0);
  mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isUnprocessableEntity());
  body=new ProjectDtos.Write(body.name(),body.scenario(),body.space(),List.of(b.asUnplaced()),0);mvc.perform(post("/api/projects").contentType("application/json").content(json.writeValueAsBytes(body))).andExpect(status().isCreated());
 }

 @Test void viewerReadsOriginalButIsRejectedBeforeMalformedMultipartParsing()throws Exception{
  var asset=upload();try(var c=admin();var statement=c.prepareStatement("UPDATE organization_memberships SET role='VIEWER' WHERE tenant_id=? AND user_id=?")){statement.setObject(1,DEMO);statement.setObject(2,OWNER);statement.executeUpdate();}
  try{mvc.perform(get("/api/furniture/"+asset.path("id").asText()+"/original")).andExpect(status().isOk());mvc.perform(post("/api/furniture").contentType("multipart/form-data; boundary=invalid").content("not a multipart body")).andExpect(status().isForbidden());}
  finally{try(var c=admin();var statement=c.prepareStatement("UPDATE organization_memberships SET role='OWNER' WHERE tenant_id=? AND user_id=?")){statement.setObject(1,DEMO);statement.setObject(2,OWNER);statement.executeUpdate();}}
 }

}
