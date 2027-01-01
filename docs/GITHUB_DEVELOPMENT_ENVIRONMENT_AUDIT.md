# GitHub Development Environment Audit

**Audit date:** 2027-01-01  
**Repository:** `ryan23457542/orbit-currency-desk`  
**Default branch:** `main`  
**Main baseline:** `0f383b4dc507dfc4bd22728187f368bb2e4105a9`  
**Status:** PRs #174–#178 are merged. Repository-controlled hardening and repository-level merge/branch settings have been read back and verified on 2027-01-01. PR #178 post-merge `test`, `Analyze JavaScript and TypeScript`, `CodeQL`, `build`, and `deploy` checks all completed successfully. Main was verified at merge commit `0f383b4dc507dfc4bd22728187f368bb2e4105a9`. Remote branch deletion remains unavailable through the current connection.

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

The original audit snapshot contained **165 branch references**. A fresh inventory after PR #178 returned **164 branch references**, including `main`; only `main` is marked protected. Of the 163 non-main branches, a comparison against the closed-PR inventory found 143 whose current branch tip exactly matches the head SHA of a merged PR with the same branch name. One branch (`feat/friendly-universal-mobile-ux`) has a different tip from its merged PR head and was preserved. The remaining 19 branches have no matching merged PR under their current branch name and were preserved for further review.

Character System work is no longer in active product scope after PR #170. Draft PRs #166, #167, and #168 were closed with an explanation that the work is superseded. Their remote branch references were not deleted.

Do not delete every non-main branch blindly. First identify branches with open PRs, unmerged commits, unique useful work, or references from active automation. The repository now has automatic deletion of merged PR head branches enabled. A fresh check found no open PRs. The 143 exact merged-head matches are evidence-backed cleanup candidates, not deleted branches. The one branch whose tip changed after its merged PR, plus 19 branches without a same-name merged PR, remain preserved. Branch-name matching alone is not enough to declare those 20 branches obsolete; their content and automation references need further review. Remote deletion of historical branches still requires a supported ref-deletion action.

The repository currently reports `delete_branch_on_merge=true`. The active ruleset continues to protect `main` from deletion, so automatic deletion applies to merged PR head branches without weakening main protection.


### Follow-up comparison of the 20 preserved branches (2027-01-01)

A further `main`-to-branch comparison was completed after PR #177 and recorded by PR #178. These branches remain preserved; ahead/behind counts are relative to the `main` baseline observed during this pass:

| Branch | Ahead | Behind | Evidence / disposition |
|---|---:|---:|---|
| `feat/friendly-universal-mobile-ux` | — | — | Tip differs from merged PR #37 head; preserve pending ancestry review. |
| `alpha-mask-review` | 18 | 6 | Workflow, tests, docs and tooling changes; preserve. |
| `character-rig-source-prep` | 6 | 6 | Tip equals PR #169 merge SHA despite compare reporting divergence; investigate ancestry; preserve. |
| `ci/android-apk-modern-assets` | 2 | 40 | Android workflow and tests; preserve pending workflow review. |
| `ci/android-manual-build-workflow-modernization` | 6 | 43 | Android/Pages workflow and tests; preserve pending workflow review. |
| `dependabot/npm_and_yarn/capacitor/cli-9.2.1` | 1 | 46 | `package.json` update; stale candidate, not deleted. |
| `dependabot/npm_and_yarn/capacitor/core-9.2.1` | 1 | 46 | `package.json` update; stale candidate, not deleted. |
| `feat/embedded-calculation-learning` | 10 | 39 | App, tests, workflow and docs; preserve. |
| `feat/orbi-3d-multiview-pilot` | 2 | 61 | 3D pilot README and notebook; preserve. |
| `feat/reference-character-animation-rig` | 77 | 101 | Extensive character assets, masks, tests and tools; preserve. |
| `fix/calculator-event-isolation-on-screen-entry` | 2 | 162 | App and regression test changes; preserve pending comparison with current-main fix branch. |
| `fix/character-image-mapping` | 3 | 62 | App, service worker and responsive browser test changes; preserve. |
| `fix/manual-rate-reverse-direction` | 0 | 211 | Fully behind main with no unique commits in compare result; stale candidate, not deleted. |
| `orbi-rig-boundary-review` | 85 | 7 | Rig docs, review artifacts and browser tests; preserve. |
| `refactor/orbit-source-boundaries` | 12 | 7 | Architecture/app changes and removed character/SAM2 files; preserve for deliberate source-boundary review. |
| `sam2-review-upload` | 19 | 7 | Character segmentation review manifest and images; preserve. |
| `test/calculator-ui-boundary-behavior` | 3 | 165 | Calculator regression tests; preserve pending deduplication review. |
| `test/companion-hidden-trigger-recovery` | 2 | 31 | Companion responsive recovery tests; preserve pending deduplication review. |
| `test/ui-boundary-regressions-on-weight-rate-main` | 1 | 163 | Calculator boundary test changes; preserve pending deduplication review. |
| `tools/free-character-cutout-workflow` | 18 | 62 | Character cutout notebook, documentation and workflow; preserve. |

These are comparison observations, not deletion approvals. Ahead commits can contain valuable work even when a branch is far behind. Before any deletion, inspect PR references, workflow references, commit ancestry, and whether the change is already represented on `main`. The current GitHub connection exposes no ref-deletion operation; `update_ref` only moves a ref and is not a deletion substitute.


### Commit-level reference review (2027-01-01)

The current tips of all 20 preserved branches were inspected through GitHub commit metadata and commit-to-pull-request association lookup:

- `feat/friendly-universal-mobile-ux` ends with `Raise secondary text size for better readability` (`styles.css`), whose parent is the merged PR #37 head. The tip is a one-commit continuation beyond PR #37, so it is not equivalent to the merged head and remains preserved.
- `character-rig-source-prep` ends at the commit that merged PR #169 (`Enable quality checks for rig-source review PRs (#169)`). Its associated PR lookup identifies PR #169 with this branch as the base branch, confirming this ref was used as an integration/base branch and should not be treated as an ordinary stale feature branch.
- `fix/manual-rate-reverse-direction` points to the commit used as the head of PR #5 (`feat/ios-native-currency-picker`); the branch name does not match the associated PR head name. This is a historical integration relationship, not proof that the ref is safe to remove.
- `test/companion-hidden-trigger-recovery` points to a commit associated with merged PR #142 (`test/companion-trigger-recovery-safe-screen`), again with a different PR head branch name. Preserve pending ancestry/reference reconciliation.
- The other 16 tips returned no associated pull requests through GitHub's commit-to-PR association endpoint. This does not prove that they have no historical PR, workflow, issue, or external references.
- Recent tip commits on the remaining branches include alpha-mask review documentation, Android workflow test assertions, Dependabot package updates, embedded-learning CI changes, 3D pilot assets and workflow files, character-rig/SAM2 diagnostics, calculator and responsive regression tests, source-boundary workflow integration, SAM2 review material, and character cutout automation. Their branch tips therefore contain distinct subject matter that cannot be safely discarded based on age or ahead/behind counts alone.

The two Dependabot refs each contain a `package.json` bump from Capacitor 6.2.4 to 9.2.1, with no associated PR returned for the current tip. They remain candidates for later dependency-version reconciliation, not automatic deletion. The calculator regression branches and character/SAM2 branches likewise remain preserved until their unique changes are reconciled with current `main`.

The available GitHub tool inventory was searched again for a branch/ref deletion operation. No supported GitHub branch deletion action is exposed. `delete_file` deletes repository files only, and `update_ref` moves a ref; neither is a valid substitute for deleting a remote branch. No historical branch refs were deleted.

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
