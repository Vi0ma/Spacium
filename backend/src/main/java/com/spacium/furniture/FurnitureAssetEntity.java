package com.spacium.furniture;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.UUID;
import java.time.Instant;
@Entity @Table(name="furniture_assets")
public class FurnitureAssetEntity {
 @Id UUID id;
 @Column(nullable=false) UUID tenantId;
 @JdbcTypeCode(SqlTypes.JSON) @Column(nullable=false,columnDefinition="jsonb") Furniture.Stored definition;
 @Version long version;
 Instant createdAt;Instant updatedAt;
}
