package com.spacium.deployment;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

@Component
@Profile("production")
@Order(-150)
public class ProductionFilter extends OncePerRequestFilter {
    private final JdbcTemplate db;
    private final Path uploads;
    private final Map<String,Integer> counts = new HashMap<>();
    private long minute;

    public ProductionFilter(JdbcTemplate db, @Value("${spacium.assets.upload-root}") String directory) {
        this.db = db;
        this.uploads = Path.of(directory);
    }

    // A single private API container receives traffic only from the edge.
    private synchronized boolean allowed(String key, int limit) {
        long now = System.currentTimeMillis() / 60000;
        if (now != minute) {
            counts.clear();
            minute = now;
        }
        if (counts.size() >= 10000 && !counts.containsKey(key)) return false;
        return counts.merge(key, 1, Integer::sum) <= limit;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        String path = request.getRequestURI();
        if ("/internal/ready".equals(path) && "GET".equals(request.getMethod())) {
            boolean ready;
            try {
                ready = Files.isWritable(uploads) && Boolean.TRUE.equals(db.queryForObject(
                    "SELECT relrowsecurity AND relforcerowsecurity AND current_user='spacium_runtime' " +
                    "FROM pg_class WHERE oid='public.organization_messages'::regclass", Boolean.class));
            } catch (RuntimeException unavailable) {
                ready = false;
            }
            response.setStatus(ready ? 204 : 503);
            return;
        }
        if ("POST".equals(request.getMethod())) {
            int limit = switch (path) {
                case "/api/auth/login" -> 20;
                case "/api/auth/register" -> 6;
                case "/api/organizations/current/chat/messages" -> 60;
                case "/api/optimizations/preview", "/api/optimizations/previews" -> 30;
                default -> 0;
            };
            String client = request.getHeader("X-Spacium-Client");
            if (limit > 0 && !allowed(path + "|" + (client == null ? request.getRemoteAddr() : client), limit)) {
                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                response.setContentType("application/problem+json");
                response.getWriter().write("{\"detail\":\"Too many requests. Try again in a minute.\"}");
                return;
            }
        }
        chain.doFilter(request,response);
    }
}
