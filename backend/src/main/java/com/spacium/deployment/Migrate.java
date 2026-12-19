package com.spacium.deployment;

import org.flywaydb.core.Flyway;

// Invoked explicitly by PropertiesLauncher. No web server or runtime pool.
public final class Migrate {
    public static void main(String[] args) {
        var flyway = Flyway.configure()
            .dataSource(System.getenv("DB_URL"), "spacium_migrator", System.getenv("MIGRATION_DB_PASSWORD"))
            .cleanDisabled(true).validateOnMigrate(true).load();
        flyway.migrate();
        flyway.validate();
    }
}
