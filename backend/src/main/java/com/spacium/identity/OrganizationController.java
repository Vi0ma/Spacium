package com.spacium.identity;
import com.spacium.security.AppPrincipal;
import com.spacium.tenant.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import java.util.*;
@RestController @RequestMapping("/api/organizations")
public class OrganizationController {
    public record Name(@NotBlank @Size(max=120) String name){}
    public record AddMember(@NotBlank @Email String email,@NotNull TenantContext.Role role){}
    public record ChangeMember(@NotNull TenantContext.Role role,boolean active){}
    private final IdentityService identities;
    public OrganizationController(IdentityService identities){this.identities=identities;}
    @GetMapping public List<IdentityService.Organization> list(@AuthenticationPrincipal AppPrincipal user){return identities.organizations(user.id());}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public IdentityService.Organization create(@AuthenticationPrincipal AppPrincipal user,@Valid @RequestBody Name body,HttpServletRequest request){var org=identities.createOrganization(user.id(),body.name());request.getSession().setAttribute(TenantFilter.ACTIVE_ORG,org.id().toString());return org;}
    @PostMapping("/{id}/select") @ResponseStatus(HttpStatus.NO_CONTENT) public void select(@AuthenticationPrincipal AppPrincipal user,@PathVariable UUID id,HttpServletRequest request){identities.requireMembership(user.id(),id);request.getSession().setAttribute(TenantFilter.ACTIVE_ORG,id.toString());}
    @PatchMapping("/current") @ResponseStatus(HttpStatus.NO_CONTENT) public void rename(@Valid @RequestBody Name body){identities.rename(body.name());}
    @GetMapping("/current/members") public List<IdentityService.Member> members(){return identities.members();}
    @PostMapping("/current/members") @ResponseStatus(HttpStatus.CREATED) public void add(@Valid @RequestBody AddMember body){identities.addMember(body.email(),body.role());}
    @PatchMapping("/current/members/{userId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void change(@PathVariable UUID userId,@Valid @RequestBody ChangeMember body){identities.changeMember(userId,body.role(),body.active());}
    @GetMapping("/current/audit") public List<Map<String,Object>> audit(){return identities.audits();}
}
