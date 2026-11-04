package com.spacium.furniture;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
interface FurnitureAssetRepository extends JpaRepository<FurnitureAssetEntity,UUID> {
 List<FurnitureAssetEntity> findAllByTenantIdOrderByUpdatedAtDesc(UUID tenantId);
 Optional<FurnitureAssetEntity> findByIdAndTenantId(UUID id,UUID tenantId);
}
