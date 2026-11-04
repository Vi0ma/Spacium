package com.spacium.shapes;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.*;
@RestController @RequestMapping("/api/shapes")
public class ShapeController {
    private final ShapeTemplates service;
    public ShapeController(ShapeTemplates service){this.service=service;}
    @GetMapping public List<ShapeTemplates.View> list(){return service.list();}
    @GetMapping("/{id}") public ShapeTemplates.View get(@PathVariable UUID id){return service.get(id);}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public ShapeTemplates.View create(@Valid @RequestBody ShapeTemplates.Write data){return service.save(null,data);}
    @PutMapping("/{id}") public ShapeTemplates.View update(@PathVariable UUID id,@Valid @RequestBody ShapeTemplates.Write data){return service.save(id,data);}
    @PostMapping("/{id}/duplicate") @ResponseStatus(HttpStatus.CREATED) public ShapeTemplates.View duplicate(@PathVariable UUID id){return service.duplicate(id);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id,@RequestParam long version){service.delete(id,version);}
}
