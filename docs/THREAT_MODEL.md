# Threat model
Assets: tool integrity, user-supplied metadata, knowledge provenance, availability, publisher identity. Trust boundaries: client/ingress, ingress/server, server/knowledge, CI/deployment. Assume malicious clients and untrusted tool inputs; MCP annotations are not enforcement.

| Threat | Control | Verification |
|---|---|---|
| Prompt injection in input/output | typed enums, bounded strings, treat data as data, no model execution | adversarial text tests |
| SSRF / command injection | no runtime egress, shell or dynamic path access | network-denial and static review |
| Data leakage | no raw logs, no persistence, no secrets requested | log capture tests |
| Resource exhaustion | size/rate/concurrency/time limits | load and oversized input tests |
| Knowledge tampering | reviewed changes, schema validation, version/hash | corrupted fixture test |
| Misleading assessment | explicit unknowns, evidence labels, no certification | golden cases |
| Supply chain compromise | lockfile, pinned CI actions, dependency scan, least privilege | CI review |
| Cross-user exposure | stateless execution, no shared user data | parallel isolation test |
| Deployment compromise | TLS, non-root, restricted egress, secret manager | deployment review |

Residual risks: user may supply sensitive data despite warnings; heuristic findings may be incomplete; dated sources may become stale. Security owner must approve residual risks before public launch. No active scanning or offensive actions in v0.1.
