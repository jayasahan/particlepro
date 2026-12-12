# Security Policy

## Supported Versions

Security updates and supply-chain advisories apply to the latest major release line of `particlepro`:

| Version | Supported |
| --- | --- |
| `1.x` | Yes |
| `< 1.0.0` (legacy `ukussa-particles` prototype) | No |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

To report a security issue privately:

1. Use **GitHub Private Vulnerability Reporting** on the repository:
   `https://github.com/jayasahan/particlepro/security/advisories/new`
2. Include as much of the following as possible:
   - Affected package version (`particlepro@x.y.z`) and subpath (`particlepro`, `particlepro/elements`, `particlepro/browser`, etc.)
   - Minimal reproduction (HTML/JS snippet, DOM attribute payload, or framework setup)
   - Security impact (e.g., XSS via attribute parsing, prototype pollution in option merging, ReDoS, CSS injection, or supply-chain tampering)
   - Any suggested mitigation or patch

We aim to acknowledge private reports promptly, coordinate a fix and advisory where warranted, and credit reporters who wish to be acknowledged. Note that ParticlePro is maintained as an open-source project without a commercial SLA.

## Security Design & Supply-Chain Integrity

- **Zero runtime dependencies**: `particlepro` ships with zero third-party runtime dependencies, minimizing transitive supply-chain risk.
- **No network telemetry**: The library never makes outbound network requests, collects analytics, or loads remote assets at runtime.
- **No dynamic code evaluation**: Declarative `data-particles` and `<particle-pro>` attribute parsing never calls `eval`, `new Function`, or `innerHTML`.
- **npm Provenance**: Official releases published via GitHub Actions use `npm publish --provenance --access public` with OIDC (`id-token: write`), generating cryptographically verifiable Sigstore attestations linking every published npm tarball directly to its source commit and CI workflow run in `jayasahan/particlepro`.
- **Verify provenance**: Consumers can verify any installed release with:

```bash
npm audit signatures
```

## Non-Security Bugs

For ordinary rendering issues, browser quirks, or layout bugs, please use the standard [Bug Report](.github/ISSUE_TEMPLATE/bug_report.md) template.
