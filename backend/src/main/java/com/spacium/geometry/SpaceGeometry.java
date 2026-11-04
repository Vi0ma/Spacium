package com.spacium.geometry;

import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.Vertex;
import org.locationtech.jts.geom.*;
import org.locationtech.jts.operation.union.UnaryUnionOp;
import java.util.*;

/** Version 1: simple floor polygon; NO_PLACEMENT zones span the full usable height. */
public final class SpaceGeometry {
    private SpaceGeometry() {}
    public enum ObstacleType { RECTANGULAR_COLUMN, CIRCULAR_COLUMN, BLOCK, WALL }
    public enum ZoneType { NO_PLACEMENT, VISUAL_ZONE }
    public record Obstacle(UUID id,String name,String description,ObstacleType type,ShapeGeometry.Definition geometry,Geometry.Position position,Orientation orientation,boolean locked) {}
    public record Zone(UUID id,String name,String description,ZoneType type,List<Vertex> footprint,String color,Boolean closed) {
 public Zone(UUID id,String name,String description,ZoneType type,List<Vertex> footprint,String color){this(id,name,description,type,footprint,color,true);}
 }
    public record Definition(int version,String name,String description,List<Vertex> footprint,int wallThickness,List<Obstacle> obstacles,List<Zone> zones,Boolean closed) {
 public Definition(int version,String name,String description,List<Vertex> footprint,int wallThickness,List<Obstacle> obstacles,List<Zone> zones){this(version,name,description,footprint,wallThickness,obstacles,zones,true);}

        public Definition { footprint=footprint==null?List.of():List.copyOf(footprint);obstacles=obstacles==null?List.of():List.copyOf(obstacles);zones=zones==null?List.of():List.copyOf(zones); }
    }
    private static final GeometryFactory FACTORY=new GeometryFactory();
    public static Polygon polygon(List<Vertex> vertices) {
        var coords=new ArrayList<Coordinate>();for(var v:vertices)coords.add(new Coordinate(v.x(),v.z()));
        coords.add(new Coordinate(coords.getFirst()));return FACTORY.createPolygon(coords.toArray(Coordinate[]::new));
    }
    public static List<String> polygonErrors(List<Vertex> points,boolean normalized) {
        if(points==null||points.size()<3||points.size()>128||points.stream().anyMatch(Objects::isNull))return List.of("Polygon needs 3?128 finite integer vertices");
        if(points.stream().anyMatch(v->v.x()<0||v.x()>1000000||v.z()<0||v.z()>1000000))return List.of("Polygon coordinates must be 0?1,000,000 mm");
        int x=normalized?0:points.stream().mapToInt(Vertex::x).min().orElse(0),z=normalized?0:points.stream().mapToInt(Vertex::z).min().orElse(0);
        return ShapeGeometry.validate(new ShapeGeometry.ExtrudedPolygon(points.stream().map(v->new Vertex(v.x()-x,v.z()-z)).toList(),1,true));
    }
    public static Box obstacleBox(Obstacle o) {
        return new Box(o.id(),o.name(),"STRUCTURE",ShapeGeometry.bounds(o.geometry()),1,Set.of(Orientation.XYZ,Orientation.ZYX),false,false,o.orientation(),o.position(),true,false,"",o.description(),o.geometry(),null);
    }
    private static boolean text(String s,int max,boolean required){return s!=null&&s.length()<=max&&(!required||!s.isBlank());}
    public static List<String> validate(Space space) {
        if(space==null||space.definition()==null)return List.of();
        var d=space.definition();var errors=new ArrayList<String>();
        if(d.version()!=1)errors.add("Unsupported space definition version");
        if(!text(d.name(),120,true)||!text(d.description(),2000,false))errors.add("Space needs a name (120 characters) and description (2000 characters)");
        if(Boolean.FALSE.equals(d.closed()))errors.add("Close the floorplan before saving");
        errors.addAll(polygonErrors(d.footprint(),true));
        if(d.wallThickness()<1||d.wallThickness()>1000)errors.add("Visual wall thickness must be 1?1000 mm");
        if(d.obstacles().size()>100||d.zones().size()>100)errors.add("At most 100 obstacles and 100 zones are supported");
        if(!errors.isEmpty())return errors;
        var floor=polygon(d.footprint());
        if(space.size()==null||floor.getEnvelopeInternal().getMaxX()!=space.size().width()||floor.getEnvelopeInternal().getMaxY()!=space.size().depth())errors.add("Space envelope must match the floorplan bounds");
        var ids=new HashSet<UUID>();
        for(var o:d.obstacles()) {
            if(o==null){errors.add("Missing obstacle");continue;}
            if(o.id()==null||!ids.add(o.id())||!text(o.name(),120,true)||!text(o.description(),2000,false)||o.type()==null)errors.add("Invalid obstacle identity or metadata");
            var shapeErrors=ShapeGeometry.validate(o.geometry());errors.addAll(shapeErrors);
            if(o.position()==null||o.orientation()==null||o.orientation()!=Orientation.XYZ&&o.orientation()!=Orientation.ZYX){errors.add("Obstacles require upright orientation and a position");continue;}
            if(!shapeErrors.isEmpty())continue;
            if(o.type()==ObstacleType.CIRCULAR_COLUMN?!(o.geometry() instanceof ShapeGeometry.Cylinder):!ShapeGeometry.isBox(o.geometry()))errors.add("Obstacle type does not match geometry");
            var b=obstacleBox(o);var s=b.size().oriented(b.orientation());var p=b.position();
            if(p.x()<0||p.y()<0||p.z()<0||(long)p.y()+s.height()>space.size().height()||Footprints.polygon(b).difference(floor).getArea()>Footprints.AREA_EPS)errors.add(o.name()+": obstacle outside usable space");
        }
        for(var z:d.zones()) {
            if(z==null){errors.add("Missing zone");continue;}
            if(z.id()==null||!ids.add(z.id())||!text(z.name(),120,true)||!text(z.description(),2000,false)||z.type()==null||z.color()==null||!z.color().matches("#[0-9a-fA-F]{6}"))errors.add("Invalid zone identity, type or color");
            if(Boolean.FALSE.equals(z.closed()))errors.add("Close the zone before saving");
            var es=polygonErrors(z.footprint(),false);errors.addAll(es);
            if(es.isEmpty()&&polygon(z.footprint()).difference(floor).getArea()>Footprints.AREA_EPS)errors.add(z.name()+": zone outside usable space");
        }
        return errors;
    }
    public record Prepared(Polygon floor,org.locationtech.jts.geom.prep.PreparedGeometry preparedFloor,List<Box> obstacles,List<Polygon> footprints,List<Zone> zones,List<Polygon> zoneFootprints) {}
    public static Prepared prepare(Space s) {
        if(s.definition()==null)return null;var d=s.definition();var obstacles=d.obstacles().stream().map(SpaceGeometry::obstacleBox).toList();var zones=d.zones().stream().filter(z->z.type()==ZoneType.NO_PLACEMENT).toList();
        var floor=polygon(d.footprint());
        return new Prepared(floor,org.locationtech.jts.geom.prep.PreparedGeometryFactory.prepare(floor),obstacles,obstacles.stream().map(Footprints::polygon).toList(),zones,zones.stream().map(z->polygon(z.footprint())).toList());
    }
    public static List<String> placementErrors(Space space,Box b) {return placementErrors(prepare(space),b);}
    public static List<String> placementErrors(Prepared p,Box b) {
        if(p==null)return List.of();
        try {
            var errors=new ArrayList<String>();var occupied=Footprints.polygon(b);
            if(!p.preparedFloor().covers(occupied)&&occupied.difference(p.floor()).getArea()>Footprints.AREA_EPS)errors.add(b.name()+": outside the actual floorplan");
            var size=b.size().oriented(b.orientation());
            for(int i=0;i<p.obstacles().size();i++) {var o=p.obstacles().get(i);var footprint=p.footprints().get(i);
                if(b.position().y()<(long)o.position().y()+o.size().height()&&o.position().y()<(long)b.position().y()+size.height()&&occupied.getEnvelopeInternal().intersects(footprint.getEnvelopeInternal())&&occupied.intersection(footprint).getArea()>Footprints.AREA_EPS)errors.add(b.name()+": collides with structural obstacle "+o.name());
            }
            for(int i=0;i<p.zones().size();i++){var footprint=p.zoneFootprints().get(i);if(occupied.getEnvelopeInternal().intersects(footprint.getEnvelopeInternal())&&occupied.intersection(footprint).getArea()>Footprints.AREA_EPS)errors.add(b.name()+": occupies prohibited zone "+p.zones().get(i).name());}
            return errors;
        } catch(TopologyException ex){throw new IllegalArgumentException("Space topology calculation failed; placement cannot be validated",ex);}
    }
    public record Metrics(double grossFloorAreaMm2,double usableFloorAreaMm2,int heightMm,double grossVolumeMm3,double usableVolumeApproxMm3,String approximation) {}
    public static Metrics metrics(Space s) {
        if(s.definition()==null){double area=(double)s.size().width()*s.size().depth();return new Metrics(area,area,s.size().height(),area*s.size().height(),area*s.size().height(),"Rectangular envelope");}
        var d=s.definition();var floor=polygon(d.footprint());var exclusions=new ArrayList<org.locationtech.jts.geom.Geometry>();
        for(var o:d.obstacles())exclusions.add(Footprints.polygon(obstacleBox(o)));
        for(var z:d.zones())if(z.type()==ZoneType.NO_PLACEMENT)exclusions.add(polygon(z.footprint()));
        double usable=exclusions.isEmpty()?floor.getArea():floor.difference(UnaryUnionOp.union(exclusions)).getArea();
        return new Metrics(floor.getArea(),usable,s.size().height(),floor.getArea()*s.size().height(),usable*s.size().height(),"Conservative full-height extrusion of usable floor: obstacle footprints deducted through full height; unions avoid double counting");
    }
}
