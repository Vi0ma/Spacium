package com.spacium.tenant;
import com.spacium.security.AppPrincipal;
import com.spacium.identity.IdentityService;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.UUID;
public final class TenantFilter extends OncePerRequestFilter {
    public static final String ACTIVE_ORG="SPACIUM_ACTIVE_ORGANIZATION";
    private final IdentityService identities;private final ObjectMapper json;
    public TenantFilter(IdentityService identities,ObjectMapper json){this.identities=identities;this.json=json;}
    @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
        try{
            var authentication=SecurityContextHolder.getContext().getAuthentication();
            if(authentication!=null&&authentication.getPrincipal() instanceof AppPrincipal user){
                TenantContext.set(new TenantContext.Identity(user.id(),null,null));
                String path=request.getRequestURI();
                boolean global=path.startsWith("/api/auth/")||path.equals("/api/organizations")||path.matches("/api/organizations/[0-9a-fA-F-]{36}/select");
                if(!global&&path.startsWith("/api/")){
                    String requested=request.getHeader("X-Organization-ID");
                    if(requested==null&&request.getSession(false)!=null)requested=(String)request.getSession(false).getAttribute(ACTIVE_ORG);
                    if(requested==null)throw new ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Select an organization first");
                    UUID tenant;
                    try{tenant=UUID.fromString(requested);}catch(IllegalArgumentException ex){throw new ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Invalid organization identifier");}
                    var membership=identities.requireMembership(user.id(),tenant);
                    TenantContext.set(new TenantContext.Identity(user.id(),tenant,membership.role()));
                    if(path.startsWith("/api/furniture")&&!java.util.Set.of("GET","HEAD","OPTIONS").contains(request.getMethod()))TenantContext.edit();
                }
            }
            chain.doFilter(request,response);
        }catch(ResponseStatusException ex){
            if(response.isCommitted())throw ex;
            response.setStatus(ex.getStatusCode().value());response.setContentType("application/problem+json");
            json.writeValue(response.getOutputStream(),org.springframework.http.ProblemDetail.forStatusAndDetail(ex.getStatusCode(),ex.getReason()==null?"Forbidden":ex.getReason()));
        }finally{TenantContext.clear();}
    }
}
