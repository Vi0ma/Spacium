package com.spacium.geometry;

import com.spacium.geometry.Geometry.*;
import org.locationtech.jts.geom.*;
import java.util.*;

/** Millimeters. Circles use a circumscribed 64-gon (radial excess <= 0.1206%). */
public final class Footprints {
    private Footprints() {}
    public static final double AREA_EPS=1e-6;
    private static final GeometryFactory FACTORY=new GeometryFactory();
    public static Polygon polygon(Box b) {
        var errors=ShapeGeometry.validate(b.geometry());
        if(!errors.isEmpty())throw new IllegalArgumentException("Invalid footprint: "+String.join("; ",errors));
        var points=new ArrayList<Coordinate>();
        Size s=b.size().oriented(b.orientation());
        if(ShapeGeometry.isBox(b.geometry())) {
            points.add(new Coordinate(0,0));points.add(new Coordinate(s.width(),0));
            points.add(new Coordinate(s.width(),s.depth()));points.add(new Coordinate(0,s.depth()));
        } else if(b.geometry() instanceof ShapeGeometry.Cylinder c) {
            double r=c.radius()/Math.cos(Math.PI/64);
            for(int i=0;i<64;i++){double a=2*Math.PI*(i+.5)/64;points.add(new Coordinate(c.radius()+r*Math.cos(a),c.radius()+r*Math.sin(a)));}
        } else for(var v:ShapeGeometry.vertices(b.geometry()))
            points.add(b.orientation()==Orientation.ZYX?new Coordinate(v.z(),b.size().width()-v.x()):new Coordinate(v.x(),v.z()));
        double angle=Math.toRadians(b.rotationYDegrees()==null?0:b.rotationYDegrees()),c=Math.cos(angle),sn=Math.sin(angle);
        for(var p:points){double x=p.x-s.width()/2.0,z=p.y-s.depth()/2.0;p.x=s.width()/2.0+x*c+z*sn+b.position().x();p.y=s.depth()/2.0-x*sn+z*c+b.position().z();}
        points.add(new Coordinate(points.getFirst()));
        var polygon=FACTORY.createPolygon(points.toArray(Coordinate[]::new));
        if(!polygon.isValid())throw new IllegalArgumentException("Invalid footprint topology for "+b.name());
        return polygon;
    }
    public static boolean insideEnvelope(Box b,Space space) {
        if(b.rotationYDegrees()==null)return true;
        var e=polygon(b).getEnvelopeInternal();
        return e.getMinX()>=-1e-7&&e.getMinY()>=-1e-7&&e.getMaxX()<=space.size().width()+1e-7&&e.getMaxY()<=space.size().depth()+1e-7;
    }
    public static boolean overlaps(Box a,Box b) {
        try { return polygon(a).intersection(polygon(b)).getArea()>AREA_EPS; }
        catch(TopologyException ex){throw new IllegalArgumentException("Footprint topology calculation failed; arrangement cannot be validated",ex);}
    }
}
