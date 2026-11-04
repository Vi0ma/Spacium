package com.spacium.tenant;
import jakarta.persistence.EntityManagerFactory;
import org.springframework.context.annotation.*;
import org.springframework.transaction.PlatformTransactionManager;
import javax.sql.DataSource;
@Configuration
public class TenantInfrastructure {
    @Bean public PlatformTransactionManager transactionManager(EntityManagerFactory emf,DataSource ds){return new TenantTransactionManager(emf,ds);}
}
