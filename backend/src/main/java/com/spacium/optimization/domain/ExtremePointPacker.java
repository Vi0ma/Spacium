package com.spacium.optimization.domain;

import com.spacium.geometry.Geometry;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.SpaceGeometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.PackingModel.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Deterministic decreasing-volume extreme-point heuristic, bounded by candidate/evaluation limits. */
public final class ExtremePointPacker {
    public static final String ID="EXTREME_POINT_MIXED_FOOTPRINT_V2";
    private static final Comparator<Position> POINT_ORDER=Comparator.comparingInt(Position::y).thenComparingInt(Position::z).thenComparingInt(Position::x);
    private final int maxPoints; private final long maxEvaluations;
    public ExtremePointPacker() { this(4096,2_000_000); }
    public ExtremePointPacker(int maxPoints,long maxEvaluations) {
        if(maxPoints<1 || maxPoints>100000 || maxEvaluations<1 || maxEvaluations>10000000) throw new IllegalArgumentException("Invalid packing search budget");
        this.maxPoints=maxPoints; this.maxEvaluations=maxEvaluations;
    }
    public List<Box> expand(List<Box> objects,List<Batch> batches) {
        if(objects==null || batches==null) throw new IllegalArgumentException("Inventory collections are required");
        if(objects.stream().anyMatch(Objects::isNull)) throw new IllegalArgumentException("Null object in inventory");
        var expanded=new ArrayList<>(objects);
        for(Batch batch:batches) {
            if(batch==null || batch.object()==null || batch.quantity()<1 || batch.quantity()>500 || (batch.object().locked() && batch.quantity()!=1))
                throw new IllegalArgumentException("Batch quantity must be 1–500; locked batches must contain one instance");
            Box b=batch.object();
            if(b.id()==null) throw new IllegalArgumentException("Batch object ID is required");
            if(expanded.size()+batch.quantity()>500) throw new IllegalArgumentException("At most 500 expanded instances are supported");
            for(int i=0;i<batch.quantity();i++) {
                UUID id=i==0?b.id():UUID.nameUUIDFromBytes((b.id()+"#"+i).getBytes(StandardCharsets.UTF_8));
                expanded.add(new Box(id,b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),b.stackable(),b.fragile(),b.orientation(),b.position(),b.locked(),b.unplaced(),b.instanceReference(),b.description(),b.geometry(),b.appearance(),b.furniture(),b.rotationYDegrees()));
            }
        }
        return List.copyOf(expanded);
    }
    public Result pack(Space space,List<Box> inventory) {
        long started=System.nanoTime();
        var definitions=Geometry.validateDefinitions(space,inventory);
        if(!definitions.isEmpty()) throw new IllegalArgumentException(String.join("; ",definitions));
        var structure=SpaceGeometry.prepare(space);
        var placed=new ArrayList<>(inventory.stream().filter(Box::locked).sorted(Comparator.comparing(b->b.id().toString())).toList());
        var lockedErrors=Geometry.validate(space,placed);
        if(!lockedErrors.isEmpty()) throw new IllegalArgumentException("Invalid locked arrangement: "+String.join("; ",lockedErrors));
        var remaining=inventory.stream().filter(b->!b.locked()).sorted(Comparator.<Box>comparingDouble(b->ShapeGeometry.volume(b.geometry())).reversed().thenComparing(b->b.id().toString())).toList();
        var points=new TreeSet<>(POINT_ORDER); points.add(new Position(0,0,0));
        for(Box b:placed) addPoints(points,b,space);
        prune(points,placed,space);
        boolean limited=trim(points); long evaluations=0, generated=0;
        var collisionChecks=new long[]{0};
        boolean mixed=inventory.stream().anyMatch(b->b.rotationYDegrees()!=null)||space.definition()!=null||inventory.stream().anyMatch(b->!ShapeGeometry.isBox(b.geometry()));
        long loaded=placed.stream().mapToLong(Box::weightGrams).sum();
        var unplaced=new ArrayList<Unplaced>();
        for(Box box:remaining) {
            if(loaded+box.weightGrams()>space.maxWeightGrams()) { unplaced.add(reject(box,Reason.WEIGHT_CAPACITY));continue; }
            var orientations=orientations(box);
            if(box.rotationYDegrees()==null&&orientations.stream().noneMatch(o->fitsDimensions(space.size(),box.size().oriented(o)))) {unplaced.add(reject(box,Reason.OVERSIZED));continue;}
            var candidates=new TreeSet<>(points);
            if(mixed) {
                var obstacles=new ArrayList<>(placed);
                if(space.definition()!=null)space.definition().obstacles().forEach(o->obstacles.add(SpaceGeometry.obstacleBox(o)));
                var added=ShapeCandidates.add(candidates,box,orientations,obstacles,space,maxPoints);
                if(space.definition()!=null) {
                    var anchors=new ArrayList<>(space.definition().footprint());
                    space.definition().zones().stream().filter(z->z.type()==SpaceGeometry.ZoneType.NO_PLACEMENT).forEach(z->anchors.addAll(z.footprint()));
                    int contactPairs=0;
                    boundary:for(var o:orientations) {
                        var local=com.spacium.geometry.Footprints.polygon(box.at(new Position(0,0,0),o)).getCoordinates();
                        for(var a:anchors)for(var v:local) {
                            if(++contactPairs>65536){limited=true;break boundary;}
                            int x=(int)Math.round(a.x()-v.x),z=(int)Math.round(a.z()-v.y);
                            if(x>=0&&z>=0&&x<space.size().width()&&z<space.size().depth()){candidates.add(new Position(x,0,z));if(candidates.size()>maxPoints){candidates.pollLast();limited=true;}}
                        }
                    }
                    limited|=trim(candidates);
                }
                limited|=added.limited();
            }
            generated+=candidates.size();
            Box chosen=null;
            search: for(Position point:candidates) for(Orientation orientation:orientations) {
                if(evaluations>=maxEvaluations) {limited=true;break search;}
                evaluations++;
                Box candidate=box.at(point,orientation);
                if(validCandidate(space,candidate,placed,collisionChecks,structure)) {chosen=candidate;break search;}
            }
            if(chosen==null) {unplaced.add(reject(box,evaluations>=maxEvaluations?Reason.SEARCH_BUDGET:Reason.NO_VALID_CANDIDATE));continue;}
            placed.add(chosen); loaded+=chosen.weightGrams();
            addPoints(points,chosen,space); prune(points,placed,space); limited|=trim(points);
        }
        var validation=new SolutionValidator().validate(space,inventory,placed,unplaced);
        if(!validation.valid()) throw new IllegalStateException("Generated solution failed validation: "+String.join("; ",validation.errors()));
        double available=SpaceGeometry.metrics(space).grossVolumeMm3(); double used=placed.stream().mapToDouble(b->ShapeGeometry.volume(b.geometry())).sum();
        var metrics=new Metrics(placed.size(),unplaced.size(),used,available,available-used,100.0*used/available,loaded,space.maxWeightGrams()-loaded);
        return new Result(ID,List.copyOf(placed),List.copyOf(unplaced),metrics,(System.nanoTime()-started)/1_000_000.0,evaluations,generated,collisionChecks[0],limited,validation,SpaceGeometry.metrics(space));
    }
    /** Enum order resolves symmetric orientation duplicates; remaining orientations favor low height then shallow depth. */
    public List<Orientation> orientations(Box b) {
        if(b.rotationYDegrees()!=null)return List.of(b.orientation());
        var unique=new LinkedHashMap<Size,Orientation>();
        if(b.furniture()!=null||!ShapeGeometry.isBox(b.geometry()))return Arrays.stream(Orientation.values()).filter(b.allowedOrientations()::contains).toList();
        for(Orientation o:Orientation.values()) if(b.allowedOrientations().contains(o)) unique.putIfAbsent(b.size().oriented(o),o);
        return unique.values().stream().sorted(Comparator.<Orientation>comparingInt(o->b.size().oriented(o).height())
            .thenComparingInt(o->b.size().oriented(o).depth()).thenComparingInt(o->b.size().oriented(o).width()).thenComparingInt(Enum::ordinal)).toList();
    }
    private boolean validCandidate(Space space,Box b,List<Box> placed,long[] collisionChecks,SpaceGeometry.Prepared structure) {
        Size s=b.size().oriented(b.orientation()); Position p=b.position();
        return com.spacium.geometry.Footprints.insideEnvelope(b,space) && (b.rotationYDegrees()!=null || (long)p.x()+s.width()<=space.size().width()) && (long)p.y()+s.height()<=space.size().height() && (b.rotationYDegrees()!=null || (long)p.z()+s.depth()<=space.size().depth())
            && Geometry.supported(b,placed) && placed.stream().noneMatch(other->{collisionChecks[0]++;return Geometry.overlaps(b,other);}) && SpaceGeometry.placementErrors(structure,b).isEmpty();
    }
    private boolean fitsDimensions(Size space,Size box) {return box.width()<=space.width() && box.height()<=space.height() && box.depth()<=space.depth();}
    private void addPoints(NavigableSet<Position> points,Box box,Space space) {
        Position p=box.position(); Size s=box.size().oriented(box.orientation());
        for(Position face:List.of(new Position(p.x()+s.width(),p.y(),p.z()),new Position(p.x(),p.y()+s.height(),p.z()),new Position(p.x(),p.y(),p.z()+s.depth()))) {
            for(Position projected:List.of(face,new Position(face.x(),0,face.z()),new Position(face.x(),face.y(),0),new Position(0,face.y(),face.z()),new Position(face.x(),0,0),new Position(0,0,face.z()),new Position(0,face.y(),0)))
                if(projected.x()<space.size().width() && projected.y()<space.size().height() && projected.z()<space.size().depth()) points.add(projected);
        }
    }
    private void prune(NavigableSet<Position> points,List<Box> placed,Space space) {
        points.removeIf(p->p.x()<0 || p.y()<0 || p.z()<0 || p.x()>=space.size().width() || p.y()>=space.size().height() || p.z()>=space.size().depth() || placed.stream().anyMatch(b->{
            if(!ShapeGeometry.isBox(b.geometry()))return false;
            Size s=b.size().oriented(b.orientation()); Position q=b.position();
            return p.x()>=q.x() && p.x()<(long)q.x()+s.width() && p.y()>=q.y() && p.y()<(long)q.y()+s.height() && p.z()>=q.z() && p.z()<(long)q.z()+s.depth();
        }));
    }
    private boolean trim(NavigableSet<Position> points) {boolean trimmed=points.size()>maxPoints;while(points.size()>maxPoints)points.pollLast();return trimmed;}
    private Unplaced reject(Box b,Reason reason) {
        String explanation=switch(reason) {
            case WEIGHT_CAPACITY->"Remaining payload cannot accommodate this object's weight";
            case OVERSIZED->"No allowed orientation fits the space dimensions";
            case SEARCH_BUDGET->"Configured search budget reached; placement was not proven impossible";
            case NO_VALID_CANDIDATE->"No collision-free, fully supported candidate found by this heuristic";
        };
        return new Unplaced(b.asUnplaced(),reason,explanation);
    }
}
