package com.spacium.optimization.domain;

import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.Vertex;
import com.spacium.geometry.SpaceGeometry;
import com.spacium.optimization.domain.PackingModel.Reason;
import com.spacium.optimization.domain.PackingModel.Unplaced;
import java.util.*;
import org.junit.jupiter.api.Test;

import static com.spacium.optimization.domain.PackingProposalsTest.*;
import static org.assertj.core.api.Assertions.assertThat;

class LayoutSignatureTest {
    @Test
    void collapsesReflectionsAndQuarterTurnsButRetainsDifferentSpacing() {
        var space = new Space(new Size(160, 40, 160), 200);
        var a = box(1, 40);
        var b = box(2, 40);
        var signature = new LayoutSignature(space, List.of(a, b));

        var original = signature.of(List.of(at(a, 0, 0), at(b, 40, 0)), List.of());
        assertThat(signature.of(List.of(at(b, 80, 120), at(a, 120, 120)), List.of())).isEqualTo(original);
        assertThat(signature.of(List.of(at(a, 0, 120), at(b, 0, 80)), List.of())).isEqualTo(original);
        assertThat(signature.of(List.of(at(a, 0, 0), at(b, 80, 0)), List.of())).isNotEqualTo(original);
    }

    @Test
    void swapsOnlyGenuinelyInterchangeableObjectsEvenWhenAnObjectIsUnplaced() {
        var space = new Space(new Size(160, 40, 130), 300);
        var anchor = new Box(id(3), "Anchor", "A", new Size(40, 40, 40), 100, Set.of(Orientation.XYZ),
            true, false, Orientation.XYZ, new Position(20, 0, 10), true, false);
        var a = box(1, 40);
        var b = box(2, 40);
        assertSwap(space, anchor, a, b, true);
        assertSwap(space, anchor, a, withMetadata(b, "IND-02", ""), false);
        assertSwap(space, anchor, a, withMetadata(b, "", "Different handling note"), false);

        var signature = new LayoutSignature(space, List.of(anchor, a, b));
        var unplacedA = new Unplaced(a.asUnplaced(), Reason.WEIGHT_CAPACITY, "");
        var unplacedB = new Unplaced(b.asUnplaced(), Reason.NO_VALID_CANDIDATE, "");
        assertThat(signature.of(List.of(anchor, at(a, 80, 50)), List.of(unplacedB)))
            .isEqualTo(signature.of(List.of(anchor, at(b, 80, 50)), List.of(unplacedA)));
    }

    @Test
    void prohibitedZoneCanBreakTheSymmetryOfAnOtherwiseRectangularRoom() {
        var floor = rectangle(0, 0, 160, 130);
        var zone = new SpaceGeometry.Zone(id(10), "Restricted", "", SpaceGeometry.ZoneType.NO_PLACEMENT,
            rectangle(20, 10, 50, 30), "#000000");
        var symmetric = new Space(new Size(160, 40, 130), 100,
            new SpaceGeometry.Definition(1, "Room", "", floor, 4, List.of(), List.of()));
        var asymmetric = new Space(symmetric.size(), symmetric.maxWeightGrams(),
            new SpaceGeometry.Definition(1, "Room", "", floor, 4, List.of(), List.of(zone)));
        var box = box(1, 40);
        for (var space : List.of(symmetric, asymmetric)) {
            var signature = new LayoutSignature(space, List.of(box));
            var left = signature.of(List.of(at(box, 0, 80)), List.of());
            var right = signature.of(List.of(at(box, 120, 80)), List.of());
            assertThat(left.equals(right)).isEqualTo(space == symmetric);
        }
    }

    private static void assertSwap(Space space, Box anchor, Box a, Box b, boolean equivalent) {
        var signature = new LayoutSignature(space, List.of(anchor, a, b));
        var first = signature.of(List.of(anchor, at(a, 80, 50), at(b, 120, 50)), List.of());
        var swapped = signature.of(List.of(at(a, 120, 50), at(b, 80, 50), anchor), List.of());
        assertThat(first.equals(swapped)).isEqualTo(equivalent);
    }

    private static Box withMetadata(Box box, String reference, String description) {
        return new Box(box.id(), box.name(), box.sku(), box.size(), box.weightGrams(), box.allowedOrientations(),
            box.stackable(), box.fragile(), box.orientation(), box.position(), false, false, reference, description);
    }

    private static Box at(Box box, int x, int z) {
        return box.at(new Position(x, 0, z), Orientation.XYZ);
    }

    private static List<Vertex> rectangle(int x1, int z1, int x2, int z2) {
        return List.of(new Vertex(x1, z1), new Vertex(x2, z1), new Vertex(x2, z2), new Vertex(x1, z2));
    }
}
