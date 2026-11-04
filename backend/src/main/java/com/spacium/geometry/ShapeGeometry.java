package com.spacium.geometry;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.spacium.geometry.Geometry.*;
import java.util.*;

/** Source geometry in integer millimeters, separate from instance metadata/pose and derived AABB. */
public final class ShapeGeometry {
    private ShapeGeometry() {}
    public static final int MAX_VERTICES=128;
    @JsonTypeInfo(use=JsonTypeInfo.Id.NAME,property="type")
    @JsonSubTypes({@JsonSubTypes.Type(value=BoxShape.class,name="BOX"),@JsonSubTypes.Type(value=Cylinder.class,name="CYLINDER"),
        @JsonSubTypes.Type(value=Prism.class,name="PRISM"),@JsonSubTypes.Type(value=ExtrudedPolygon.class,name="EXTRUDED_POLYGON")})
    public sealed interface Definition permits BoxShape,Cylinder,Prism,ExtrudedPolygon {}
    public record BoxShape(int width,int height,int depth) implements Definition {}
    public record Cylinder(int radius,int height,int segments) implements Definition {}
    public record Vertex(int x,int z) {}
    public record Prism(List<Vertex> vertices,int height,boolean closed) implements Definition {
        public Prism {vertices=vertices==null?List.of():List.copyOf(vertices);}
    }
    public record ExtrudedPolygon(List<Vertex> vertices,int height,boolean closed) implements Definition {
        public ExtrudedPolygon {vertices=vertices==null?List.of():List.copyOf(vertices);}
    }
    public enum Finish { MATTE,GLOSS }
    public record Appearance(String color,Finish finish) {
        public Appearance {color=color==null?"#dba968":color;finish=finish==null?Finish.MATTE:finish;}
    }
    public static boolean isBox(Definition shape) {return shape instanceof BoxShape;}
    public static Definition legacy(Size size) {return size==null?new BoxShape(0,0,0):new BoxShape(size.width(),size.height(),size.depth());}
    public static List<Vertex> vertices(Definition shape) {
        return switch(shape){case Prism p->p.vertices();case ExtrudedPolygon p->p.vertices();default->List.of();};
    }
    public static int height(Definition shape) {
        return switch(shape){case BoxShape b->b.height();case Cylinder c->c.height();case Prism p->p.height();case ExtrudedPolygon p->p.height();};
    }
    public static Size bounds(Definition shape) {
        return switch(shape){
            case BoxShape b->new Size(b.width(),b.height(),b.depth());
            case Cylinder c->new Size(c.radius()*2,c.height(),c.radius()*2);
            default->new Size(vertices(shape).stream().mapToInt(Vertex::x).max().orElse(0),height(shape),vertices(shape).stream().mapToInt(Vertex::z).max().orElse(0));
        };
    }
    public static double volume(Definition shape) {
        return switch(shape){case BoxShape b->(double)b.width()*b.height()*b.depth();case Cylinder c->Math.PI*c.radius()*c.radius()*c.height();default->Math.abs(twiceArea(vertices(shape)))/2.0*height(shape);};
    }
    private static boolean positive(int n){return n>0;}
    public static List<String> validate(Definition shape) {
        var errors=new ArrayList<String>();if(shape==null){errors.add("Geometry definition is required");return errors;}
        if(!positive(height(shape)))errors.add("Height must be 1–1,000,000 mm");
        if(shape instanceof BoxShape b){if(!positive(b.width())||!positive(b.depth()))errors.add("Box dimensions must be 1–1,000,000 mm");return errors;}
        if(shape instanceof Cylinder c){if(c.radius()<1||c.radius()>Integer.MAX_VALUE/2)errors.add("Cylinder radius must be 1–500,000 mm");if(c.segments()<8||c.segments()>128)errors.add("Cylinder tessellation must be 8–128 segments");return errors;}
        var points=vertices(shape);boolean closed=shape instanceof Prism p?p.closed():((ExtrudedPolygon)shape).closed();
        if(!closed)errors.add("Close the polygon before saving");
        if(points.size()<3||points.size()>MAX_VERTICES){errors.add("Polygon needs 3–"+MAX_VERTICES+" vertices");return errors;}
        if(points.stream().anyMatch(p->p.x()<0||p.z()<0)){errors.add("Coordinates must be nonnegative representable integer millimeters");return errors;}
        if(points.stream().mapToInt(Vertex::x).min().orElse(0)!=0||points.stream().mapToInt(Vertex::z).min().orElse(0)!=0)errors.add("Normalize the footprint so minimum X and Z are zero");
        if(new HashSet<>(points).size()!=points.size())errors.add("Vertices must be distinct; do not repeat the closing vertex");
        if(twiceArea(points)==0)errors.add("Polygon must have nonzero area");
        int n=points.size();
        for(int i=0;i<n;i++){
            Vertex a=points.get(i),b=points.get((i+1)%n),c=points.get((i+2)%n);
            if(a.equals(b)||cross(a,b,c)==0)errors.add("Remove zero-length or collinear polygon segments");
            for(int j=i+1;j<n;j++){
                if(j==i+1||i==0&&j==n-1)continue;
                if(intersects(a,b,points.get(j),points.get((j+1)%n)))errors.add("Polygon edges must not intersect or touch");
            }
        }
        return errors.stream().distinct().toList();
    }
    private static double twiceArea(List<Vertex> p){java.math.BigInteger sum=java.math.BigInteger.ZERO;for(int i=0;i<p.size();i++){var a=p.get(i);var b=p.get((i+1)%p.size());sum=sum.add(java.math.BigInteger.valueOf(a.x()).multiply(java.math.BigInteger.valueOf(b.z()))).subtract(java.math.BigInteger.valueOf(b.x()).multiply(java.math.BigInteger.valueOf(a.z())));}return sum.doubleValue();}
    private static long cross(Vertex a,Vertex b,Vertex c){return (long)(b.x()-a.x())*(c.z()-a.z())-(long)(b.z()-a.z())*(c.x()-a.x());}
    private static boolean on(Vertex a,Vertex b,Vertex p){return cross(a,b,p)==0&&p.x()>=Math.min(a.x(),b.x())&&p.x()<=Math.max(a.x(),b.x())&&p.z()>=Math.min(a.z(),b.z())&&p.z()<=Math.max(a.z(),b.z());}
    private static boolean intersects(Vertex a,Vertex b,Vertex c,Vertex d){long x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);return Long.signum(x)*Long.signum(y)<0&&Long.signum(z)*Long.signum(w)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
}
