# Pathway Notes Daily — Security Hardening Plan

Date: 2026-12-02
Repository: edwinsefer/Pathway-Notes-Daily-Lab
Baseline: 7595881fd5e5d49175970d635d8bfdf344899009

## Safety boundaries
- All work stays on `security/hardening-2026-12-02`.
- Preserve `main` and the baseline snapshot branch `backup/pre-security-audit-2026-12-02`.
- Do not edit, publish to, or change settings on the stable Blogger Blog V12.
- No production deployment, merge, secret rotation, or destructive data operation without separate approval.
- Implement one stage at a time. Run its targeted tests and build before starting the next stage.
- If a stage fails validation, stop and fix or revert that stage before proceeding.

## Baseline and recovery
- Baseline commit: `7595881fd5e5d49175970d635d8bfdf344899009`.
- Snapshot branch: `backup/pre-security-audit-2026-12-02`.
- Work branch: `security/hardening-2026-12-02`.
- Rollback: discard the security branch or restore the baseline commit; do not force-push or rewrite `main`.

## Staged implementation

### Stage 1 — Replace Blogger JSONP with a same-origin server-side proxy
- Add a Vercel serverless endpoint that fetches the public Blogger JSON feed server-side.
- Restrict the endpoint to GET, impose timeout and response-size limits, validate upstream status/content type, and return JSON only.
- Change the Creative Laboratory client to use same-origin `fetch`; remove the executable JSONP callback/script injection.
- Validate Blogger post URLs and image hosts; continue extracting text only and never render feed HTML.
- Add focused proxy/client tests. Do not access Blogger publishing APIs or modify Blog V12.

### Stage 2 — Personal data privacy
- Keep personal notes local-only; do not introduce cloud sync or third-party analytics.
- Add a clear local-storage privacy notice and strengthen browser security headers/CSP after verifying all app assets and flows.
- Review XSS surfaces and avoid logging personal notes or backup contents.
- Evaluate encryption as a separate design decision because passphrase loss would make local notes unrecoverable; do not silently introduce a lockout or irreversible format migration.

### Stage 3 — Backup and restore hardening
- Add strict schema validation, per-field length/count limits, duplicate handling, and safe failure behavior.
- Preserve current data until validation and confirmation succeed.
- Add a recovery snapshot/rollback path and tests for oversized, malformed, unsupported, duplicate, and valid backups.
- Maintain backward compatibility with existing version-1 backups unless a documented migration is tested.

### Stage 4 — GitHub secrets and dependency security
- Add a suitable `.gitignore` for local secrets/build artifacts.
- Generate and commit a reproducible lockfile from the declared dependencies; switch CI to `npm ci`.
- Pin GitHub Actions to reviewed immutable commit SHAs and set least-privilege workflow permissions.
- Enable or document repository secret scanning/push protection where account permissions allow. Never print or expose secret values.

### Stage 5 — Security regression testing
- Run production build, all existing unit tests, browser E2E tests, and new security tests.
- Review the complete diff and confirm no changes to Blogger Blog V12 or `main`.
- Report remaining risks and deployment steps. Do not merge or deploy to production without separate approval.

## Acceptance gates
Each stage must pass its targeted tests and `npm run build` before the next stage begins. Full regression must pass before proposing merge. Any failed gate stops progression.
