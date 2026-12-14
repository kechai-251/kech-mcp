# kech-mcp

Open-source MCP server for post-quantum cryptography, AI security, and agentic security intelligence.

**Status:** v0.1 engineering baseline in progress. B02–B04 implemented: TypeScript scaffold, validated knowledge loader, `kech_pqc_standard_lookup`, `kech_crypto_assess`, and `kech_pqc_readiness`. MCP/agent tools and production hardening are not implemented yet.

License: Apache-2.0.

## Requirements

- Node.js 22+
- npm 10+

## Local run

```bash
npm ci
npm run typecheck
npm test
npm run dev
```

Local MCP endpoint (loopback only): `http://127.0.0.1:3100/mcp`  
Health: `http://127.0.0.1:3100/healthz`

See [docs/LOCAL_RUN.md](docs/LOCAL_RUN.md) for details.

## Implemented in this baseline

| Tool | Status |
|---|---|
| `kech_pqc_standard_lookup` | Implemented (bundled snapshot lookup) |
| `kech_crypto_assess` | Implemented (inventory heuristics) |
| `kech_pqc_readiness` | Implemented (six-control checklist proxy) |
| `kech_mcp_audit` | Not yet (B05) |
| `kech_agent_risk_assess` | Not yet (B05) |

Knowledge under `knowledge/pqc/` is a **dated KECH-authored public NIST summary snapshot**, not live NIST data.

## Foundation docs

Engineering specs live in [`docs/`](docs/). Start with `docs/AGENTS.md` and `docs/CURSOR_START.md`.
