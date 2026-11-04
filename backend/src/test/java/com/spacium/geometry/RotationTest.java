package com.spacium.geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.furniture.Furniture;
import com.spacium.optimization.domain.ExtremePointPacker;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class RotationTest {
 Box chair(double angle,boolean locked,int x,int z){var size=new Size(600,900,400);return new Box(UUID.randomUUID(),"Chair","CHAIR",size,1000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(x,0,z),locked,false,"REF","",new ShapeGeometry.BoxShape(600,900,400),null,new Furniture.Reference(UUID.randomUUID(),size),angle);}
 Space room(){return new Space(new Size(5000,3000,5000),100000);}
 @Test void preciseYawSurvivesJsonAndNormalizes()throws Exception{var b=chair(757.5,false,1000,1000);assertEquals(37.5,b.rotationYDegrees());var json=new ObjectMapper();assertEquals(b,json.readValue(json.writeValueAsBytes(b),Box.class));assertEquals(359.5,chair(-.5,false,0,0).rotationYDegrees());assertThrows(IllegalArgumentException.class,()->chair(Double.NaN,false,0,0));}
 @Test void rectangleUsesStablePivotForEveryQuadrant(){for(double angle:new double[]{0,15,30,37,37.5,45,90,135,180,225,270,359}){var b=chair(angle,false,1000,1000);var p=Footprints.polygon(b);assertEquals(240000,p.getArea(),1e-6);assertEquals(1300,p.getCentroid().getX(),1e-7);assertEquals(1200,p.getCentroid().getY(),1e-7);assertTrue(Geometry.validate(room(),List.of(b)).isEmpty());assertEquals(900,b.size().height());}}
 @Test void nearWallRotationCannotEscapeEnvelope(){assertTrue(Geometry.validate(room(),List.of(chair(0,false,0,0))).isEmpty());assertFalse(Geometry.validate(room(),List.of(chair(45,false,0,0))).isEmpty());assertTrue(Footprints.insideEnvelope(chair(45,false,200,200),room()));}
 @Test void realPolygonNarrowPhaseRejectsOverlapAndAcceptsSeparatedCorners(){var a=chair(45,false,1000,1000);var b=chair(37,false,1100,1100);assertTrue(Geometry.overlaps(a,b));assertFalse(Geometry.overlaps(a,b.at(new Position(2500,0,2500),Orientation.XYZ)));}
 @Test void manualAndLockedYawSurviveOptimization(){var fixed=chair(37.5,true,1000,1000);var manual=chair(225,false,3000,3000);var result=new ExtremePointPacker().pack(room(),List.of(fixed,manual));assertTrue(result.validation().valid());assertEquals(fixed,result.placements().stream().filter(b->b.id().equals(fixed.id())).findFirst().orElseThrow());var outputs=new ArrayList<>(result.placements());result.unplaced().forEach(u->outputs.add(u.object()));assertEquals(225.0,outputs.stream().filter(b->b.id().equals(manual.id())).findFirst().orElseThrow().rotationYDegrees());}
 @Test void irregularAndCircularProxiesRetainAreaAndFloorPivot(){
  var vertices=List.of(new ShapeGeometry.Vertex(0,0),new ShapeGeometry.Vertex(600,0),new ShapeGeometry.Vertex(600,100),new ShapeGeometry.Vertex(200,100),new ShapeGeometry.Vertex(200,400),new ShapeGeometry.Vertex(0,400));
  for(var shape:List.<ShapeGeometry.Definition>of(new ShapeGeometry.ExtrudedPolygon(vertices,900,true),new ShapeGeometry.Cylinder(300,900,32))){
   var size=ShapeGeometry.bounds(shape);var b=new Box(UUID.randomUUID(),"Proxy","P",size,1000,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,Orientation.XYZ,new Position(1000,0,1000),false,false,"","",shape,null,new Furniture.Reference(UUID.randomUUID(),new Size(100,100,100)),37.5);
   var unrotated=new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),false,false,b.orientation(),b.position(),false,false,"","",shape,null,b.furniture(),0.0);
   assertEquals(Footprints.polygon(unrotated).getArea(),Footprints.polygon(b).getArea(),1e-6);assertTrue(Geometry.validate(room(),List.of(b)).isEmpty());
  }
 }
 @Test void rotatedProxiesRespectConcaveRoomsWallsColumnsAndProhibitedZones(){
  var floor=List.of(new ShapeGeometry.Vertex(0,0),new ShapeGeometry.Vertex(5000,0),new ShapeGeometry.Vertex(5000,2000),new ShapeGeometry.Vertex(2000,2000),new ShapeGeometry.Vertex(2000,5000),new ShapeGeometry.Vertex(0,5000));
  var wall=new SpaceGeometry.Obstacle(UUID.randomUUID(),"Wall","",SpaceGeometry.ObstacleType.WALL,new ShapeGeometry.BoxShape(100,2000,1000),new Position(1500,0,500),Orientation.XYZ,true);
  var column=new SpaceGeometry.Obstacle(UUID.randomUUID(),"Column","",SpaceGeometry.ObstacleType.CIRCULAR_COLUMN,new ShapeGeometry.Cylinder(100,2000,32),new Position(800,0,2500),Orientation.XYZ,true);
  var zone=new SpaceGeometry.Zone(UUID.randomUUID(),"Restricted","",SpaceGeometry.ZoneType.NO_PLACEMENT,List.of(new ShapeGeometry.Vertex(500,3500),new ShapeGeometry.Vertex(1500,3500),new ShapeGeometry.Vertex(1500,4500),new ShapeGeometry.Vertex(500,4500)),"#ff0000");
  var room=new Space(new Size(5000,3000,5000),100000,new SpaceGeometry.Definition(1,"L room","",floor,100,List.of(wall,column),List.of(zone)));
  assertTrue(SpaceGeometry.validate(room).isEmpty());
  assertFalse(SpaceGeometry.placementErrors(room,chair(45,false,1800,1800)).isEmpty());
  assertTrue(SpaceGeometry.placementErrors(room,chair(45,false,1200,600)).stream().anyMatch(e->e.contains("Wall")));
  assertTrue(SpaceGeometry.placementErrors(room,chair(37,false,600,2500)).stream().anyMatch(e->e.contains("Column")));
  assertTrue(SpaceGeometry.placementErrors(room,chair(37,false,600,3600)).stream().anyMatch(e->e.contains("Restricted")));
 }
}
