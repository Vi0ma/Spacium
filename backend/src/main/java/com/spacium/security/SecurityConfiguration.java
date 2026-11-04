package com.spacium.security;
import com.spacium.identity.IdentityService;
import com.spacium.tenant.TenantFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.*;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.*;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.*;
import org.springframework.security.web.authentication.session.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.session.web.http.DefaultCookieSerializer;
import org.springframework.beans.factory.annotation.Value;
import java.util.*;

@Configuration
public class SecurityConfiguration {
    @Bean public PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder(12);}
    @Bean public HttpSessionCsrfTokenRepository csrfRepository(){return new HttpSessionCsrfTokenRepository();}
    @Bean public HttpSessionSecurityContextRepository contextRepository(){return new HttpSessionSecurityContextRepository();}
    @Bean public SessionAuthenticationStrategy sessionStrategy(HttpSessionCsrfTokenRepository csrf){return new CompositeSessionAuthenticationStrategy(List.of(new ChangeSessionIdAuthenticationStrategy(),new CsrfAuthenticationStrategy(csrf)));}
    @Bean public UserDetailsService userDetails(JdbcTemplate db){return email->db.query("SELECT id,email,display_name,password_hash FROM users WHERE email=?",(r,n)->new AppPrincipal(r.getObject(1,UUID.class),r.getString(2),r.getString(3),r.getString(4)),email.trim().toLowerCase(Locale.ROOT)).stream().findFirst().orElseThrow(()->new UsernameNotFoundException("Invalid credentials"));}
    @Bean public AuthenticationManager authenticationManager(UserDetailsService users,PasswordEncoder passwords){
        var provider=new DaoAuthenticationProvider(users);provider.setPasswordEncoder(passwords);return new ProviderManager(provider);
    }
    @Bean public DefaultCookieSerializer cookieSerializer(@Value("${server.servlet.session.cookie.secure:false}") boolean secure){
        var cookie=new DefaultCookieSerializer();cookie.setCookieName("SPACIUM_SESSION");cookie.setUseHttpOnlyCookie(true);cookie.setUseSecureCookie(secure);cookie.setSameSite("Lax");cookie.setCookiePath("/");return cookie;
    }
    @Bean public SecurityFilterChain security(HttpSecurity http,IdentityService identities,ObjectMapper json,HttpSessionCsrfTokenRepository csrf,HttpSessionSecurityContextRepository contexts)throws Exception{
        var csrfHandler=new CsrfTokenRequestAttributeHandler();
        http.csrf(c->c.csrfTokenRepository(csrf).csrfTokenRequestHandler(csrfHandler))
            .securityContext(c->c.securityContextRepository(contexts))
            .authorizeHttpRequests(c->c.requestMatchers("/api/auth/csrf","/api/auth/login","/api/auth/register","/error").permitAll().anyRequest().authenticated())
            .exceptionHandling(c->c.authenticationEntryPoint((req,res,ex)->{res.setStatus(401);res.setContentType("application/problem+json");json.writeValue(res.getOutputStream(),org.springframework.http.ProblemDetail.forStatusAndDetail(org.springframework.http.HttpStatus.UNAUTHORIZED,"Authentication required"));})
                .accessDeniedHandler((req,res,ex)->{res.setStatus(403);res.setContentType("application/problem+json");json.writeValue(res.getOutputStream(),org.springframework.http.ProblemDetail.forStatusAndDetail(org.springframework.http.HttpStatus.FORBIDDEN,"Access denied or missing CSRF token"));}))
            .logout(c->c.logoutUrl("/api/auth/logout").invalidateHttpSession(true).deleteCookies("SPACIUM_SESSION").logoutSuccessHandler((req,res,a)->res.setStatus(204)))
            .addFilterAfter(new TenantFilter(identities,json),AnonymousAuthenticationFilter.class);
        return http.build();
    }
}
