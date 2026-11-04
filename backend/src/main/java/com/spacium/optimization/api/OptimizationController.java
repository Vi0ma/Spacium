package com.spacium.optimization.api;

import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.ExtremePointPacker;
import com.spacium.optimization.domain.PackingModel.*;
import com.spacium.scenario.ScenarioRegistry;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** Stateless preview of current editor contents. Never reads or writes a saved arrangement. */
@RestController @RequestMapping("/api/optimizations")
public class OptimizationController {
    // Definitions and locks are validated by the engine. Unlocked draft positions may be invalid.
    public record Request(@NotBlank String scenario, @NotNull @Valid Space space,
                          @NotNull @Size(max=500) List<Box> objects, @Size(max=500) List<Batch> batches) {}
    private final com.spacium.furniture.FurnitureAssets furniture;private final ScenarioRegistry scenarios;
    private final ExtremePointPacker engine;
    public OptimizationController(ScenarioRegistry scenarios,com.spacium.furniture.FurnitureAssets furniture,
        @Value("${spacium.optimization.max-candidate-points:4096}") int maxPoints,
        @Value("${spacium.optimization.max-evaluations:2000000}") long maxEvaluations) {
        this.furniture=furniture;this.scenarios=scenarios; this.engine=new ExtremePointPacker(maxPoints,maxEvaluations);
    }
    @PostMapping("/preview") public Result preview(@Valid @RequestBody Request request) {
        com.spacium.tenant.TenantContext.edit();
        scenarios.requireAvailable(request.scenario());
        if(request.scenario().equals("CUSTOM")&&request.space().definition()==null)throw new IllegalArgumentException("Custom Space requires a versioned floorplan definition");
        var expanded=engine.expand(request.objects(),request.batches()==null?List.of():request.batches());
        var errors=com.spacium.geometry.Geometry.validateDefinitions(request.space(),expanded);if(!errors.isEmpty())throw new IllegalArgumentException(String.join("; ",errors));
        furniture.validateInstances(expanded);return engine.pack(request.space(),expanded);
    }
}
