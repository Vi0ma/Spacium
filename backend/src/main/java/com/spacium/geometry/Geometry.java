package com.spacium.geometry;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;

/** Integer millimeters; positions are minimum corners. X width, Y up, Z depth. */
public final class Geometry {
    private Geometry() {}
    public enum Orientation { XYZ, XZY, YXZ, YZX, ZXY, ZYX }
    /** Stable JSON and iteration order across JVM restarts, while retaining invalid nulls for validation. */
    public static Set<Orientation> canonicalOrientations(Set<Orientation> input) {
        if(input==null || input.stream().anyMatch(Objects::isNull)) return input;
        var ordered=EnumSet.noneOf(Orientation.class);ordered.addAll(input);
        return Collections.unmodifiableSet(ordered);
    }
    public record Size(@Min(1) int width, @Min(1) int height,
                       @Min(1) int depth) {
        public Size oriented(Orientation o) {
            return switch(o) {
                case XYZ -> this; case XZY -> new Size(width,depth,height);
                case YXZ -> new Size(height,width,depth); case YZX -> new Size(height,depth,width);
                case ZXY -> new Size(depth,width,height); case ZYX -> new Size(depth,height,width);
            };
        }
    }
    public record Space(@NotNull @Valid Size size, @Min(1) @Max(1000000000000L) long maxWeightGrams, @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) SpaceGeometry.Definition definition) {
        public Space(Size size,long maxWeightGrams){this(size,maxWeightGrams,null);}
    }
    public record Position(@Min(0) @Max(1000000) int x, @Min(0) @Max(1000000) int y,
                           @Min(0) @Max(1000000) int z) {}
    public record Box(@NotNull UUID id, @NotBlank @jakarta.validation.constraints.Size(max=120) String name,
                      @NotBlank @jakarta.validation.constraints.Size(max=80) String sku, @NotNull @Valid Size size,
                      @Min(1) @Max(1000000000) long weightGrams,
                      @NotEmpty Set<@NotNull Orientation> allowedOrientations,
                      boolean stackable, boolean fragile,
                      @NotNull Orientation orientation, @NotNull @Valid Position position,
                      boolean locked, boolean unplaced,
                      @jakarta.validation.constraints.Size(max=80) String instanceReference,
                      @jakarta.validation.constraints.Size(max=2000) String description,
                      ShapeGeometry.Definition geometry, ShapeGeometry.Appearance appearance,
                      @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) com.spacium.furniture.Furniture.Reference furniture, @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) Double rotationYDegrees) {
        public Box {
            allowedOrientations=canonicalOrientations(allowedOrientations);
            if(rotationYDegrees!=null) {
                if(!Double.isFinite(rotationYDegrees))throw new IllegalArgumentException("Rotation must be finite");
                if(furniture==null)throw new IllegalArgumentException("Continuous rotation is only supported for furniture");
                rotationYDegrees=rotationYDegrees%360;
                if(rotationYDegrees<0)rotationYDegrees+=360;
                if(rotationYDegrees==0)rotationYDegrees=0.0;
            }
            // Older JSON snapshots have neither field. Keep library templates separate.
            instanceReference=instanceReference==null?"":instanceReference;
            description=description==null?"":description;
            geometry=geometry==null&&furniture==null?ShapeGeometry.legacy(size):geometry;
            appearance=appearance==null?new ShapeGeometry.Appearance(null,null):appearance;
        }
        public Box(UUID id,String name,String sku,Size size,long weightGrams,Set<Orientation> allowedOrientations,boolean stackable,boolean fragile,Orientation orientation,Position position,boolean locked,boolean unplaced,String instanceReference,String description,ShapeGeometry.Definition geometry,ShapeGeometry.Appearance appearance,com.spacium.furniture.Furniture.Reference furniture) {
            this(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,position,locked,unplaced,instanceReference,description,geometry,appearance,furniture,null);
        }
        public Box(UUID id,String name,String sku,Size size,long weightGrams,Set<Orientation> allowedOrientations,boolean stackable,boolean fragile,Orientation orientation,Position position,boolean locked,boolean unplaced,String instanceReference,String description,ShapeGeometry.Definition geometry,ShapeGeometry.Appearance appearance) {
            this(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,position,locked,unplaced,instanceReference,description,geometry,appearance,null);
        }
        public Box(UUID id, String name, String sku, Size size, long weightGrams,
                   Set<Orientation> allowedOrientations, boolean stackable, boolean fragile,
                   Orientation orientation, Position position, boolean locked, boolean unplaced,String instanceReference,String description) {
            this(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,position,locked,unplaced,instanceReference,description,null,null);
        }
        public Box(UUID id, String name, String sku, Size size, long weightGrams,
                   Set<Orientation> allowedOrientations, boolean stackable, boolean fragile,
                   Orientation orientation, Position position, boolean locked, boolean unplaced) {
            this(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,position,locked,unplaced,"","");
        }
        // Source compatibility; missing JSON flags also default to false for existing records.
        public Box(UUID id, String name, String sku, Size size, long weightGrams,
                   Set<Orientation> allowedOrientations, boolean stackable, boolean fragile,
                   Orientation orientation, Position position) {
            this(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,position,false,false);
        }
        public Box at(Position p, Orientation o) {
            return new Box(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,o,p,locked,false,instanceReference,description,geometry,appearance,furniture,rotationYDegrees);
        }
        public Box asUnplaced() {
            return new Box(id,name,sku,size,weightGrams,allowedOrientations,stackable,fragile,orientation,new Position(0,0,0),false,true,instanceReference,description,geometry,appearance,furniture,rotationYDegrees);
        }
    }

    public static long volume(Size size) { return (long)size.width()*size.height()*size.depth(); }
    private static boolean validSize(Size size) {
        return size!=null && size.width()>0 && size.height()>0 && size.depth()>0
            && size.width()<=1000000 && size.height()<=1000000 && size.depth()<=1000000;
    }
    /** Input definitions only: unlocked positions may overlap or be outside the space before packing. */
    public static List<String> validateDefinitions(Space space, List<Box> boxes) {
        var errors=new ArrayList<String>();
        if(space==null || !validSize(space.size()) || space.maxWeightGrams()<1 || space.maxWeightGrams()>1000000000000L)
            errors.add("Space requires positive dimensions (at most 1,000,000 mm) and a positive weight capacity (at most 1 trillion grams)");
        errors.addAll(SpaceGeometry.validate(space));
        if(boxes==null) { errors.add("Object inventory is required"); return errors; }
        if(boxes.size()>500) errors.add("At most 500 object instances are supported");
        var ids=new HashSet<UUID>();
        for(Box b:boxes) {
            if(b==null) {errors.add("Null object in inventory");continue;}
            if(b.id()==null || !ids.add(b.id())) errors.add("Missing or duplicate object ID");
            if(b.name()==null || b.name().isBlank() || b.name().length()>120 || b.sku()==null || b.sku().isBlank() || b.sku().length()>80)
                errors.add("Objects require a name (up to 120 characters) and SKU (up to 80 characters)");
            if(b.furniture()==null?!validSize(b.size()):b.size()==null||b.size().width()<1||b.size().height()<1||b.size().depth()<1) errors.add(b.name()+": invalid dimensions");
            var shapeErrors=ShapeGeometry.validate(b.geometry());
            shapeErrors.forEach(e->errors.add(b.name()+": "+e));
            if(shapeErrors.isEmpty()&&!ShapeGeometry.bounds(b.geometry()).equals(b.size()))errors.add(b.name()+": dimensions must match the geometry's derived bounding volume");
            if(!b.appearance().color().matches("#[0-9a-fA-F]{6}"))errors.add(b.name()+": color must be a six-digit hex color");
            errors.addAll(com.spacium.furniture.Furniture.validate(b.furniture(),b.size()));
            if(b.furniture()!=null&&(b.stackable()||b.allowedOrientations()!=null&&b.allowedOrientations().stream().anyMatch(o->o!=Orientation.XYZ&&o!=Orientation.ZYX)||b.orientation()!=Orientation.XYZ&&b.orientation()!=Orientation.ZYX))errors.add(b.name()+": furniture is upright, floor-only and non-stackable");
            if(!ShapeGeometry.isBox(b.geometry())){
                if(b.stackable())errors.add(b.name()+": custom shapes are non-stackable and floor-only");
                if(b.allowedOrientations()!=null&&b.allowedOrientations().stream().anyMatch(o->o!=Orientation.XYZ&&o!=Orientation.ZYX))errors.add(b.name()+": custom shapes permit only upright XYZ or yaw-rotated ZYX");
                if(b.orientation()!=Orientation.XYZ&&b.orientation()!=Orientation.ZYX)errors.add(b.name()+": custom shapes must stay upright");
            }
            if(b.instanceReference().length()>80||b.description().length()>2000) errors.add(b.name()+": reference must be at most 80 characters and description at most 2000 characters");
            if(b.weightGrams()<1 || b.weightGrams()>1000000000L) errors.add(b.name()+": invalid weight");
            if(b.allowedOrientations()==null || b.allowedOrientations().isEmpty() || b.allowedOrientations().stream().anyMatch(Objects::isNull)) errors.add(b.name()+": allowed orientations are required");
            if(b.orientation()==null || b.position()==null) errors.add(b.name()+": position and orientation are required");
            if(b.locked() && b.unplaced()) errors.add(b.name()+": an unplaced object cannot be locked");
        }
        return errors;
    }

    public static List<String> validate(Space space, List<Box> boxes) {
        var errors = new ArrayList<>(validateDefinitions(space,boxes));
        if(!errors.isEmpty()) return errors;
        boxes=boxes.stream().filter(b->!b.unplaced()).toList();
        var ids = new HashSet<UUID>(); long weight = 0;
        for (Box b : boxes) {
            if (!ids.add(b.id())) errors.add("Duplicate object ID: " + b.id());
            weight += b.weightGrams();
            if (!b.allowedOrientations().contains(b.orientation())) errors.add(b.name()+": orientation is not allowed");
            Size s = b.size().oriented(b.orientation()); Position p = b.position();
            if (p.x()<0 || p.y()<0 || p.z()<0 || !Footprints.insideEnvelope(b,space) || (b.rotationYDegrees()==null && (long)p.x()+s.width()>space.size().width())
                    || (long)p.y()+s.height()>space.size().height() || (b.rotationYDegrees()==null && (long)p.z()+s.depth()>space.size().depth()))
                errors.add(b.name()+": outside the space");
        }
        var structure=SpaceGeometry.prepare(space);
        for(Box b:boxes) errors.addAll(SpaceGeometry.placementErrors(structure,b));
        if(weight > space.maxWeightGrams()) errors.add("Total weight exceeds capacity");
        for(int i=0;i<boxes.size();i++) for(int j=i+1;j<boxes.size();j++)
            if(overlaps(boxes.get(i),boxes.get(j))) errors.add(boxes.get(i).name()+" overlaps "+boxes.get(j).name());
        for(Box b:boxes) if(!supported(b,boxes)) errors.add(b.name()+": requires full support by the floor or one stackable, non-fragile object; fragile objects must stay on the floor");
        return errors;
    }
    public static boolean supported(Box box, List<Box> placed) {
        if(box.position().y()==0) return true;
        if(box.furniture()!=null||!ShapeGeometry.isBox(box.geometry()))return false;
        if(box.position().y()<0 || box.fragile()) return false;
        Size size=box.size().oriented(box.orientation()); Position p=box.position();
        return placed.stream().filter(b->!b.id().equals(box.id()) && !b.unplaced() && b.furniture()==null && b.stackable() && !b.fragile() && ShapeGeometry.isBox(b.geometry())).anyMatch(b->{
            Size support=b.size().oriented(b.orientation()); Position q=b.position();
            return (long)q.y()+support.height()==p.y() && p.x()>=q.x() && p.z()>=q.z()
                && (long)p.x()+size.width()<=(long)q.x()+support.width()
                && (long)p.z()+size.depth()<=(long)q.z()+support.depth();
        });
    }
    public static boolean overlaps(Box a, Box b) {
        Size x=a.size().oriented(a.orientation()), y=b.size().oriented(b.orientation());
        Position p=a.position(), q=b.position();
        if(a.rotationYDegrees()!=null||b.rotationYDegrees()!=null)
            return p.y()<(long)q.y()+y.height()&&q.y()<(long)p.y()+x.height()&&Footprints.overlaps(a,b);
        boolean broad = p.x() < (long)q.x()+y.width() && q.x() < (long)p.x()+x.width()
            && p.y() < (long)q.y()+y.height() && q.y() < (long)p.y()+x.height()
            && p.z() < (long)q.z()+y.depth() && q.z() < (long)p.z()+x.depth();
        return broad && (ShapeGeometry.isBox(a.geometry()) && ShapeGeometry.isBox(b.geometry()) || Footprints.overlaps(a,b));
    }
}
