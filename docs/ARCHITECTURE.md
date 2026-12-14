# Architecture
ADR-001 (proposed): TypeScript, supported Node LTS, official MCP SDK, Zod, Vitest, container deployment. Start with one stateless service; defer NestJS, Redis and database until justified. Pin dependencies and commit lockfile.

```mermaid
flowchart TD
 C[ChatGPT / MCP client] -->|HTTPS streamable HTTP| E[Ingress: limits and TLS]
 E --> M[MCP server: schema validation]
 M --> P[Pure assessment functions]
 P --> K[Versioned public knowledge JSON]
 M --> O[Redacted metrics]
```

Proposed endpoint: https://mcp.kech.ai/mcp. Health endpoint /healthz returns status only. Use stateless transport where SDK supports it; no session persistence. Reject unsupported methods and origins per SDK guidance. No outbound calls during tool execution. Public anonymous mode only for approved public-data workflows; private testing before public deployment. Add OAuth before any private data retrieval or persistent user state.

Layout: src/server.ts, src/tools/, src/domain/, src/schemas/, knowledge/pqc/, tests/unit/, tests/integration/, tests/security/, plugin/, docs/, .github/workflows/. Separate transport from pure domain logic. Load and validate knowledge at startup; fail closed on malformed data. Return knowledge version and review dates. Updates via reviewed PR, not automatic scraping.
