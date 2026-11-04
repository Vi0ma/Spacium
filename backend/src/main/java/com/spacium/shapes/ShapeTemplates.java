package com.spacium.shapes;
import com.spacium.geometry.Geometry;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.identity.IdentityService;
import com.spacium.tenant.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service @Transactional
public class ShapeTemplates {
    public record Template(@NotBlank @jakarta.validation.constraints.Size(max=120) String name,
        @NotBlank @jakarta.validation.constraints.Size(max=80) String sku,
        @jakarta.validation.constraints.Size(max=2000) String description,
        @NotNull @Valid ShapeGeometry.Definition geometry,ShapeGeometry.Appearance appearance,
        @Min(1) @Max(1000000000) long weightGrams,@NotEmpty Set<@NotNull Orientation> allowedOrientations,boolean stackable,boolean fragile) {
        public Template {description=description==null?"":description;appearance=appearance==null?new ShapeGeometry.Appearance(null,null):appearance;allowedOrientations=Geometry.canonicalOrientations(allowedOrientations);}
    }
    public record Write(@NotNull @Valid Template template,@Min(0) long version){}
    public record View(UUID id,Template template,long version,Instant createdAt,Instant updatedAt){}
    private final ShapeTemplateRepository repository;private final IdentityService identities;
    public ShapeTemplates(ShapeTemplateRepository repository,IdentityService identities){this.repository=repository;this.identities=identities;}
    @Transactional(readOnly=true) public List<View> list(){return repository.findAllByTenantIdOrderByUpdatedAtDesc(TenantContext.tenant()).stream().map(this::view).toList();}
    @Transactional(readOnly=true) public View get(UUID id){return view(require(id));}
    public View save(UUID id,Write data){
        TenantContext.edit();var t=data.template();var errors=ShapeGeometry.validate(t.geometry());
        if(!errors.isEmpty())throw new IllegalArgumentException(String.join("; ",errors));
        var box=new Box(UUID.randomUUID(),t.name(),t.sku(),ShapeGeometry.bounds(t.geometry()),t.weightGrams(),t.allowedOrientations(),t.stackable(),t.fragile(),t.allowedOrientations().iterator().next(),new Position(0,0,0),false,false,"",t.description(),t.geometry(),t.appearance());
        errors=Geometry.validate(new Space(new Geometry.Size(1000000,1000000,1000000),1000000000000L),List.of(box));
        if(!errors.isEmpty())throw new IllegalArgumentException(String.join("; ",errors));
        var now=Instant.now().truncatedTo(ChronoUnit.MICROS);ShapeTemplateEntity e;
        if(id==null){e=new ShapeTemplateEntity();e.id=UUID.randomUUID();e.tenantId=TenantContext.tenant();e.createdAt=now;}
        else{e=require(id);checkVersion(e,data.version());}
        e.definition=t;e.updatedAt=now;var saved=repository.saveAndFlush(e);identities.audit(id==null?"SHAPE_CREATED":"SHAPE_SAVED",e.id);return view(saved);
    }
    public View duplicate(UUID id){TenantContext.edit();var t=require(id).definition;return save(null,new Write(new Template(t.name().substring(0,Math.min(113,t.name().length()))+" (copy)",t.sku(),t.description(),t.geometry(),t.appearance(),t.weightGrams(),t.allowedOrientations(),t.stackable(),t.fragile()),0));}
    public void delete(UUID id,long version){TenantContext.edit();var e=require(id);checkVersion(e,version);repository.delete(e);identities.audit("SHAPE_DELETED",id);}
    private void checkVersion(ShapeTemplateEntity e,long version){if(e.version!=version)throw new ResponseStatusException(HttpStatus.CONFLICT,"Shape template changed. Reload before saving.");}
    private ShapeTemplateEntity require(UUID id){return repository.findByIdAndTenantId(id,TenantContext.tenant()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Shape template not found"));}
    private View view(ShapeTemplateEntity e){return new View(e.id,e.definition,e.version,e.createdAt,e.updatedAt);}
}
