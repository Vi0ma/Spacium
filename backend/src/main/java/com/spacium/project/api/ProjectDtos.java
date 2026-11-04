package com.spacium.project.api;
import com.spacium.geometry.Geometry.Space;
import com.spacium.geometry.Geometry.Box;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
public final class ProjectDtos {
    private ProjectDtos() {}
    public record Write(@NotBlank @Size(max=120) String name, @NotBlank String scenario,
                        @NotNull @Valid Space space, @NotNull @Size(max=500) List<@NotNull @Valid Box> objects,
                        @Min(0) long version) {}
    public record View(UUID id, String name, String scenario, Space space, List<Box> objects,
                       long version, Instant createdAt, Instant updatedAt) {}
}
