package com.spacium.geometry;

import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.*;
import com.spacium.optimization.domain.ExtremePointPacker;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.*;

class ShapeGeometryTest {
    List<Vertex> l=List.of(new Vertex(0,0),new Vertex(800,0),new Vertex(800,200),new Vertex(200,200),new Vertex(200,800),new Vertex(0,800));
    Space space=new Space(new Size(3000,2000,3000),100000);
    Box object(Definition geometry,int x,int y,int z){return new Box(UUID.randomUUID(),"Custom","SHAPE",ShapeGeometry.bounds(geometry),1000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(x,y,z),false,false,"TRACK","Notes",geometry,new Appearance("#267d99",Finish.GLOSS));}
    @Test void validatesAndMeasuresAllFourGeometries(){
        for(var shape:List.of(new BoxShape(600,400,300),new Cylinder(200,500,32),new Prism(List.of(new Vertex(0,0),new Vertex(600,0),new Vertex(0,400)),300,true),new ExtrudedPolygon(l,400,true)))assertThat(ShapeGeometry.validate(shape)).isEmpty();
        assertThat(ShapeGeometry.volume(new Cylinder(200,500,32))).isCloseTo(Math.PI*200*200*500,within(.01));
        assertThat(ShapeGeometry.volume(new ExtrudedPolygon(l,400,true))).isEqualTo(112000000);
        assertThat(ShapeGeometry.bounds(new ExtrudedPolygon(l,400,true))).isEqualTo(new Size(800,400,800));
    }
    @Test void rejectsOpenCrossedDegenerateAndComplexPolygons(){
        assertThat(ShapeGeometry.validate(new ExtrudedPolygon(l,400,false))).isNotEmpty();
        var cross=List.of(new Vertex(0,0),new Vertex(600,600),new Vertex(0,600),new Vertex(600,0));
        assertThat(ShapeGeometry.validate(new ExtrudedPolygon(cross,400,true))).anyMatch(e->e.contains("intersect"));
        assertThat(ShapeGeometry.validate(new Prism(List.of(new Vertex(0,0),new Vertex(100,0),new Vertex(200,0)),400,true))).isNotEmpty();
        assertThat(ShapeGeometry.validate(new ExtrudedPolygon(Collections.nCopies(129,new Vertex(0,0)),400,true))).isNotEmpty();
        assertThat(ShapeGeometry.validate(new ExtrudedPolygon(List.of(new Vertex(0,0),new Vertex(1,1),new Vertex(0,0)),400,true))).isNotEmpty();
    }
    @Test void rejectsInvalidDimensionsAndCoordinates(){
        assertThat(ShapeGeometry.validate(new Cylinder(0,500,32))).isNotEmpty();assertThat(ShapeGeometry.validate(new Cylinder(500001,500,129))).isNotEmpty();
        assertThat(ShapeGeometry.validate(new BoxShape(-1,1,1))).isNotEmpty();assertThat(ShapeGeometry.validate(new ExtrudedPolygon(l,0,true))).isNotEmpty();
        assertThat(ShapeGeometry.validate(new Prism(List.of(new Vertex(-1,0),new Vertex(10,0),new Vertex(0,10)),20,true))).isNotEmpty();
    }
    @Test void legacyAndTypedJsonRoundTripWithStableMetadata()throws Exception{
        var json=new ObjectMapper();var original=object(new ExtrudedPolygon(l,400,true),0,0,0);
        assertThat(json.readValue(json.writeValueAsBytes(original),Box.class)).isEqualTo(original);
        var legacy=(com.fasterxml.jackson.databind.node.ObjectNode)json.valueToTree(new Box(UUID.randomUUID(),"Old","OLD",new Size(100,200,300),100,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(0,0,0)));
        legacy.remove(List.of("geometry","appearance"));var read=json.treeToValue(legacy,Box.class);assertThat(read.geometry()).isEqualTo(new BoxShape(100,200,300));
    }
    @Test void customShapesAreFloorOnlyAndCannotSupportCargo(){
        assertThat(Geometry.validate(space,List.of(object(new Cylinder(200,500,16),0,0,0)))).isEmpty();
        assertThat(Geometry.validate(space,List.of(object(new Cylinder(200,500,16),0,100,0)))).isNotEmpty();
        var custom=object(new Cylinder(200,500,16),0,0,0);
        var top=new Box(UUID.randomUUID(),"Top","BOX",new Size(100,100,100),100,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(0,500,0));
        assertThat(Geometry.supported(top,List.of(custom,top))).isFalse();
    }
    @Test void actualFootprintsAllowRecessAndFaceContact(){
        var a=object(new ExtrudedPolygon(l,400,true),0,0,0);var b=object(new Cylinder(100,200,16),500,0,500);
        assertThat(Geometry.validate(space,List.of(a,b))).isEmpty();
        assertThat(Geometry.overlaps(a,b.at(new Position(100,0,100),Orientation.XYZ))).isTrue();
        assertThat(Geometry.validate(space,List.of(a,b.at(new Position(800,0,0),Orientation.XYZ)))).isEmpty();
        assertThat(Geometry.validate(space,List.of(a.at(new Position(2800,0,0),Orientation.XYZ)))).anyMatch(e->e.contains("outside"));
    }
    @Test void rejectsSpoofedBoundingSizeAndUnsupportedPacking(){
        var a=object(new Cylinder(200,500,16),0,0,0);
        var spoof=new Box(a.id(),a.name(),a.sku(),new Size(1,1,1),a.weightGrams(),a.allowedOrientations(),false,false,a.orientation(),a.position(),false,false,a.instanceReference(),a.description(),a.geometry(),a.appearance());
        assertThat(Geometry.validateDefinitions(space,List.of(spoof))).anyMatch(e->e.contains("bounding"));
        assertThat(new ExtremePointPacker().pack(space,List.of(a)).validation().valid()).isTrue();
    }
    @Test void movingAndRejectingPreservesSourceGeometryAndAppearance(){
        var a=object(new ExtrudedPolygon(l,400,true),0,0,0);var moved=a.at(new Position(500,0,500),Orientation.ZYX);
        assertThat(moved.geometry()).isEqualTo(a.geometry());assertThat(moved.appearance()).isEqualTo(a.appearance());assertThat(moved.description()).isEqualTo(a.description());
        assertThat(a.asUnplaced().geometry()).isEqualTo(a.geometry());assertThat(a.asUnplaced().id()).isEqualTo(a.id());
    }
}
