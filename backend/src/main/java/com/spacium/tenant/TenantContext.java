package com.spacium.tenant;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.UUID;
/** Trusted only after authentication/membership lookup. Never inherited by worker threads. */
public final class TenantContext {
    public enum Role { OWNER,ADMIN,EDITOR,VIEWER }
    public record Identity(UUID userId,UUID tenantId,Role role) {}
    private static final ThreadLocal<Identity> CURRENT=new ThreadLocal<>();
    private TenantContext() {}
    public static Identity current(){return CURRENT.get();}
    public static void set(Identity identity){CURRENT.set(identity);}
    public static void clear(){CURRENT.remove();}
    public static Identity require(){
        var c=current();if(c==null||c.userId()==null||c.tenantId()==null||c.role()==null)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Select an organization with active membership");return c;
    }
    public static UUID tenant(){return require().tenantId();}
    public static void edit(){if(require().role()==Role.VIEWER)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Editor role or above is required");}
    public static void admin(){var r=require().role();if(r!=Role.OWNER&&r!=Role.ADMIN)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Organization administrator role is required");}
}
