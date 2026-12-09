package com.spacium.optimization.domain;

import com.spacium.geometry.Geometry.*;
import java.util.List;

/** Pure packing contracts. No persistence or HTTP dependencies. Volumes are integer mm³. */
public final class PackingModel {
    private PackingModel() {}
    public record Batch(Box object, int quantity) {}
    public enum Reason { WEIGHT_CAPACITY, OVERSIZED, NO_VALID_CANDIDATE, SEARCH_BUDGET }
    public record Unplaced(Box object, Reason reason, String explanation) {}
    public record Metrics(int placedCount, int unplacedCount, double usedVolumeMm3, double availableVolumeMm3,
                          double remainingVolumeMm3, double utilizationPercent, long loadedWeightGrams,
                          long remainingWeightGrams) {}
    public record Validation(boolean valid, List<String> errors, List<String> constraints, List<String> limitations) {}
    public record Result(String algorithm, List<Box> placements, List<Unplaced> unplaced,
                         Metrics metrics, double executionTimeMs, long evaluatedCandidates, long generatedCandidates, long collisionChecks,
                         boolean searchLimited, Validation validation, com.spacium.geometry.SpaceGeometry.Metrics spaceMetrics) {}

    /** Alternative search counters exclude the historical reference run and include abandoned attempts. */
    public record Proposals(List<Result> proposals, int alternativeAttempts, long alternativeEvaluations,
                            long alternativeContactOperations, boolean alternativeBudgetExhausted) {
        public Proposals {
            proposals = List.copyOf(proposals);
        }
    }
}
