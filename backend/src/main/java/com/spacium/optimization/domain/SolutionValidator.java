package com.spacium.optimization.domain;

import com.spacium.geometry.Geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.PackingModel.*;
import java.util.*;

/** Independently rechecks geometry, object conservation, metadata, and every locked record. */
public final class SolutionValidator {
    public Validation validate(Space space, List<Box> input, List<Box> placements, List<Unplaced> unplaced) {
        var errors=new ArrayList<>(Geometry.validate(space,placements));
        var expected=new HashMap<UUID,Box>(); input.forEach(b->expected.put(b.id(),b));
        var found=new HashMap<UUID,Box>();
        var output=new ArrayList<>(placements); unplaced.forEach(u->output.add(u.object()));
        for(Box b:output) {
            if(found.put(b.id(),b)!=null) errors.add("Duplicate result ID: "+b.id());
            Box original=expected.get(b.id());
            if(original==null) errors.add("Unknown result ID: "+b.id());
            else {
                Box normalized=new Box(b.id(),b.name(),b.sku(),b.size(),b.weightGrams(),b.allowedOrientations(),b.stackable(),b.fragile(),original.orientation(),original.position(),original.locked(),original.unplaced(),b.instanceReference(),b.description(),b.geometry(),b.appearance(),b.furniture(),b.rotationYDegrees());
                if(!normalized.equals(original)) errors.add("Object definition changed: "+b.id());
                if(original.locked() && !original.equals(b)) errors.add("Locked object changed: "+b.id());
                if(!original.locked() && b.locked()) errors.add("Unexpected lock: "+b.id());
            }
        }
        if(!found.keySet().equals(expected.keySet())) errors.add("Result must account for every inventory object exactly once");
        if(placements.stream().anyMatch(Box::unplaced) || unplaced.stream().anyMatch(u->!u.object().unplaced() || u.object().locked())) errors.add("Invalid placed/unplaced partition");
        return new Validation(errors.isEmpty(),List.copyOf(errors),
            List.of("Positive integer dimensions", "Bounds", "No overlap (face contact allowed)", "Payload capacity", "Allowed orientations", "Locked placements unchanged", "Full footprint supported by one object or floor", "Non-stackable/fragile objects cannot support cargo", "Fragile objects on floor"),
            List.of("Heuristic; no global optimality guarantee", "Cylinders use a conservative circumscribed 64-gon; polygon footprints use JTS intersection with 0.000001 mm² area tolerance", "Custom shapes are upright, floor-only and cannot support cargo", "No bridging across multiple supports", "No load-bearing strength, center of gravity, axle loads or physical stability model"));
    }
}
