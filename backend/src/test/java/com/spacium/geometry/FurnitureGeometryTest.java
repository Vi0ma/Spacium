package com.spacium.geometry;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import com.spacium.furniture.*;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.ExtremePointPacker;
import org.junit.jupiter.api.Test;
import java.nio.*;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class FurnitureGeometryTest {
 ObjectMapper json=new ObjectMapper();
 byte[] bed()throws Exception{var m=json.readTree(Files.readAllBytes(Path.of("assets/bundled/manifest.json")));return Files.readAllBytes(Path.of("assets/bundled").resolve(m.get(0).path("modelFile").asText()));}
 byte[] modify(String key,JsonNode value)throws Exception{byte[] b=bed();var buf=ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN);int size=buf.getInt(12);ObjectNode root=(ObjectNode)json.readTree(Arrays.copyOfRange(b,20,20+size));root.set(key,value);byte[] text=json.writeValueAsBytes(root);int padded=(text.length+3)/4*4;var out=ByteBuffer.allocate(b.length-size+padded).order(ByteOrder.LITTLE_ENDIAN);out.putInt(0x46546c67).putInt(2).putInt(out.capacity()).putInt(padded).putInt(0x4e4f534a).put(text);while(out.position()%4!=0)out.put((byte)' ');out.put(b,20+size,b.length-20-size);return out.array();}
 @Test void rejectsHeaderCorruptionAndSizeLimits()throws Exception{var inspector=new GlbInspector(json);assertThrows(IllegalArgumentException.class,()->inspector.inspect(new byte[40],100));assertThrows(IllegalArgumentException.class,()->inspector.inspect(bed(),100));}
 @Test void rejectsExternalReferencesBeforeResourceLoading()throws Exception{var inspector=new GlbInspector(json);assertThrows(IllegalArgumentException.class,()->inspector.inspect(modify("extras",json.createObjectNode().put("uri","http://127.0.0.1/private")),26214400));}
 @Test void rejectsCompressionAndAnimationClearly()throws Exception{var inspector=new GlbInspector(json);assertThrows(IllegalArgumentException.class,()->inspector.inspect(modify("extensionsRequired",json.createArrayNode().add("KHR_draco_mesh_compression")),26214400));assertThrows(IllegalArgumentException.class,()->inspector.inspect(modify("animations",json.createArrayNode().add(json.createObjectNode().put("name","animation"))),26214400));}
 Box furniture(UUID asset){var size=new Size(500,500,500);return new Box(UUID.randomUUID(),"Furniture","F",size,100,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(0,0,0),false,false,"REF","Notes",new ShapeGeometry.BoxShape(500,500,500),null,new Furniture.Reference(asset,size));}
 @Test void proxyRemainsFloorOnlyAndCannotSupportBoxes(){var b=furniture(UUID.randomUUID());var space=new Space(new Size(2000,2000,2000),10000);assertFalse(Geometry.validate(space,List.of(b.at(new Position(0,100,0),Orientation.XYZ))).isEmpty());var upper=new Box(UUID.randomUUID(),"Box","B",b.size(),100,Set.of(Orientation.XYZ),false,false,Orientation.XYZ,new Position(0,500,0));assertFalse(Geometry.supported(upper,List.of(b,upper)));}
 @Test void packingPreservesSourceCalibrationAndIdentity(){var b=furniture(UUID.randomUUID());var result=new ExtremePointPacker().pack(new Space(new Size(2000,2000,2000),10000),List.of(b));assertTrue(result.validation().valid());assertEquals(b.furniture(),result.placements().getFirst().furniture());assertEquals(b.furniture(),b.asUnplaced().furniture());}
}
