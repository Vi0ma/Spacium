# Development milestones

Target delivery: January 31, 2027. Acceptance follows executed behavior and documented limits.

- **M1 — verified:** project CRUD, scenarios, object library, interactive manual editing and PostgreSQL save/reopen.
- **M2 — verified:** deterministic box heuristic, validated placements/locks/support, preview/cancel/accept, real metrics and persistence.
- **M3 — locally verified:** sessions/CSRF, organizations, membership roles, trusted scope, service RBAC, separate database roles and forced membership-aware RLS.
- **M4A — verified:** searchable Scene Explorer, exact support hierarchy, detailed inspector, focus/visibility, stable IDs and preserved mouse translation.
- **M4A.1 — verified:** independent names/references/notes and non-interactive projected labels; metadata preserved across packing, duplication and restart.
- **M4B — locally verified:** typed BOX/CYLINDER/PRISM/EXTRUDED_POLYGON source geometry, actual meshes, interactive bounded sketch history/snapping/vertices, private versioned Shape Library, independent project snapshots, geometry-specific inspection, conservative AABB/floor-only rules and explicit box-only packing gate. Git checkpoint/restored backup verified; legacy data hashes preserved. Backend 81 tests, frontend 37 tests/build, real shape browser journey and full earlier regressions pass. See verification.md for exact counts, restart results, screenshots and performance measurements.

- **M4B.2 - locally verified:** deterministic mixed upright footprint packing, JTS concave collision validation, conservative cylinder proxies, source volumes and preserved versioned preview/accept workflow. See [4B.2 verification](verification-milestone-4b2.md) for acceptance status and evidence.

- **M4C:** real direct and XYZ input, validated catalog drops, shared snapping, bounded history, synchronized SVG/3D views, X-Ray and world-point measurement. See verification-milestone-4c.md for executed acceptance and limits.

Future roadmap (not part of 4C): persisted arrangements/runs/history, meaningful comparisons/analytics and exports; then deployment hardening, accessibility/performance review, reports and defense preparation. Arbitrary tilt, polygon holes, GLB/glTF imports and engineering mesh/physical stability analysis remain separate future capabilities. Mixed upright packing is implemented in 4B.2. Production deployment still needs HTTPS, secret operations, recovery/invitations, rate limits and security review.
