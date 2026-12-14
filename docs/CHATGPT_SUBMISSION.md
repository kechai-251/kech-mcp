# ChatGPT integration and submission
Verified against OpenAI documentation on 2026-12-12; recheck before release.
Private test: deploy staging or use Secure MCP Tunnel; on ChatGPT web open Plugins > plus > Add custom MCP server, configure URL and authentication, review warning, create and install. Mention plugin using @ in new chat. Refresh tool metadata after changes. Workspace eligibility applies.
Public release: stable public HTTPS streamable HTTP endpoint; temporary/private tunnel alone is insufficient. Prepare plugin ZIP using current official package guide (do not submit this engineering archive). Include remote MCP URL and auth type in mcp.json; confirm exact manifest format against current guide. Public-data-only anonymous mode proposed. Verify organization identity and submission permissions, use eligible project, verify domain challenge, scan production tools, resolve findings, justify each annotation, provide logo, descriptions, company/privacy URLs, test prompts/responses and localization. Submit for review; publish only after approval. Security category is desired, not guaranteed; confirm taxonomy in portal.

Draft listing: KECH Security — Evidence-backed post-quantum cryptography and AI agent security guidance. Review cryptographic inventory, explore NIST PQC standards, identify readiness gaps, and assess supplied MCP and agent permission models. No live scanning or certification.
Starter prompts: Explain FIPS 203; assess a synthetic RSA/ECC inventory; evaluate six PQC readiness controls; review an MCP tool with write permissions; assess an autonomous agent handling restricted data.
Privacy policy must describe actual processing, retention, hosting, contact and rights; do not publish a placeholder as final policy.

Official references:
- https://developers.openai.com/api/docs/guides/custom-mcp-server
- https://developers.openai.com/plugins/build/mcp-server
- https://developers.openai.com/plugins/deploy/submission
- https://developers.openai.com/plugins/deploy/app-review
- https://developers.openai.com/plugins/deploy/submission-errors
