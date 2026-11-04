package com.spacium.project.api;
import com.spacium.project.api.ProjectDtos.*;
import com.spacium.project.application.ProjectService;
import com.spacium.scenario.ScenarioRegistry;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import java.net.URI;
import java.util.*;
@RestController @RequestMapping("/api")
public class ProjectController {
    private final ProjectService service; private final ScenarioRegistry scenarios;
    public ProjectController(ProjectService service, ScenarioRegistry scenarios) { this.service=service; this.scenarios=scenarios; }
    @GetMapping("/projects") public List<View> list() { return service.list(); }
    @GetMapping("/projects/{id}") public View get(@PathVariable UUID id) { return service.get(id); }
    @PostMapping("/projects") public ResponseEntity<View> create(@Valid @RequestBody Write body) {
        View result=service.create(body); return ResponseEntity.created(URI.create("/api/projects/"+result.id())).body(result);
    }
    @PutMapping("/projects/{id}") public View update(@PathVariable UUID id,@Valid @RequestBody Write body) { return service.update(id,body); }
    @PostMapping("/projects/{id}/duplicate") public ResponseEntity<View> duplicate(@PathVariable UUID id) {
        View result=service.duplicate(id); return ResponseEntity.created(URI.create("/api/projects/"+result.id())).body(result);
    }
    @DeleteMapping("/projects/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id) { service.delete(id); }
    @GetMapping("/scenarios") public List<ScenarioRegistry.Scenario> scenarios() { com.spacium.tenant.TenantContext.require();return scenarios.all(); }
}
