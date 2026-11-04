package com.spacium.library;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.Geometry;
import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import java.net.URI;
import java.util.*;
import com.spacium.tenant.TenantContext;
import com.spacium.identity.IdentityService;

@RestController @RequestMapping("/api/library")
public class LibraryController {
    public record Item(@NotBlank @jakarta.validation.constraints.Size(max=120) String name,
        @NotBlank @jakarta.validation.constraints.Size(max=80) String sku,
        @NotNull @Valid Size size, @Min(1) @Max(1000000000) long weightGrams,
        @Min(1) @Max(500) int quantity, @NotBlank @jakarta.validation.constraints.Size(max=80) String category,
        @NotEmpty Set<@NotNull Orientation> allowedOrientations, boolean stackable, boolean fragile) {
        public Item { allowedOrientations=Geometry.canonicalOrientations(allowedOrientations); }
    }
    public record View(UUID id, Item item) {}
    private final LibraryRepository repository;private final IdentityService identities;
    public LibraryController(LibraryRepository repository,IdentityService identities) { this.repository=repository;this.identities=identities; }
    @GetMapping @Transactional(readOnly=true) public List<View> list() { return repository.findAllByTenantId(TenantContext.tenant()).stream().map(e -> new View(e.id,e.item)).toList(); }
    @PostMapping @Transactional public ResponseEntity<View> create(@Valid @RequestBody Item item) {
        TenantContext.edit();var e=new LibraryEntity(); e.id=UUID.randomUUID();e.tenantId=TenantContext.tenant(); e.item=item; repository.saveAndFlush(e);identities.audit("LIBRARY_ITEM_CREATED",e.id);
        return ResponseEntity.created(URI.create("/api/library/"+e.id)).body(new View(e.id,item));
    }
}
@Entity @Table(name="library_items")
class LibraryEntity {
    @Id UUID id;
    @Column(nullable=false) UUID tenantId;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable=false,columnDefinition="jsonb") LibraryController.Item item;
}
interface LibraryRepository extends JpaRepository<LibraryEntity,UUID> {List<LibraryEntity> findAllByTenantId(UUID tenantId);}
