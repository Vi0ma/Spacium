package com.spacium.project.application;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.geometry.Geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.project.api.ProjectDtos.*;
import com.spacium.project.persistence.*;
import com.spacium.scenario.ScenarioRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import com.spacium.tenant.TenantContext;
import com.spacium.identity.IdentityService;
@Service @Transactional
public class ProjectService {
    private final com.spacium.furniture.FurnitureAssets furniture;private final ProjectRepository repository; private final ObjectMapper json; private final ScenarioRegistry scenarios;private final IdentityService identities;
    public record GeometryDocument(Space space, List<Box> objects) {}
    public ProjectService(ProjectRepository repository, ObjectMapper json, ScenarioRegistry scenarios,IdentityService identities,com.spacium.furniture.FurnitureAssets furniture) {
        this.repository=repository; this.json=json; this.scenarios=scenarios;this.identities=identities;this.furniture=furniture;
    }
    @Transactional(readOnly=true) public List<View> list() { return repository.findAllByTenantIdOrderByUpdatedAtDesc(TenantContext.tenant()).stream().map(this::view).toList(); }
    @Transactional(readOnly=true) public View get(UUID id) { return view(require(id)); }
    public View create(Write data) { return save(null,data); }
    public View update(UUID id, Write data) { return save(id,data); }
    private View save(UUID id, Write data) {
        TenantContext.edit();
        scenarios.requireAvailable(data.scenario());
        if(data.scenario().equals("CUSTOM")&&data.space().definition()==null)throw new IllegalArgumentException("Custom Space requires a versioned floorplan definition");
        var errors=Geometry.validate(data.space(), data.objects());
        if(!errors.isEmpty()) throw new IllegalArgumentException(String.join("; ",errors));
        furniture.validateInstances(data.objects());
        ProjectEntity entity;
        if(id==null) { entity=new ProjectEntity(); entity.id=UUID.randomUUID(); entity.tenantId=TenantContext.tenant();entity.createdAt=Instant.now().truncatedTo(ChronoUnit.MICROS); }
        else {
            entity=require(id);
            if(entity.version!=data.version()) throw new ResponseStatusException(HttpStatus.CONFLICT,"Project changed. Reload before saving.");
            var oldSpace=view(entity).space();
            if(oldSpace.definition()!=null) for(var old:oldSpace.definition().obstacles()) if(old.locked()) {
                var next=data.space().definition()==null?null:data.space().definition().obstacles().stream().filter(o->o.id().equals(old.id())).findFirst().orElse(null);
                if(next==null)throw new IllegalArgumentException("Unlock and save before removing structural obstacle: "+old.name());
                if(next.locked()&&(!old.geometry().equals(next.geometry())||!old.position().equals(next.position())||old.orientation()!=next.orientation()))throw new IllegalArgumentException("Unlock before changing structural obstacle: "+old.name());
            }
            var updated=new HashMap<UUID,Box>(); data.objects().forEach(b->updated.put(b.id(),b));
            for(Box old:view(entity).objects()) {
                Box next=updated.get(old.id());
                if(old.furniture()!=null&&next!=null&&(next.furniture()==null||!old.furniture().assetId().equals(next.furniture().assetId())))throw new IllegalArgumentException("Furniture source identity is immutable; create a new instance to replace its model");
                if(!old.locked())continue;
                if(next==null) throw new IllegalArgumentException("Unlock and save before removing locked object: "+old.name());
                if(next.locked() && (!old.position().equals(next.position()) || !old.orientation().equals(next.orientation()) || !Objects.equals(old.rotationYDegrees(),next.rotationYDegrees()) || !old.size().equals(next.size()) || !old.geometry().equals(next.geometry()) || !Objects.equals(old.furniture(),next.furniture()) || next.unplaced()))
                    throw new IllegalArgumentException("Unlock before changing locked placement: "+old.name());
            }
        }
        entity.name=data.name().trim(); entity.scenario=data.scenario(); entity.updatedAt=Instant.now().truncatedTo(ChronoUnit.MICROS);
        try { entity.geometry=json.writeValueAsString(new GeometryDocument(data.space(),data.objects())); }
        catch(JsonProcessingException ex) { throw new IllegalStateException("Cannot serialize geometry",ex); }
        var saved=repository.saveAndFlush(entity);identities.audit(id==null?"PROJECT_CREATED":"PROJECT_SAVED",saved.id);return view(saved);
    }
    public View duplicate(UUID id) {
        TenantContext.edit();
        View source=get(id);
        String name=source.name().substring(0,Math.min(113,source.name().length()))+" (copy)";
        return create(new Write(name,source.scenario(),source.space(),source.objects(),0));
    }
    public void delete(UUID id) { TenantContext.edit();repository.delete(require(id));identities.audit("PROJECT_DELETED",id); }
    private ProjectEntity require(UUID id) { return repository.findByIdAndTenantId(id,TenantContext.tenant()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Project not found")); }
    private View view(ProjectEntity e) {
        try {
            var d=json.readValue(e.geometry, GeometryDocument.class);
            return new View(e.id,e.name,e.scenario,d.space(),d.objects(),e.version,e.createdAt,e.updatedAt);
        } catch(JsonProcessingException ex) { throw new IllegalStateException("Cannot read stored geometry",ex); }
    }
}
