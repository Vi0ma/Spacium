package com.spacium.geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.*;
import com.spacium.geometry.SpaceGeometry.*;
import com.spacium.optimization.domain.ExtremePointPacker;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class CustomSpaceTest {
 static List<Vertex> l(){return List.of(new Vertex(0,0),new Vertex(3000,0),new Vertex(3000,1000),new Vertex(1000,1000),new Vertex(1000,3000),new Vertex(0,3000));}
 static Space room(List<Obstacle> o,List<Zone> z){return new Space(new Size(3000,2800,3000),100000,new SpaceGeometry.Definition(1,"L room","",l(),100,o,z));}
 static Box box(int x,int z){return new Box(UUID.randomUUID(),"Carton","SKU",new Size(200,200,200),100,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(x,0,z));}
 static Obstacle column(boolean circle){return new Obstacle(UUID.randomUUID(),"Column","",circle?ObstacleType.CIRCULAR_COLUMN:ObstacleType.WALL,circle?new Cylinder(100,2800,24):new BoxShape(200,2800,200),new Position(400,0,400),Orientation.XYZ,false);}
 static Zone zone(ZoneType type){return new Zone(UUID.randomUUID(),"Passage","",type,List.of(new Vertex(0,0),new Vertex(1000,0),new Vertex(1000,200),new Vertex(0,200)),"#e56c69");}
 @Test void legacyCompatible(){assertTrue(Geometry.validate(new Space(new Size(1000,1000,1000),1000),List.of(box(0,0))).isEmpty());}
 @Test void actualAreaVolume(){var m=SpaceGeometry.metrics(room(List.of(),List.of()));assertEquals(5000000,m.grossFloorAreaMm2());assertEquals(14000000000d,m.grossVolumeMm3());}
 @Test void rejectsEnvelopeRecess(){assertFalse(Geometry.validate(room(List.of(),List.of()),List.of(box(1500,1500))).isEmpty());assertTrue(Geometry.validate(room(List.of(),List.of()),List.of(box(800,1000))).isEmpty());}
 @Test void invalidFloor(){var d=new SpaceGeometry.Definition(1,"Bad","",List.of(new Vertex(0,0),new Vertex(3000,3000),new Vertex(0,3000),new Vertex(3000,0)),100,List.of(),List.of());assertFalse(SpaceGeometry.validate(new Space(new Size(3000,2800,3000),1000,d)).isEmpty());}
 @Test void structuralCollisionAndTouch(){var s=room(List.of(column(false)),List.of());assertFalse(Geometry.validate(s,List.of(box(400,400))).isEmpty());assertTrue(Geometry.validate(s,List.of(box(200,400))).isEmpty());}
 @Test void circularColumnUsesFootprint(){var s=room(List.of(column(true)),List.of());assertFalse(Geometry.validate(s,List.of(box(400,400))).isEmpty());assertTrue(Geometry.validate(s,List.of(box(600,400))).isEmpty());}
 @Test void zonesAreFullHeightAndVisualOnly(){assertFalse(Geometry.validate(room(List.of(),List.of(zone(ZoneType.NO_PLACEMENT))),List.of(box(0,0))).isEmpty());assertTrue(Geometry.validate(room(List.of(),List.of(zone(ZoneType.VISUAL_ZONE))),List.of(box(0,0))).isEmpty());}
 @Test void unionDoesNotDoubleCount(){var z=zone(ZoneType.NO_PLACEMENT);var other=new Zone(UUID.randomUUID(),"Overlap","",z.type(),z.footprint(),z.color());assertEquals(4800000,SpaceGeometry.metrics(room(List.of(),List.of(z,other))).usableFloorAreaMm2());}
 @Test void mixedPackingRespectsRoom(){var s=room(List.of(column(true)),List.of(zone(ZoneType.NO_PLACEMENT)));var a=new ArrayList<Box>();for(int i=0;i<12;i++)a.add(box(0,0));var result=new ExtremePointPacker().pack(s,a);assertTrue(result.validation().valid());assertEquals(12,result.placements().size());assertTrue(Geometry.validate(s,result.placements()).isEmpty());assertEquals(a.stream().map(Box::id).collect(java.util.stream.Collectors.toSet()),result.placements().stream().map(Box::id).collect(java.util.stream.Collectors.toSet()));}
 @Test void mixedGeometriesAndDeterminism(){var s=room(List.of(column(false)),List.of(zone(ZoneType.NO_PLACEMENT)));var a=List.of(FootprintsTest.object(301,new Cylinder(100,300,24),0,0,0,false),FootprintsTest.object(302,new Prism(List.of(new Vertex(0,0),new Vertex(300,0),new Vertex(0,300)),200,true),0,0,0,false),FootprintsTest.object(303,new ExtrudedPolygon(FootprintsTest.L,200,true),0,0,0,false),box(0,0));var packer=new ExtremePointPacker();var r=packer.pack(s,a);assertEquals(4,r.placements().size());assertTrue(r.validation().valid());assertEquals(r.placements(),packer.pack(s,a).placements());}
 @Test void lockedInventoryAndUnplacedAreRetained(){var fixed=box(0,1000);fixed=new Box(fixed.id(),fixed.name(),fixed.sku(),fixed.size(),fixed.weightGrams(),fixed.allowedOrientations(),true,false,fixed.orientation(),fixed.position(),true,false);var huge=FootprintsTest.object(304,new BoxShape(4000,200,4000),0,0,0,false);var r=new ExtremePointPacker().pack(room(List.of(),List.of()),List.of(fixed,huge));assertEquals(List.of(fixed),r.placements());assertEquals(huge.id(),r.unplaced().getFirst().object().id());}
 @Test void obstacleDoesNotProvideSupport(){var o=column(false);var s=room(List.of(o),List.of());var b=box(400,400).at(new Position(400,200,400),Orientation.XYZ);assertFalse(Geometry.validate(s,List.of(b)).isEmpty());}
 @Test void supportedBoxStackingSurvives(){var base=box(0,1000);var upper=box(0,1000).at(new Position(0,200,1000),Orientation.XYZ);assertTrue(Geometry.validate(room(List.of(),List.of()),List.of(base,upper)).isEmpty());}
 @Test void customShapesRemainFloorOnly(){var b=FootprintsTest.object(305,new Cylinder(100,200,24),0,200,1000,false);assertFalse(Geometry.validate(room(List.of(),List.of()),List.of(b)).isEmpty());}
 @Test void invalidZonesAndObstacleHeightsReject(){var o=column(false);o=new Obstacle(o.id(),o.name(),o.description(),o.type(),new BoxShape(200,3000,200),o.position(),o.orientation(),false);assertFalse(SpaceGeometry.validate(room(List.of(o),List.of())).isEmpty());var z=new Zone(UUID.randomUUID(),"Bad","",ZoneType.NO_PLACEMENT,List.of(new Vertex(1500,1500),new Vertex(2000,1500),new Vertex(2000,2000),new Vertex(1500,2000)),"#dd5555");assertFalse(SpaceGeometry.validate(room(List.of(),List.of(z))).isEmpty());}
}
