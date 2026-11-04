package com.spacium.shapes;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
interface ShapeTemplateRepository extends JpaRepository<ShapeTemplateEntity,UUID> {
    List<ShapeTemplateEntity> findAllByTenantIdOrderByUpdatedAtDesc(UUID tenantId);
    Optional<ShapeTemplateEntity> findByIdAndTenantId(UUID id,UUID tenantId);
}
