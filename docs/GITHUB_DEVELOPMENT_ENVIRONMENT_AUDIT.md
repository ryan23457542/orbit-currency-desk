# GitHub Development Environment Audit

**Audit date:** 2027-01-01  
**Repository:** `ryan23457542/orbit-currency-desk`  
**Default branch:** `main`  
**Main baseline:** `702c34c9cd37f38c514fc4558a174ba0376ece6e`  
**Status:** PRs #174–#179 are merged. Main was verified at `702c34c9cd37f38c514fc4558a174ba0376ece6e` on 2027-01-01. The post-merge Quality, CodeQL, and GitHub Pages build/deploy checks for PR #179 completed successfully. A fresh remote branch inventory confirms that only the protected `main` branch remains. The audit below distinguishes current verified state from historical observations.

This document records observable repository state and separates verified facts from settings that could not be inspected. It is not a claim that every GitHub account-level or repository-level setting has been changed.

## 1. Repository baseline

Verified through the GitHub repository API:

- Public repository; default branch is `main`.
- GitHub Pages is enabled.
- Issues and Projects are enabled; Wiki and Discussions are disabled.
- No repository description or topics are currently set.
- No GitHub Releases are published.
- No license is declared in repository metadata. Do not add a license without an explicit owner decision.
- The root now contains `.gitignore` and `CONTRIBUTING.md`, added by merged PR #174.
- `SECURITY.md`, a pull-request template, Dependabot configuration, package manifest, and lockfile are present.

## 2. Main branch protection

The active repository ruleset **Protect main branch** (ID `30910504`) targets the default branch and is enforced.

Verified rules:

- Pull requests are required.
- Branch deletion and non-fast-forward updates are blocked.
- Required status checks are strict and must pass:
  - `test`
  - `CodeQL`
  - `Analyze JavaScript and TypeScript`
- Review threads must be resolved.
- Squash is the only merge method allowed by this ruleset.
- No bypass actors are configured; current-user bypass is `never`.
- Required approving reviews: **0**.

The zero-approval setting is not automatically a defect for a repository maintained by one owner: a mandatory second approval would block the owner from merging their own work. If additional maintainers are added later, revisit a one-approval policy and CODEOWNERS together.

Repository metadata was re-read after PR #174: squash merging is enabled; merge commits and rebase merging are disabled. The repository-level settings now agree with the main ruleset.

## 3. Branch inventory and pull-request hygiene

A fresh GitHub API inventory on 2027-01-01 confirms that the repository has exactly one remote branch:

- `main` — protected; tip `702c34c9cd37f38c514fc4558a174ba0376ece6e`.

The owner confirmed that all other remote branches were deleted. The API read-back independently verifies the resulting state: one branch, `main`, and no remaining feature, maintenance, test, or historical branch refs. This supersedes the historical branch inventory and branch-by-branch preservation analysis recorded in earlier audit snapshots.

A fresh open-pull-request query returned no open PRs. Future work should start from the current `main`, use a short-lived branch, and return through a pull request. Do not recreate previously deleted character, mascot, rig, SAM2, mask, or cutout branches; the product remains app-only.

The active main ruleset remains in force. Branch inventory and ruleset state were read independently after the branch cleanup; no main protection setting was weakened.

## 4. GitHub Actions and CI/CD

The active workflow design has clear separation:

- **Quality:** pull-request and main-push validation, locked dependency installation, npm audit, mission-integrity test, regression tests, production Pages staging build, responsive browser tests, and calculation formula browser tests.
- **CodeQL:** pull-request and main-push analysis, weekly scheduled analysis, and manual dispatch; permissions are scoped to code reading and security-event upload.
- **Pages:** deployment occurs only after a successful Quality workflow run for a push to `main`; the deploy job uses Pages write and OIDC identity-token permissions.
- **Android:** manual dispatch only. Native packaging is deferred until the founder explicitly authorizes it.

The obsolete `dependency-lockfile-preview.yml` workflow was tied to the temporary `refactor/architecture-clean-main` branch. It requested `contents: write`, pushed commits to that branch, and built an APK. It was removed by merged PR #174.

Merged PR #174 applies full-SHA action pinning, a fixed Ubuntu runner, job timeouts, non-cancelling Android build concurrency, `persist-credentials: false` on checkout steps that do not need to push, and a SHA-256 checksum alongside any future manually produced APK. The Quality screenshot artifact retention remains 14 days. The Android workflow is not dispatched by this audit.

All current external Action references are being pinned to full commit SHAs. GitHub also documents a workflow dependency lockfile that can pin transitive Action dependencies, but its current documentation lists GitHub Enterprise Cloud as the required plan; this personal repository's entitlement was not verified, so the audit does not assume that feature is available. Full-SHA pinning remains the practical baseline. See [Workflow dependency lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles).

Workflow files inspected do not require repository secrets for the current web/PWA deployment. Pages uses GitHub's OIDC deployment flow. The repository's actual secret inventory and Actions-level restrictions are not visible through the current connection.

## 5. Artifact storage

At the audit snapshot, the Actions artifact API returned **551 non-expired artifacts** totalling approximately **1.61 GiB**:

| Artifact type | Count | Approximate size |
|---|---:|---:|
| Responsive review screenshots | 529 | 1.53 GiB |
| GitHub Pages | 6 | 25.9 MiB |
| Dependency audit evidence | 9 | 0.12 MiB |
| Android APKs and other review artifacts | 7 | 16.5 MiB |

Most storage is repeated screenshot evidence. PR #174 keeps the Quality screenshot retention at 14 days. This affects newly uploaded artifacts only; it does not retroactively delete the existing artifact inventory. The repository-wide Actions retention setting and manual deletion of old artifacts require administrative access not available through the current connection.

## 6. Dependencies and security

The committed `package-lock.json` is present and uses lockfile version 3. The Quality workflow runs `npm ci` for the manifest-managed dependencies, followed by `npm audit --audit-level=low`.

One reproducibility gap remains: the workflow separately installs Playwright `1.56.1` using `npm install --no-save --package-lock=false`, while Playwright is not declared in `package.json` or represented in the committed lockfile. This bypasses the project's normal dependency manifest/lockfile contract for the browser-test runner. The appropriate correction is to add a deliberately selected Playwright version to `devDependencies`, regenerate the lockfile with the repository's Node 24/npm 11 toolchain, and remove the ad hoc install step. Do not hand-edit lockfile dependency metadata or claim this correction is complete until a clean `npm ci` and the full browser-test workflow pass.


- Dependabot is configured for npm and GitHub Actions, with weekly updates and grouped minor/patch updates.
- The Quality workflow runs `npm audit --audit-level=low`.
- The current main CI has passed dependency audit with zero reported vulnerabilities.
- CodeQL is active and required by the main ruleset.
- `SECURITY.md` documents private vulnerability reporting when available.
- Workflow files use explicit permission blocks; the former temporary workflow with `contents: write` has been removed.
- The new root `.gitignore` protects local environment files, signing material, generated Android/web output, test output, and local build products.

No `secrets.*` or `GITHUB_TOKEN` references were found in the workflow files inspected. This does not prove that the GitHub secret store is empty or that no historical secret was ever committed. Repository secret inventory, secret-scanning alert state, push-protection state, and default Actions token policy require settings/security access and were not verified.

For this public repository, confirm the status of secret scanning and push protection in GitHub's Security settings. Do not create long-lived secrets unless a workflow genuinely needs one; prefer narrowly scoped credentials and OIDC where supported.

## 7. Remaining administrative actions

These actions are identified but cannot be performed by the currently connected GitHub integration, which can read repository data and manage code/PRs but cannot administer repository settings, read secrets, or delete remote refs:

1. Review repository Actions settings: default `GITHUB_TOKEN` permissions should be read-only; restrict allowed Actions to required trusted publishers/actions; review fork-PR workflow policy.
2. Review repository and environment secrets, remove unused credentials, and keep deployment credentials short-lived.
3. Confirm secret scanning and push protection; enable private vulnerability reporting if available.
4. Set a sensible repository-wide Actions artifact/log retention period, then remove old artifacts that are no longer needed.
5. Review the 163 non-main branch refs. The latest inventory after PR #177 found 143 exact matches to merged PR head SHAs, one branch whose tip changed after its merged PR, and 19 branches with no same-name merged PR. Delete only after checking unique work and automation references. The current connection has no remote branch-deletion action, so no historical branch refs were deleted in this pass.
6. Decide whether the public project should declare an open-source license. This is an owner/legal choice, not a technical default.
7. Add a concise repository description and relevant topics.
8. Decide whether a formal versioned release process is needed; there are currently no GitHub Releases.

## 8. Official references

- [GitHub Actions secure-use reference](https://docs.github.com/en/actions/reference/security/secure-use)  
- [Workflow dependency lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles)
- [Managing repository rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)
- [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [GitHub Actions settings and artifact retention](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- [Enabling secret scanning](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/detect-secret-leaks/enable-secret-scanning)
- [Enabling push protection](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/prevent-future-leaks/enable-push-protection)

## 9. Audit integrity

This is a point-in-time record, not a permanent guarantee. Re-run the inventory after administrative settings or branch cleanup are completed. Never expose secret values in audit notes. Never claim an administrative setting has changed until its new value has been read back and verified.

## 10. Repository pages for independent inspection

- [Repository overview](https://github.com/ryan23457542/orbit-currency-desk)
- [Main branch ruleset](https://github.com/ryan23457542/orbit-currency-desk/rules/30910504)
- [Branch inventory](https://github.com/ryan23457542/orbit-currency-desk/branches)
- [Pull requests](https://github.com/ryan23457542/orbit-currency-desk/pulls)
- [GitHub Actions runs](https://github.com/ryan23457542/orbit-currency-desk/actions)
- [Repository branch settings](https://github.com/ryan23457542/orbit-currency-desk/settings/branches)
- [Repository Actions settings](https://github.com/ryan23457542/orbit-currency-desk/settings/actions)
- [Repository Actions secrets](https://github.com/ryan23457542/orbit-currency-desk/settings/secrets/actions)
- [Repository security settings](https://github.com/ryan23457542/orbit-currency-desk/settings/security_analysis)
- [Current hardening PR #174](https://github.com/ryan23457542/orbit-currency-desk/pull/174)  
- [Audit refresh PR #175](https://github.com/ryan23457542/orbit-currency-desk/pull/175)  
- [Latest verified main commit](https://github.com/ryan23457542/orbit-currency-desk/commit/0f383b4dc507dfc4bd22728187f368bb2e4105a9)  
- [Audit baseline update PR #176](https://github.com/ryan23457542/orbit-currency-desk/pull/176)  
- [Post-merge branch audit PR #177](https://github.com/ryan23457542/orbit-currency-desk/pull/177)
- [Post-PR-177 branch comparison evidence PR #178](https://github.com/ryan23457542/orbit-currency-desk/pull/178)
