package com.spacium.shapes;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.UUID;
import java.time.Instant;
@Entity @Table(name="shape_templates")
public class ShapeTemplateEntity {
    @Id UUID id;
    @Column(nullable=false) UUID tenantId;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable=false,columnDefinition="jsonb") ShapeTemplates.Template definition;
    @Version long version;
    Instant createdAt;Instant updatedAt;
}
