# Security Policy

## Project Status

Recly is an open-source project under active development.

The screen recorder and podcast studio have been tested locally, but the podcast infrastructure has not undergone a comprehensive production security audit.

## Supported Versions

| Version | Status |
| --- | --- |
| Latest main branch | Best-effort security fixes |
| v2.0.0-beta.1 | Development milestone |
| v1.0.0 | Legacy release |

## Reporting a Vulnerability

Please report vulnerabilities privately using GitHub private vulnerability reporting:

https://github.com/Akash504-ai/Recly/security/advisories/new

If private reporting is unavailable, contact the maintainer privately through:

https://x.com/akashsantra999

Do not create a public issue containing vulnerability details.

## What to Include

- Vulnerability description
- Affected component or version
- Steps to reproduce
- Potential impact
- Suggested mitigation, if available

Do not include real user recordings, credentials or other sensitive data.

## Areas of Interest

- Authentication and authorization
- Cross-room data access
- Recording consent
- Media upload validation
- Session recovery
- WebSocket authorization
- Media processing
- Dependency vulnerabilities
- Storage and resource exhaustion

## Responsible Disclosure

Please allow reasonable time for investigation and remediation before publicly disclosing a vulnerability.

Testing must not disrupt services, access other users' data or violate applicable laws.

## Security Response

Security reports are handled on a best-effort basis by the maintainer.

There is currently no paid bug bounty program or guaranteed response SLA.

## Deployment

Production deployments should use HTTPS, secure credentials, private media storage, resource limits and appropriate network isolation.

See [ROADMAP.md](ROADMAP.md) for planned security improvements.
