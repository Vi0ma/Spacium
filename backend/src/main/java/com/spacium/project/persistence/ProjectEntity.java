package com.spacium.project.persistence;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="projects")
public class ProjectEntity {
    @Id public UUID id;
    @Column(nullable=false) public UUID tenantId;
    @Column(nullable=false, length=120) public String name;
    @Column(nullable=false, length=30) public String scenario;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable=false, columnDefinition="jsonb") public String geometry;
    @Version public long version;
    @Column(nullable=false) public Instant createdAt;
    @Column(nullable=false) public Instant updatedAt;
}
