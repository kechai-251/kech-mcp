# Local run (B02/B03)

## Install

```bash
npm ci
```

`.npmrc` sets `legacy-peer-deps=true` so the pinned Vitest / MCP peer graph installs cleanly.

## Verify

```bash
npm run typecheck
npm test
npm run build
```

## Dev server

```bash
npm run dev
```

Defaults:

- Host: `127.0.0.1` (override with `HOST`)
- Port: `3100` (override with `PORT`)
- MCP path: `/mcp`
- Health: `GET /healthz` → `{ "status": "ok" }`

Host/Origin validation from `@modelcontextprotocol/node` is enabled for localhost binds. This is a local engineering endpoint only — production limits, TLS, and container packaging are B06+.

## Knowledge

Bundled records load from `knowledge/pqc/` at startup. Malformed JSON or schema failures abort startup (fail closed). Override directory with tests via `createKechHandler(dir)` / `loadKnowledgeStore(dir)`.

## MCP Inspector (optional)

Point Inspector at `http://127.0.0.1:3100/mcp` after `npm run dev`. All five v0.1 tools are registered: `kech_pqc_standard_lookup`, `kech_crypto_assess`, `kech_pqc_readiness`, `kech_mcp_audit`, `kech_agent_risk_assess`.
