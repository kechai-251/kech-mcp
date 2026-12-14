# Delivery backlog
| ID | Work | Owner role | Depends | Estimate |
|---|---|---|---|---|
| B01 | Approve charter, license, public data | Founder | none | 1d |
| B02 | Scaffold TS, SDK, CI, schemas | Engineering | B01 | 2d |
| B03 | Knowledge loader and standard lookup | Engineering | B02 | 1d |
| B04 | Crypto assessment and readiness | Engineering | B03 | 3d |
| B05 | MCP and agent risk tools | Engineering | B02 | 3d |
| B06 | HTTP transport, limits, container | Engineering | B04,B05 | 3d |
| B07 | Security and contract test gates | Security/engineering | B06 | 3d |
| B08 | Approved staging deployment and private ChatGPT test | Engineering/founder | B07 | 3d |
| B09 | Privacy, metadata, package, domain verification | Founder/engineering | B08 | 3d |
| B10 | Beta feedback, fixes and submission approval | Founder/security | B09 | 5d |
Estimates are planning assumptions; review timing is external. Each item requires passing relevant acceptance criteria and a reviewed PR.
