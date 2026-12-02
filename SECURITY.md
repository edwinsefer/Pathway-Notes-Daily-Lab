# Security Policy

## Scope

This policy covers the Pathway Notes Daily Creative Laboratory repository and its preview deployments. The stable Blogger Blog V12 is separate and is not modified by this project.

## Handling secrets

- Never commit API keys, passwords, access tokens, private keys, or production credentials.
- Keep secrets in approved GitHub Actions secrets or server-side hosting environment variables.
- Never prefix a secret with `VITE_`; Vite exposes those variables to browser code.
- Keep local `.env` files out of Git. Use `.env.example` only for non-secret variable names and safe placeholders.
- If a credential is exposed, revoke or rotate it immediately and inspect relevant access logs.

## Personal library data

Personal notes, saved verses, and highlights are stored in the user's browser profile. They are not encrypted or synced to a cloud account by this application. Users should not store passwords, payment details, or highly sensitive information in these notes. Exported backup files should be kept in a private, trusted location.

## Reporting

Please report suspected vulnerabilities privately through GitHub's repository security reporting features when available. Do not publish exploit details or personal data in public issues.
