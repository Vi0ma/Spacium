package com.spacium.scenario;
import com.spacium.geometry.Geometry.*;
import org.springframework.stereotype.Component;
import java.util.*;
@Component
public class ScenarioRegistry {
    public record Scenario(String id, String name, String description, boolean available, Space defaults) {}
    private final List<Scenario> scenarios = List.of(
        new Scenario("TRUCK", "Truck Loading", "Plan a rectangular truck cargo bay.", true, new Space(new Size(2450,2700,13600),24000000)),
        new Scenario("PALLET", "Pallet Optimization", "Arrange cargo within a pallet envelope.", true, new Space(new Size(1200,1800,800),1000000)),
        new Scenario("CONTAINER", "Container Loading", "Plan a 20-foot container cargo envelope.", true, new Space(new Size(2350,2390,5890),28000000)),
        new Scenario("WAREHOUSE", "Warehouse Planning", "Storage zones and aisle constraints.", false, null),
        new Scenario("ROOM", "Room Arrangement", "Furniture and room planning.", false, null),
        new Scenario("SHELF", "Shelf Optimization", "Shelves and product organization.", false, null),
        new Scenario("CUSTOM", "Custom Space", "Draw rooms, warehouses and general-purpose spaces.", true, new Space(new Size(6000,2800,5000),1000000000L)));
    public List<Scenario> all() { return scenarios; }
    public Scenario requireAvailable(String id) {
        return scenarios.stream().filter(s -> s.id().equals(id) && s.available()).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Unsupported scenario: " + id));
    }
}
