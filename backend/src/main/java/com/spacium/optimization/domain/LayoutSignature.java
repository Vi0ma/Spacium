package com.spacium.optimization.domain;

import com.spacium.geometry.Footprints;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.SpaceGeometry;
import com.spacium.optimization.domain.PackingModel.Unplaced;
import java.util.*;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.util.AffineTransformation;

/** Canonicalizes physical poses and unplaced inventory under the symmetries of the fixed scene. */
final class LayoutSignature {
    private static final Position ORIGIN = new Position(0, 0, 0);
    private static final UUID ANONYMOUS_ID = new UUID(0, 0);
    private final Map<UUID, Integer> groups = new HashMap<>();
    private final List<Symmetry> symmetries;

    LayoutSignature(Space space, List<Box> inventory) {
        var interchangeable = new HashMap<Box, Integer>();
        for (var box : inventory.stream().sorted(Comparator.comparing(Box::id)).toList()) {
            int group = groups.size();
            if (!box.locked() && box.instanceReference().isBlank()) {
                var definition = new Box(ANONYMOUS_ID, box.name(), box.sku(), box.size(), box.weightGrams(),
                    box.allowedOrientations(), box.stackable(), box.fragile(), Orientation.XYZ, ORIGIN, false, false,
                    "", box.description(), box.geometry(), box.appearance(), box.furniture(), box.rotationYDegrees());
                group = interchangeable.computeIfAbsent(definition, ignored -> groups.size());
            }
            groups.put(box.id(), group);
        }
        symmetries = symmetries(space, inventory);
    }

    String of(List<Box> placements, List<Unplaced> unplaced) {
        var placed = placements.stream().map(Pose::new).toList();
        var missing = unplaced.stream().map(u -> groups.get(u.object().id()) + ":unplaced").toList();
        String canonical = null;
        for (var symmetry : symmetries) {
            var entries = new ArrayList<>(missing);
            for (var pose : placed) entries.add(groups.get(pose.box().id()) + ":" + pose.key(symmetry));
            Collections.sort(entries);
            String key = String.join("|", entries);
            if (canonical == null || key.compareTo(canonical) < 0) canonical = key;
        }
        return canonical;
    }

    private static List<Symmetry> symmetries(Space space, List<Box> inventory) {
        int width = space.size().width(), depth = space.size().depth();
        var identity = new Symmetry(false, 1, 1, width, depth);
        var result = new ArrayList<>(List.of(identity));
        var structure = SpaceGeometry.prepare(space);
        var fixedFootprints = new ArrayList<Polygon>();
        if (structure != null) {
            fixedFootprints.add(structure.floor());
            fixedFootprints.addAll(structure.footprints());
            fixedFootprints.addAll(structure.zoneFootprints());
        }
        var locks = inventory.stream().filter(Box::locked).map(Pose::new).toList();
        boolean hasFurniture = inventory.stream().anyMatch(b -> b.furniture() != null);
        for (boolean swap : new boolean[]{false, true}) {
            if (swap && width != depth) continue;
            for (int xSign : new int[]{1, -1}) for (int zSign : new int[]{1, -1}) {
                var candidate = new Symmetry(swap, xSign, zSign, width, depth);
                if (candidate.equals(identity) || (hasFurniture && candidate.reflection())) continue;
                if (locks.stream().anyMatch(pose -> !pose.key(identity).equals(pose.key(candidate)))) continue;
                if (fixedFootprints.stream().allMatch(polygon -> candidate.affine().transform(polygon).equalsTopo(polygon))) {
                    result.add(candidate);
                }
            }
        }
        return result;
    }

    private record Pose(Box box, Size size, Polygon polygon) {
        Pose(Box box) {
            this(box, box.size().oriented(box.orientation()),
                box.furniture() == null && !ShapeGeometry.isBox(box.geometry())
                    && !(box.geometry() instanceof ShapeGeometry.Cylinder) ? Footprints.polygon(box) : null);
        }

        String key(Symmetry symmetry) {
            var position = box.position();
            long x = 2L * position.x() + size.width();
            long z = 2L * position.z() + size.depth();
            String height = position.y() + "," + size.height() + ",";
            if (box.furniture() != null) {
                double heading = (box.orientation() == Orientation.ZYX ? 90 : 0)
                    + (box.rotationYDegrees() == null ? 0 : box.rotationYDegrees());
                heading = (heading + symmetry.yaw() + 360) % 360;
                return height + symmetry.center(x, z) + "," + heading;
            }
            if (box.geometry() instanceof ShapeGeometry.Cylinder cylinder) {
                return height + symmetry.center(x, z) + "," + cylinder.radius();
            }
            if (polygon == null) {
                int width = symmetry.swap() ? size.depth() : size.width();
                int depth = symmetry.swap() ? size.width() : size.depth();
                return height + symmetry.center(x, z) + "," + width + "," + depth;
            }
            var transformed = symmetry.affine().transform(polygon);
            transformed.normalize();
            return height + transformed.toText();
        }
    }

    private record Symmetry(boolean swap, int xSign, int zSign, int width, int depth) {
        boolean reflection() {
            return (swap ? -1 : 1) * xSign * zSign < 0;
        }

        int yaw() {
            if (swap) return zSign < 0 ? 90 : 270;
            return xSign < 0 ? 180 : 0;
        }

        String center(long x, long z) {
            long tx = xSign * (swap ? z : x) + (xSign < 0 ? 2L * width : 0);
            long tz = zSign * (swap ? x : z) + (zSign < 0 ? 2L * depth : 0);
            return tx + "," + tz;
        }

        AffineTransformation affine() {
            return new AffineTransformation(swap ? 0 : xSign, swap ? xSign : 0, xSign < 0 ? width : 0,
                swap ? zSign : 0, swap ? 0 : zSign, zSign < 0 ? depth : 0);
        }
    }
}
