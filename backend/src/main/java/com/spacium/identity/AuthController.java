package com.spacium.identity;
import com.spacium.security.AppPrincipal;
import com.spacium.tenant.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.authentication.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.*;
import java.util.*;
@RestController @RequestMapping("/api/auth")
public class AuthController {
    public record Registration(@Email @NotBlank @Size(max=254) String email,@NotBlank @Size(max=80) String displayName,@NotBlank @Size(min=12,max=72) String password){}
    public record Login(@NotBlank @Size(max=254) String email,@NotBlank @Size(max=72) String password){}
    public record Session(UUID userId,String email,String displayName,List<IdentityService.Organization> organizations,UUID activeOrganizationId){}
    private final IdentityService identities;private final AuthenticationManager authentication;private final SessionAuthenticationStrategy sessions;private final HttpSessionSecurityContextRepository contexts;
    public AuthController(IdentityService identities,AuthenticationManager authentication,SessionAuthenticationStrategy sessions,HttpSessionSecurityContextRepository contexts){this.identities=identities;this.authentication=authentication;this.sessions=sessions;this.contexts=contexts;}
    @GetMapping("/csrf") public Map<String,String> csrf(CsrfToken token){return Map.of("token",token.getToken(),"headerName",token.getHeaderName());}
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED) public Session register(@Valid @RequestBody Registration body,HttpServletRequest request,HttpServletResponse response){
        if(body.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)throw new IllegalArgumentException("Password must use at most 72 UTF-8 bytes");
        var registered=identities.register(body.email(),body.displayName(),body.password());
        var user=authenticate(new Login(body.email(),body.password()),request,response);
        TenantContext.set(new TenantContext.Identity(user.id(),null,null));
        request.getSession().setAttribute(TenantFilter.ACTIVE_ORG,registered.organization().id().toString());
        return session(user,request);
    }
    @PostMapping("/login") public Session login(@Valid @RequestBody Login body,HttpServletRequest req,HttpServletResponse res){
        var user=authenticate(body,req,res);TenantContext.set(new TenantContext.Identity(user.id(),null,null));
        // Never inherit an organization's selection from another authenticated account.
        req.getSession().removeAttribute(TenantFilter.ACTIVE_ORG);var organizations=identities.organizations(user.id());
        if(!organizations.isEmpty())req.getSession().setAttribute(TenantFilter.ACTIVE_ORG,organizations.getFirst().id().toString());
        return session(user,req);
    }
    private AppPrincipal authenticate(Login login,HttpServletRequest req,HttpServletResponse res){
        var auth=authentication.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(login.email(),login.password()));
        sessions.onAuthentication(auth,req,res);var context=SecurityContextHolder.createEmptyContext();context.setAuthentication(auth);SecurityContextHolder.setContext(context);contexts.saveContext(context,req,res);return (AppPrincipal)auth.getPrincipal();
    }
    @GetMapping("/me") public Session me(@AuthenticationPrincipal AppPrincipal user,HttpServletRequest request){return session(user,request);}
    private Session session(AppPrincipal user,HttpServletRequest request){
        var orgs=identities.organizations(user.id());String selection=(String)request.getSession().getAttribute(TenantFilter.ACTIVE_ORG);
        UUID active=selection==null?null:orgs.stream().map(IdentityService.Organization::id).filter(id->id.toString().equals(selection)).findFirst().orElse(null);
        return new Session(user.id(),user.getUsername(),user.displayName(),orgs,active);
    }
}
