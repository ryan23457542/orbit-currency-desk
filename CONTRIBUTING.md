# Contributing to ORBIT Currency Desk

ORBIT is maintained with a small, reviewable change process. The goal is reliable software that helps people understand and make their own decisions—not a workflow that creates unnecessary complexity.

## Before changing code

1. Start from the latest `main` branch.
2. Read the [README](README.md), [Engineering Excellence Standard](docs/ENGINEERING_EXCELLENCE_STANDARD.md), and [Foundational Human Purpose & Engineering Guardrails](docs/FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS.md).
3. Keep changes cohesive. Separate unrelated concerns, but do not create tiny modules without a real ownership or testing benefit.
4. Preserve the foundational conversation record at `docs/conversation-records/2026-12-30-formula-and-human-understanding.txt` byte-for-byte.
5. Do not reintroduce the removed Character System or its runtime/assets.

## Branches and pull requests

Use short-lived branches created from current `main`. Suggested prefixes:

- `feat/` — user-facing capability
- `fix/` — defect correction
- `chore/` — maintenance and repository tooling
- `docs/` — documentation
- `security/` — security hardening
- `test/` — test-only changes

Open a pull request for changes to `main`. Describe the user or engineering need, the approach, relevant trade-offs, verification evidence, and anything that remains unverified. Keep a PR focused enough to review as one coherent unit. Resolve review threads before merging. The repository ruleset currently requires the configured quality and security checks and permits squash merging.

Do not force-push shared branches or bypass repository rules. Delete a short-lived branch after its PR is merged when it is no longer needed.

## Local verification

Use the committed lockfile and a clean install:

```sh
npm ci
npm test
npm audit --audit-level=low
```

The GitHub Quality workflow additionally builds the production Pages staging directory and runs responsive and calculation browser checks. CodeQL runs on pull requests, main pushes, and a weekly schedule. A green local test suite does not replace required CI checks.

## GitHub Actions and security

- Pin third-party Actions to a full commit SHA and include the release tag as a comment.
- Grant only the permissions a workflow or job needs. Keep read-only permissions as the default.
- Set `persist-credentials: false` on checkout steps that do not need to push.
- Use bounded job timeouts and appropriate concurrency controls.
- Do not expose secrets to pull-request code. Avoid `pull_request_target` unless a separately reviewed design proves it is necessary and safe.
- Do not add credentials, signing keys, local environment files, generated APKs, or build output to Git.
- Prefer short-lived, narrowly scoped credentials and OIDC over long-lived repository secrets when a supported integration requires authentication.
- Keep dependency manifests and lockfiles authoritative; do not copy third-party packages into first-party source.
- Review Dependabot updates through CI rather than merging dependency changes blindly.

## Android packaging

The Android workflow is manual-only. Do not dispatch it or produce APKs as part of routine web/PWA development. Native packaging begins only after the founder explicitly confirms that the web/PWA product is ready and authorizes the Android build.

## Product and verification integrity

Do not claim that a device, browser, deployment, or native build was tested unless the relevant check actually ran. State the environment and evidence. Technical review must be performed by the maintainer; do not ask non-specialist users to approve implementation details they cannot reasonably evaluate.

## Official GitHub references

- [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
- [Managing repository rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)
- [Managing GitHub Actions settings and artifact retention](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- [Enabling secret scanning](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/detect-secret-leaks/enable-secret-scanning)
- [Enabling push protection](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/prevent-future-leaks/enable-push-protection)
