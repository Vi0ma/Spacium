package com.spacium.optimization.domain;

import com.spacium.geometry.Footprints;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.Geometry.*;
import java.util.*;

/** Vertex contact translations expose recesses; envelope contacts retain the original extreme points. */
final class ShapeCandidates {
    private ShapeCandidates() {}
    record Generated(long count,boolean limited) {}
    static Generated add(NavigableSet<Position> points,Box moving,List<Orientation> orientations,List<Box> placed,Space space,int limit,AlternativeBudget budget) {
        long generated=0;int pairs=0;
        var details=new TreeSet<Position>(points.comparator());
        boolean limited=false;
        for(var o:orientations){
            var s=moving.size().oriented(o);
            for(int x:new int[]{0,space.size().width()-s.width()})for(int z:new int[]{0,space.size().depth()-s.depth()}) {
                if (budget != null) budget.contact();
                generated+=offer(points,x,z,space,limit);
            }
            if (budget != null) budget.contact();
            var local=Footprints.polygon(moving.at(new Position(0,0,0),o)).getCoordinates();
            for(var obstacle:placed){
                var q=obstacle.position();var t=obstacle.size().oriented(obstacle.orientation());
                // Edges/envelopes: align either side of the moving footprint with each obstacle side.
                for(int x:new int[]{q.x()-s.width(),q.x(),q.x()+t.width()-s.width(),q.x()+t.width()})
                    for(int z:new int[]{q.z()-s.depth(),q.z(),q.z()+t.depth()-s.depth(),q.z()+t.depth()}) {
                        if (budget != null) budget.contact();
                        generated+=offer(points,x,z,space,limit);
                    }
                if (pairs >= 65536) { limited = true; continue; }
                if (budget != null) budget.contact();
                var world=Footprints.polygon(obstacle).getCoordinates();
                contact: for(int i=0;i<world.length-1;i+=obstacle.geometry() instanceof ShapeGeometry.Cylinder?8:1)
                    for(int j=0;j<local.length-1;j+=moving.geometry() instanceof ShapeGeometry.Cylinder?8:1){
                    if(++pairs>65536){limited=true;break contact;}
                    if (budget != null) budget.contact();
                    // Both rounding directions are needed: stored positions are whole millimeters.
                    double x=world[i].x-local[j].x,z=world[i].y-local[j].y;
                    for(int px:new int[]{(int)Math.floor(x),(int)Math.ceil(x)})
                        for(int pz:new int[]{(int)Math.floor(z),(int)Math.ceil(z)})generated+=offer(details,px,pz,space,Math.max(1,limit/2));
                }
            }
        }
        limited|=points.size()>=limit||details.size()>=Math.max(1,limit/2);
        // Keep coarse envelope contacts even when fine curved contacts exhaust their own budget.
        for(var p:details)if(points.size()<limit)points.add(p);else {limited=true;break;}
        return new Generated(generated,limited);
    }
    private static int offer(NavigableSet<Position> points,int x,int z,Space space,int limit){
        if(x<0||z<0||x>=space.size().width()||z>=space.size().depth())return 0;
        boolean added=points.add(new Position(x,0,z));
        if(points.size()>limit)points.pollLast();
        return added?1:0;
    }
}
