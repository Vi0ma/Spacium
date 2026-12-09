package com.spacium.optimization.domain;

import com.spacium.furniture.Furniture;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.ShapeGeometry.Vertex;
import com.spacium.geometry.SpaceGeometry;
import com.spacium.optimization.domain.PackingModel.*;
import java.util.*;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.*;

class PackingProposalsTest {
    private static final Position ORIGIN = new Position(0, 0, 0);
    private static final Set<Orientation> UPRIGHT = Set.of(Orientation.XYZ, Orientation.ZYX);
    private final ExtremePointPacker engine = new ExtremePointPacker();

    @Test
    void returnsThreeDistinctLayoutsWithEqualMetricsAndTheHistoricalReferenceFirst() {
        var space = new Space(new Size(250, 40, 180), 1000);
        var inventory = List.of(box(1, 70), box(2, 50), box(3, 30));

        var results = engine.packProposals(space, inventory).proposals();

        assertThat(results).hasSize(3);
        assertThat(results).extracting(Result::metrics).containsOnly(results.getFirst().metrics());
        assertThat(results.getFirst().placements()).extracting(Box::position)
            .containsExactly(ORIGIN, new Position(70, 0, 0), new Position(120, 0, 0));
        assertThat(results.get(1).placements()).extracting(Box::position)
            .containsExactly(ORIGIN, new Position(0, 0, 40), new Position(0, 0, 80));
        assertThat(results.get(2).placements()).extracting(Box::id)
            .containsExactly(id(3), id(2), id(1));
        assertThat(withoutTiming(results.getFirst())).isEqualTo(withoutTiming(engine.pack(space, inventory)));
        assertValidated(space, inventory, results);
    }

    @Test
    void positionsAndAllowedOrientationsProduceAlternatives() {
        var space = new Space(new Size(250, 40, 180), 1000);
        var movable = new Box(id(1), "Cargo", "SKU", new Size(70, 40, 40), 100, UPRIGHT,
            false, false, Orientation.XYZ, ORIGIN);
        var results = engine.packProposals(space, List.of(movable)).proposals();

        assertThat(results).hasSize(2);
        assertThat(results).extracting(result -> result.placements().getFirst().orientation())
            .containsExactly(Orientation.XYZ, Orientation.ZYX);
        assertValidated(space, List.of(movable), results);
    }

    @Test
    void searchCanReturnOnlyTheReferenceForAnExactFitOrSymmetricCircle() {
        var cube = box(1, 40);
        var exact = new Space(cube.size(), 100);
        assertThat(engine.packProposals(exact, List.of(cube)).proposals()).hasSize(1);

        var circular = shape(1, new ShapeGeometry.Cylinder(20, 40, 32));
        var square = new Space(new Size(120, 40, 120), 100);
        assertThat(engine.packProposals(square, List.of(circular)).proposals()).hasSize(1);
    }

    @Test
    void emptyAndFullyLockedInventoriesSkipAlternativeSearch() {
        var space = new Space(new Size(120, 80, 120), 1000);
        var locked = new Box(id(1), "Anchor", "SKU", new Size(40, 40, 40), 100, UPRIGHT,
            true, false, Orientation.ZYX, new Position(40, 0, 40), true, false);
        for (List<Box> inventory : List.of(List.<Box>of(), List.of(locked))) {
            var search = engine.packProposals(space, inventory);
            assertThat(search.proposals()).hasSize(1);
            assertThat(search.proposals().getFirst().placements()).containsExactlyElementsOf(inventory);
            assertThat(search.alternativeAttempts()).isZero();
            assertThat(search.alternativeEvaluations()).isZero();
            assertThat(search.alternativeContactOperations()).isZero();
            assertThat(search.alternativeBudgetExhausted()).isFalse();
        }
    }

    @Test
    void searchIsReproducibleAcrossInputOrderIncludingItsCounters() {
        var space = new Space(new Size(250, 100, 180), 260);
        var inventory = List.of(box(1, 70), box(2, 50), box(3, 30), box(4, 40));

        var first = engine.packProposals(space, inventory);
        var shuffled = engine.packProposals(space, List.of(inventory.get(2), inventory.get(0), inventory.get(3), inventory.get(1)));

        assertThat(first.proposals().stream().map(PackingProposalsTest::withoutTiming).toList())
            .isEqualTo(shuffled.proposals().stream().map(PackingProposalsTest::withoutTiming).toList());
        assertThat(first.alternativeAttempts()).isEqualTo(shuffled.alternativeAttempts());
        assertThat(first.alternativeEvaluations()).isEqualTo(shuffled.alternativeEvaluations());
        assertThat(first.alternativeContactOperations()).isEqualTo(shuffled.alternativeContactOperations());
        assertThat(first.alternativeBudgetExhausted()).isEqualTo(shuffled.alternativeBudgetExhausted());
    }

    @Test
    void validatesLocksSupportFragilityAndPayloadInEveryResult() {
        var space = new Space(new Size(120, 80, 80), 300);
        var locked = new Box(id(1), "Support", "SKU", new Size(40, 40, 40), 100, UPRIGHT,
            true, false, Orientation.XYZ, ORIGIN, true, false);
        var fragile = new Box(id(2), "Fragile", "SKU", locked.size(), 100, UPRIGHT,
            true, true, Orientation.ZYX, ORIGIN);
        var inventory = List.of(locked, fragile, box(3, 60), box(4, 20));

        var results = engine.packProposals(space, inventory).proposals();

        assertThat(results).hasSizeGreaterThan(1);
        assertValidated(space, inventory, results);
        for (var result : results) {
            assertThat(result.placements()).contains(locked);
            assertThat(result.metrics().loadedWeightGrams()).isLessThanOrEqualTo(300);
            assertThat(result.placements().stream().filter(Box::fragile)).allMatch(box -> box.position().y() == 0);
        }
        var floating = locked.at(new Position(0, 40, 0), Orientation.XYZ);
        assertThatThrownBy(() -> engine.packProposals(space, List.of(floating)))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("Invalid locked arrangement");
    }

    @Test
    void mixedCustomSpacePreservesFurnitureYawAndValidatesExclusions() {
        var space = customSpace();
        var size = new Size(40, 30, 30);
        var furniture = new Box(id(4), "Chair", "CHAIR", size, 100, UPRIGHT,
            false, false, Orientation.ZYX, ORIGIN, false, false, "CHAIR-4", "",
            ShapeGeometry.legacy(size), null, new Furniture.Reference(id(5), size), 37.5);
        var cylinder = shape(1, new ShapeGeometry.Cylinder(20, 40, 16));
        var prism = shape(2, new ShapeGeometry.Prism(List.of(new Vertex(0, 0), new Vertex(50, 0),
            new Vertex(0, 40)), 30, true));
        var inventory = List.of(cylinder, prism, box(3, 40), furniture);

        var results = engine.packProposals(space, inventory).proposals();

        assertThat(results).hasSizeGreaterThan(1);
        assertValidated(space, inventory, results);
        for (var result : results) {
            assertThat(result.placements()).hasSize(inventory.size());
            assertThat(result.placements()).filteredOn(b -> b.id().equals(furniture.id())).singleElement()
                .satisfies(b -> {
                    assertThat(b.orientation()).isEqualTo(furniture.orientation());
                    assertThat(b.rotationYDegrees()).isEqualTo(furniture.rotationYDegrees());
                    assertThat(b.furniture()).isEqualTo(furniture.furniture());
                });
        }
    }

    @Test
    void sharesEvaluationBudgetAcrossDuplicateAndInterruptedAttempts() {
        var space = new Space(new Size(80, 40, 40), 200);
        var inventory = List.of(box(1, 40), box(2, 40));

        var search = engine.packProposals(space, inventory, 3, 0);

        assertThat(search.alternativeBudgetExhausted()).isTrue();
        assertThat(search.alternativeAttempts()).isEqualTo(2);
        assertThat(search.alternativeEvaluations()).isEqualTo(3);
        assertThat(search.alternativeContactOperations()).isZero();
        assertThat(search.proposals().stream().map(PackingProposalsTest::withoutTiming))
            .containsExactly(withoutTiming(engine.pack(space, inventory)));
    }

    @Test
    void chargesCoarseFineAndFloorBoundaryContactsBeforeEvaluation() {
        var space = customSpace();
        var cylinder = shape(1, new ShapeGeometry.Cylinder(20, 40, 16));
        var inventory = List.of(cylinder);

        // One structural obstacle produces coarse and fine pairs before the floor boundary loop.
        // For two yaw options the shape pool charges 2 * (4 + 1 + 16 + 1 + 8 * 4) = 108 units.
        for (int limit : new int[]{1, 23, 110}) {
            var search = engine.packProposals(space, inventory, 100, limit);
            assertThat(search.alternativeBudgetExhausted()).isTrue();
            assertThat(search.alternativeAttempts()).isEqualTo(1);
            assertThat(search.alternativeContactOperations()).isEqualTo(limit);
            assertThat(search.alternativeEvaluations()).isZero();
            assertThat(search.proposals()).hasSize(1);
        }
    }

    @Test
    void referenceRetainsHistoricalBudgetReasonsAndCounters() {
        var limited = new ExtremePointPacker(20, 1);
        var space = new Space(new Size(100, 40, 40), 300);
        var inventory = List.of(box(1, 40), box(2, 40), box(3, 40));

        var reference = limited.packProposals(space, inventory, 0, 0).proposals().getFirst();

        assertThat(reference.placements()).extracting(Box::id).containsExactly(id(1));
        assertThat(reference.unplaced()).extracting(Unplaced::reason).containsOnly(Reason.SEARCH_BUDGET);
        assertThat(reference.evaluatedCandidates()).isOne();
        assertThat(reference.generatedCandidates()).isEqualTo(3);
        assertThat(reference.searchLimited()).isTrue();
    }

    private static void assertValidated(Space space, List<Box> inventory, List<Result> results) {
        var validator = new SolutionValidator();
        for (var result : results) {
            assertThat(result.validation().valid()).isTrue();
            var validation = validator.validate(space, inventory, result.placements(), result.unplaced());
            assertThat(validation.errors()).isEmpty();
            assertThat(validation.valid()).isTrue();
        }
    }

    private static Result withoutTiming(Result result) {
        return new Result(result.algorithm(), result.placements(), result.unplaced(), result.metrics(), 0,
            result.evaluatedCandidates(), result.generatedCandidates(), result.collisionChecks(), result.searchLimited(),
            result.validation(), result.spaceMetrics());
    }

    static UUID id(int value) { return new UUID(0, value); }

    static Box box(int id, int width) {
        return new Box(id(id), "Cargo", "SKU", new Size(width, 40, 40), 100, Set.of(Orientation.XYZ),
            true, false, Orientation.XYZ, ORIGIN);
    }

    private static Box shape(int id, ShapeGeometry.Definition geometry) {
        return new Box(id(id), "Shape", "SHAPE", ShapeGeometry.bounds(geometry), 100, UPRIGHT,
            false, false, Orientation.XYZ, ORIGIN, false, false, "", "", geometry, null);
    }

    private static Space customSpace() {
        var floor = List.of(new Vertex(0, 0), new Vertex(300, 0), new Vertex(300, 120),
            new Vertex(180, 120), new Vertex(180, 200), new Vertex(0, 200));
        var blocked = List.of(new Vertex(100, 0), new Vertex(150, 0), new Vertex(150, 40), new Vertex(100, 40));
        var zone = new SpaceGeometry.Zone(id(10), "Keep clear", "", SpaceGeometry.ZoneType.NO_PLACEMENT, blocked, "#101010");
        var obstacle = new SpaceGeometry.Obstacle(id(11), "Column", "", SpaceGeometry.ObstacleType.RECTANGULAR_COLUMN,
            new ShapeGeometry.BoxShape(15, 50, 15), new Position(60, 0, 60), Orientation.XYZ, true);
        return new Space(new Size(300, 80, 200), 1000,
            new SpaceGeometry.Definition(1, "L room", "", floor, 5, List.of(obstacle), List.of(zone)));
    }
}
