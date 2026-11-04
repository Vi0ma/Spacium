package com.spacium.security;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import java.util.*;
public final class AppPrincipal extends User {
    private static final long serialVersionUID=1L;
    private final UUID id; private final String displayName;
    public AppPrincipal(UUID id,String email,String displayName,String hash) {
        super(email,hash,List.of(new SimpleGrantedAuthority("ROLE_USER")));this.id=id;this.displayName=displayName;
    }
    public UUID id(){return id;} public String displayName(){return displayName;}
}
