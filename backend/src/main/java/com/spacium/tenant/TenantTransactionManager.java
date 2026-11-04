package com.spacium.tenant;
import jakarta.persistence.EntityManagerFactory;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.jdbc.datasource.DataSourceUtils;
import javax.sql.DataSource;
import java.sql.SQLException;
/** super.doBegin binds Hibernate's JDBC connection to this DataSource before SET LOCAL. */
public final class TenantTransactionManager extends JpaTransactionManager {
    public TenantTransactionManager(EntityManagerFactory emf,DataSource ds){super(emf);setDataSource(ds);}
    @Override protected void doBegin(Object transaction,TransactionDefinition definition){
        super.doBegin(transaction,definition);
        var connection=DataSourceUtils.getConnection(getDataSource());
        try(var statement=connection.prepareStatement("SELECT set_config('app.user_id',?,true),set_config('app.tenant_id',?,true)")){
            var c=TenantContext.current();
            statement.setString(1,c==null||c.userId()==null?"":c.userId().toString());
            statement.setString(2,c==null||c.tenantId()==null?"":c.tenantId().toString());
            statement.execute();
        }catch(SQLException ex){
            try{connection.rollback();}catch(SQLException rollback){ex.addSuppressed(rollback);}
            super.doCleanupAfterCompletion(transaction);
            throw new org.springframework.transaction.CannotCreateTransactionException("Cannot initialize transaction-local tenant identity",ex);
        }finally{DataSourceUtils.releaseConnection(connection,getDataSource());}
    }
}
