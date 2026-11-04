package com.spacium.project.persistence;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ProjectRepository extends JpaRepository<ProjectEntity, UUID> {
    List<ProjectEntity> findAllByTenantIdOrderByUpdatedAtDesc(UUID tenantId);
    Optional<ProjectEntity> findByIdAndTenantId(UUID id,UUID tenantId);
}
