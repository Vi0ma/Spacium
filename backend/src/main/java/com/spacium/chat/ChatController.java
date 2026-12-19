package com.spacium.chat;

import com.fasterxml.jackson.databind.JsonNode;
import com.spacium.tenant.TenantContext;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/organizations/current/chat/messages")
public class ChatController {
    private final JdbcTemplate db;

    public ChatController(JdbcTemplate db) {
        this.db = db;
    }

    public record Message(UUID id, UUID authorId, String authorName, String content, Instant createdAt) {}
    public record History(List<Message> messages, boolean hasOlder) {}

    private static final RowMapper<Message> ROW = (rs, index) -> new Message(
        rs.getObject("id", UUID.class), rs.getObject("author_id", UUID.class),
        rs.getString("display_name"), rs.getString("content"), rs.getTimestamp("created_at").toInstant());

    @GetMapping
    @Transactional(readOnly = true)
    public History history(@RequestParam(required = false) UUID before,
                           @RequestParam(defaultValue = "40") int limit) {
        UUID tenant = TenantContext.tenant();
        if (limit < 1 || limit > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request between 1 and 50 messages");
        }
        String query = """
            SELECT m.id, m.author_id, u.display_name, m.content, m.created_at
            FROM organization_messages m JOIN users u ON u.id = m.author_id
            WHERE m.tenant_id = ?
            """;
        List<Object> args = new ArrayList<>();
        args.add(tenant);
        if (before != null) {
            query += """
                AND (m.created_at, m.id) < (
                    SELECT created_at, id FROM organization_messages WHERE tenant_id = ? AND id = ?
                )
                """;
            args.add(tenant);
            args.add(before);
        }
        args.add(limit + 1);
        var rows = db.query(query + " ORDER BY m.created_at DESC, m.id DESC LIMIT ?", ROW, args.toArray());
        boolean more = rows.size() > limit;
        if (more) rows.removeLast();
        Collections.reverse(rows);
        return new History(rows, more);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Message send(@RequestBody JsonNode body) {
        var identity = TenantContext.require();
        String content = body.path("content").textValue();
        if (!body.isObject() || body.size() != 1 || content == null || content.isBlank()
                || content.length() > 2000 || content.indexOf(0) >= 0
                || content.codePoints().allMatch(c -> Character.isWhitespace(c) || Character.isSpaceChar(c))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a message of 1 to 2000 characters");
        }
        return db.queryForObject("""
            WITH sent AS (
                INSERT INTO organization_messages (tenant_id, author_id, content)
                VALUES (?, ?, ?) RETURNING id, author_id, content, created_at
            )
            SELECT sent.*, u.display_name FROM sent JOIN users u ON u.id = sent.author_id
            """, ROW, identity.tenantId(), identity.userId(), content.strip());
    }
}
