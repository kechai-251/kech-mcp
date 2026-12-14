# Release gates
- Clean checkout installs with lockfile; lint/typecheck/build/test pass in CI. Proposed >=90% branch coverage for pure rule functions; no coverage-only substitutes for assertions.
- MCP Inspector initializes, lists exactly five tools, invokes each, and receives valid structured results. Annotations match behavior.
- FIPS203 returns key establishment, FIPS204/205 signatures; sources and dates preserved.
- RSA/ECC flagged; AES not mislabeled; unknown algorithm and missing controls not treated as safe; mismatched functions flagged.
- Readiness all unknown yields 0/6 documented yes and six unknowns; all yes still not certification.
- MCP audit catches contradictory read-only/write metadata; missing hints surfaced. Agent assessment flags autonomous destructive tools without approval and restricted data without isolation.
- Oversized, malformed, extra-field and injection-like inputs handled safely; no raw payloads in logs; no outbound calls; parallel requests isolated.
- Measure p95 under declared workload; document failures and remediation. Container runs non-root; dependency/secret scans pass; no unresolved high/critical findings.
- Staging endpoint works in ChatGPT with five synthetic prompts; verify actual tool calls, not model-only answers. Founder approves privacy, license, endpoint and release. Public submission readiness is separate from approval/publication.
