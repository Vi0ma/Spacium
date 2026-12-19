package com.spacium.optimization.api;

import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.Geometry;
import com.spacium.furniture.FurnitureAssets;
import com.spacium.optimization.domain.ExtremePointPacker;
import com.spacium.optimization.domain.PackingModel.*;
import com.spacium.scenario.ScenarioRegistry;
import com.spacium.tenant.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.IntStream;

/** Stateless preview of current editor contents. Never reads or writes a saved arrangement. */
@RestController @RequestMapping("/api/optimizations")
public class OptimizationController {
    // Definitions and locks are validated by the engine. Unlocked draft positions may be invalid.
    public record Request(@NotBlank String scenario, @NotNull @Valid Space space,
                          @NotNull @Size(max=500) List<Box> objects, @Size(max=500) List<Batch> batches) {}
    private final FurnitureAssets furniture;
    private final ScenarioRegistry scenarios;
    private final ExtremePointPacker engine;
    private final int maxPoints;
    private final long maxEvaluations;

    public OptimizationController(ScenarioRegistry scenarios, FurnitureAssets furniture,
        @Value("${spacium.optimization.max-candidate-points:4096}") int maxPoints,
        @Value("${spacium.optimization.max-evaluations:2000000}") long maxEvaluations) {
        this.furniture = furniture;
        this.scenarios = scenarios;
        this.maxPoints = maxPoints;
        this.maxEvaluations = maxEvaluations;
        this.engine = new ExtremePointPacker(maxPoints, maxEvaluations);
    }

    @PostMapping("/preview") public Result preview(@Valid @RequestBody Request request) {
        return engine.pack(request.space(), validateDraft(request));
    }

    @PostMapping("/previews")
    public OptimizationPreviews.Response previews(@Valid @RequestBody OptimizationPreviews.Request request) {
        var draft = request.draft();
        var packed = engine.packProposals(draft.space(), validateDraft(draft), request.maxProposals());
        var proposals = IntStream.range(0, packed.proposals().size())
            .mapToObj(index -> new OptimizationPreviews.Proposal("proposal-" + (index + 1), packed.proposals().get(index)))
            .toList();
        var search = new OptimizationPreviews.Search(maxPoints, maxEvaluations, maxEvaluations,
            ExtremePointPacker.DEFAULT_ALTERNATIVE_CONTACT_LIMIT, packed.alternativeAttempts(),
            packed.alternativeEvaluations(), packed.alternativeContactOperations(), packed.alternativeBudgetExhausted());
        return new OptimizationPreviews.Response(request.maxProposals(), proposals.size(), proposals, search);
    }

    private List<Box> validateDraft(Request request) {
        TenantContext.edit();
        scenarios.requireAvailable(request.scenario());
        if (request.scenario().equals("CUSTOM") && request.space().definition() == null) {
            throw new IllegalArgumentException("Custom Space requires a versioned floorplan definition");
        }
        var expanded = engine.expand(request.objects(), request.batches() == null ? List.of() : request.batches());
        var errors = Geometry.validateDefinitions(request.space(), expanded);
        if (!errors.isEmpty()) throw new IllegalArgumentException(String.join("; ", errors));
        furniture.validateInstances(expanded);
        return expanded;
    }
}
