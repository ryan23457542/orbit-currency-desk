# ORBIT Engineering Excellence Standard

**Status:** Living project standard  
**Applies to:** Product code, tests, assets, CI/CD, deployment, documentation, and maintenance  
**Review cadence:** At least quarterly, and whenever a material defect, security issue, platform change, or repeated workflow bottleneck reveals a gap.

## 1. Purpose and operating principles

ORBIT should adopt professional engineering practices because they measurably improve correctness, delivery speed, reliability, security, and maintainability—not because a practice is fashionable.

1. **Evidence before changes.** Reproduce defects, inspect runtime and repository evidence, research authoritative sources, establish root cause, then implement a focused correction.
2. **Quality is continuous.** Design, implementation, testing, security, accessibility, and performance checks happen throughout development, not only at the end.
3. **Small, reviewable changes.** Prefer cohesive, independently verifiable changes. Avoid unrelated refactors in defect fixes and avoid long-lived branches where practical.
4. **Automate repeatable work.** Automate deterministic checks and deployments while retaining human review for product judgment, visual quality, and high-impact decisions.
5. **Measure outcomes.** Track feedback time, defect recurrence, user-visible performance, change failures, and recovery—not activity or commit volume.
6. **Keep the system understandable.** Prefer simple solutions with clear ownership and observable behavior over unnecessary frameworks, abstractions, or process.
7. **Learn and update.** Treat this document as a living standard. Recheck current official documentation, standards, upstream release notes, and relevant incident reports before changing technical policy.

## 2. Standard change lifecycle

For every non-trivial change:

### 2.1 Define the change
- State the user problem, expected outcome, scope, non-goals, and acceptance criteria.
- Identify affected screens, languages, viewport classes, browser/device classes, data paths, offline behavior, and integrations.
- Identify compatibility, migration, security, performance, and accessibility risks.
- Decide how correctness will be demonstrated before implementation begins.

### 2.2 Inspect before editing
- Inspect the current implementation, related modules, tests, assets, workflow configuration, and relevant Git history.
- Reproduce the current behavior and capture useful evidence: logs, stack traces, network activity, screenshots, DOM/layout measurements, and test output.
- Separate verified facts from hypotheses. Do not patch a plausible cause without evidence.

### 2.3 Research authoritative sources
Choose sources relevant to the actual technology and failure:
- Official language, browser, framework, platform, and API documentation.
- Current web/platform standards and security guidance.
- Upstream issue trackers, pull requests, changelogs, and release notes.
- Maintained project documentation and reproducible bug reports.
- ORBIT's own history, tests, and previous root-cause records.

Prefer primary sources. Record exact URLs, versions/dates, relevant findings, and why the evidence applies to ORBIT. Do not transplant another project's workaround without verifying matching conditions.

### 2.4 Design and implement
- Write down the causal chain and the proposed correction for defects.
- Prefer the smallest cohesive design that satisfies acceptance criteria.
- Preserve established product behavior and documented constraints.
- Avoid arbitrary timeouts, unexplained constants, broad selectors, swallowed errors, and speculative fallbacks.
- For architecture changes, document alternatives, trade-offs, migration/rollback, and operational impact.
- Keep user-facing copy, Myanmar typography/readability, and responsive layouts in scope when relevant.

### 2.5 Test and review
- Add tests that fail against the defective behavior and pass after the correction.
- Run targeted tests first, then the complete required suite.
- Inspect relevant screenshots and real runtime behavior; a green test suite alone does not establish visual correctness.
- Review the full diff for unintended changes, dead code, accessibility regressions, dependency changes, and security exposure.
- Report exact checks, counts, links, artifacts, and remaining risks. Never describe an unrun check as passing.

## 3. Architecture and code quality

- Keep responsibilities cohesive and boundaries explicit; avoid coupling unrelated UI, domain logic, storage, and platform-specific behavior.
- Prefer pure, deterministic domain functions for currency/weight calculations and other business rules where practical.
- Validate untrusted input at boundaries. Define behavior for invalid, missing, stale, and extreme values.
- Make asynchronous state transitions explicit; handle cancellation, stale responses, duplicate events, and lifecycle cleanup.
- Avoid hidden global mutable state. Document intentional shared state and ownership.
- Use semantic HTML, accessible names, keyboard support, focus management, and predictable error states.
- Remove obsolete code/assets only after confirming there are no runtime, offline-cache, test, documentation, or migration references.
- Keep dependencies minimal. Pin or constrain versions deliberately, review changelogs, and test upgrades before adoption.
- Prefer readable code and meaningful names over cleverness. Refactor when it reduces demonstrated complexity or recurring defects.

## 4. Testing strategy

Use a risk-based test pyramid. Not every change needs every test category, but critical user journeys must remain covered.

| Layer | Purpose | ORBIT expectation |
|---|---|---|
| Static checks | Catch syntax, formatting, unsafe patterns, and contract errors early | Run on every PR where configured |
| Unit tests | Verify calculations, parsing, validation, and isolated logic | Cover business-critical rules and edge cases |
| Integration tests | Verify connected modules, persistence, localization, and service-worker behavior | Add for cross-module behavior |
| Browser/acceptance tests | Verify actual user journeys and rendered behavior | Required for navigation, currency/weight/trade calculations, history/export, localization, offline behavior, and major UI changes |
| Visual review | Catch spacing, clipping, scale, contrast, and rendering regressions | Review screenshots at affected viewport sizes |
| Accessibility checks | Catch semantic, keyboard, focus, and contrast problems | Include automated checks plus focused manual review |
| Performance checks | Detect regressions in responsiveness, loading, and visual stability | Measure critical paths and compare against a baseline |
| Security checks | Detect vulnerable dependencies and unsafe application behavior | Apply relevant OWASP ASVS controls and dependency review |

Testing rules:
- Tests must be deterministic, isolated, and meaningful. Fix flaky tests at their cause; do not hide instability by weakening assertions or adding arbitrary waits.
- Prefer condition-based waits over fixed sleeps.
- Test boundaries and failure paths, not only the happy path.
- Use representative data and minimize unnecessary fixtures.
- Keep fast feedback fast; target a few minutes for the unit/static stage and aim for a useful PR feedback cycle under ten minutes where runner and browser costs allow. Measure before optimizing.
- Run full critical coverage before merge. Selective tests may supplement but must not silently replace required coverage.
- Use retries only to diagnose infrastructure/test flakiness; a retry must not turn a flaky required test into an unqualified green result.

### ORBIT critical regression coverage
Maintain coverage for:
- Currency and weight calculations, formatting, rounding, and invalid input.
- English and Myanmar localization, font rendering, line wrapping, and reading comfort.
- Responsive layouts across narrow phones, common phones, tablets, and desktop.
- Navigation between utility screens, rapid screen switching, focus handling, and stale asynchronous work.
- Manual-rate entry, currency-pair selection, weight units, trade estimates, saved history, and CSV export.
- Offline startup, local-data persistence, service-worker cache updates, and missing/stale asset handling.
- Accessibility basics: keyboard navigation, focus visibility, labels, and reduced-motion behavior.

## 5. CI and dependency management

- Required PR checks must run against the latest PR head. Merge only when required checks pass, the PR is mergeable, and no blocking review or conflict remains.
- Protect `main` with a repository ruleset: require pull requests and the critical CI checks, block force pushes and branch deletion, and require review conversations to be resolved. Require an independent approval only when an independent reviewer is available; do not create a self-approval deadlock for a solo-maintained project.
- Keep the project runtime on a supported Node.js LTS line. Track runtime end-of-life and GitHub Actions runner-runtime deprecations; verify compatibility before upgrading the runtime or action majors.
- Keep permissions least-privilege at workflow and job level. Use read-only defaults; grant write permissions only to the job that needs them.
- Pin third-party GitHub Actions to verified full commit SHAs, or use GitHub's workflow dependency lockfile where available. Review action source and update pins deliberately.
- Commit the package-manager lockfile when introducing npm-managed dependencies; use `npm ci` in CI for reproducible installs. Do not claim reproducibility while installing untracked, unpinned packages.
- Cache package-manager download data with the package manager's supported setup action (for npm, `actions/setup-node` with `cache: npm`) and a lockfile-based key. This does not cache `node_modules`.
- Do not cache Playwright browser binaries by default. Playwright's CI guidance notes that restoring browser binaries can take as long as downloading them, while Linux system dependencies are not cached. Consider browser caching only after measuring a repeatable net time saving; if enabled, key it by OS and the exact Playwright version. Treat every cache as disposable and never as a required build input.
- Use workflow concurrency groups to cancel superseded PR runs when safe.
- Split independent test groups into separate jobs only when measurements show a net improvement and resource contention does not reduce stability. Playwright's CI guidance recommends conservative worker counts for reproducibility; use sharding or parallel jobs only after measuring.
- Keep artifacts useful: upload screenshots, traces, logs, and reports on failure or when a reviewer needs them. Set sensible retention.
- Record job durations and cache hit/miss behavior. Optimize the slowest measured stage first.
- Never remove critical tests simply to make CI faster.

## 6. Security and software supply chain

Use OWASP ASVS 5.0.0 as a security verification reference and select controls appropriate to this application; do not blindly apply every requirement.

- Keep secrets out of source, logs, screenshots, test fixtures, and client-side bundles.
- Validate and safely encode user-controlled data at trust boundaries.
- Review browser storage, service-worker caching, external navigation, and any future API integration for data exposure.
- Minimize workflow token permissions and avoid exposing secrets to untrusted pull-request code.
- Review dependency provenance, update history, advisories, and transitive dependency changes.
- Use Dependabot for routine npm and GitHub Actions update proposals; keep major updates separate for deliberate review, and run the full required CI suite on every update.
- Use CodeQL or an equivalent maintained static-analysis tool for supported application languages. Review alerts and document any accepted risk with rationale and a review date.
- Pin workflow actions and review third-party action source. Where GitHub workflow dependency lockfiles are available, evaluate adopting them to lock transitive action dependencies as well.
- Add threat-model notes for new authentication, sensitive data, external API, payment, or privileged deployment features.
- Define a responsible update/remediation path when a vulnerability is found.

## 7. Performance and user experience

Measure real user journeys, especially on lower-powered mobile devices.

### Web performance targets
Use Core Web Vitals as reference targets at the 75th percentile, segmented by mobile and desktop where field data is available:
- LCP: 2.5 seconds or less.
- INP: 200 milliseconds or less.
- CLS: 0.1 or less.

These are goals for observed user experience, not guarantees inferred from a single local test. Where field data is unavailable, use repeatable lab measurements and clearly label them as lab results.

### ORBIT-specific performance
- Measure screen transition latency, tap-to-response time, long tasks, layout shifts, asset decode/load time, and memory use.
- Avoid repeated layout reads/writes, unnecessary timers, expensive work during navigation, and animation loops that do not add user value.
- Respect reduced-motion preferences and keep static artwork static when specified.
- Measure the cost of rendering utility screens and loading the app shell; optimize image formats and dimensions without degrading clarity or accessibility.
- Profile before optimizing; compare before/after measurements on the same device/browser conditions.

## 8. Reliability, observability, and release safety

- Provide actionable diagnostics for unexpected failures without exposing secrets or personal data.
- Log enough context to reproduce issues: operation, relevant state, error category, and correlation context where appropriate.
- Monitor user-visible health and define service-level objectives when meaningful usage/operational data exists.
- Keep changes small and deployable. Use preview environments for PR validation where configured.
- Production deployment must be triggered only after the required quality workflow succeeds on `main`; deploy the exact commit SHA that passed those checks, not an unverified later branch head.
- Serialize production deployments and do not cancel an in-progress deployment. Failed or cancelled quality runs must never deploy.
- For higher-risk releases, use staged rollout/canary or a reversible release strategy when the hosting platform supports it.
- Maintain a known-good revision and a documented rollback path. Verify rollback feasibility before high-impact changes.
- Releases, native builds, and production actions remain subject to their separate authorization requirements.

## 9. Pull request and review standard

Every substantive PR should explain:
- Problem and user impact.
- Scope and non-goals.
- Evidence and reproduction steps.
- Research sources and relevant findings.
- Root cause or design rationale.
- Implementation summary and trade-offs.
- Tests added/changed and exact validation results.
- Screenshot/artifact links for UI changes.
- Performance/security/accessibility impact where relevant.
- Remaining risks, follow-up work, and rollback considerations.

Reviewers should check correctness, maintainability, test quality, security, accessibility, performance, compatibility, and scope. Review the behavior and evidence, not just the diff's appearance.


## 9.1 Mandatory PR topology and merge-safety protocol

This section is a hard release gate. It applies to every merge into `main`, with the deeper topology checks mandatory whenever PRs depend on one another, share a branch, are retargeted, are rebased, are consolidated, or have previously been merged in part.

### A. Establish the actual branch graph before acting
- Fetch the current remote `main` and every involved PR head/base. Record their exact commit SHAs and the time of inspection.
- Classify every PR as independent or dependent/stacked. For a stack, write the complete ordered graph (for example, `main <- PR A <- PR B <- PR C`) and identify the lowest unmerged PR.
- Inspect commit ancestry and merge bases, not only GitHub's `mergeable` flag or the PR title. Use commit graph/history, merge-base, and base...head comparisons to establish what each PR actually contains.
- Compare changed-file lists and patch/content equivalence across all involved PRs and current `main`. Identify duplicate, overlapping, dependent, conflicting, and already-landed changes explicitly.
- If any branch relationship, diff boundary, or commit ancestry is uncertain, stop. Do not guess, retarget, merge, or force-update a branch.

### B. Account for the repository's merge method
- Read the repository's enabled merge methods and active ruleset before choosing a strategy. The repository's configured method is authoritative; never assume a method is available.
- ORBIT currently uses squash-only merging. A squash merge creates a new commit identity rather than preserving the feature branch's original commit ancestry. Therefore, do not assume a previously squashed branch is automatically clean to reuse or that changing a stacked PR's base to `main` will remove already-landed changes from its diff.
- After a squash merge, re-fetch `main`, compare the next PR against its new base, and verify that its diff contains only changes not already delivered. If the ancestry/diff cannot be proven clean, stop and rebuild the remaining work from the latest `main` or use a verified integration PR. Never blindly retarget a dependent PR.
- Do not merge a middle/top PR in isolation from its required lower layers. For a true stack, follow GitHub's supported bottom-up/contiguous-stack merge semantics and confirm that every lower PR is ready. If the available API or tooling cannot safely perform the supported stack operation, do not approximate it with a sequence of risky writes.

### C. Mandatory pre-merge gate
A PR is merge-ready only when all applicable items are verified:
- It is not Draft and its scope, acceptance criteria, and remaining risks are explicit.
- Its base is correct and current; the head SHA tested by CI is still the current head SHA.
- All required checks have completed successfully on the latest relevant commit. No pending, skipped-required, cancelled, stale, or unexplained failing check is treated as a pass.
- GitHub reports no merge conflict; required reviews and review-thread resolution satisfy the active ruleset.
- The complete diff has been reviewed for unintended files, duplicated changes, generated artifacts, workflow regressions, security/accessibility/performance effects, and scope creep.
- For dependent PRs, every lower dependency is merged or is included in the same supported atomic stack operation and independently satisfies the same requirements.
- The intended merge method is allowed by repository settings and preserves the intended final tree/history.
- A recovery plan exists for high-impact changes, including the known-good `main` SHA and a clear revert/rollback path.

A green CI result or `mergeable: true` alone is never sufficient evidence of merge readiness.

### D. Controlled merge execution and post-merge verification
- Merge one independent change or one verified contiguous stack at a time. Do not batch unrelated PRs merely to reduce clicks.
- Capture the pre-merge `main` SHA. After the merge, fetch the new `main` SHA and inspect the resulting commit, tree, and changed-file set.
- Verify that the merged change appears exactly once, that dependent PR diffs have the expected new base and contain no already-landed work, and that no unrelated files were introduced or lost.
- Wait for the required post-merge quality/security checks on the exact new `main` commit. Confirm the Pages/deployment workflow uses that verified commit before claiming the live preview is updated.
- If a post-merge check fails or the resulting diff is unexpected, stop further merges immediately. Reproduce and diagnose the cause, then revert or recover from the known-good revision where appropriate. Do not stack more changes on a broken or unverified `main`.

### E. Safe consolidation when a stack cannot be merged cleanly
- First inventory every PR's unique intended change and its dependencies. Do not copy a stack head wholesale without proving which files/changes are unique and which are inherited.
- If consolidation is the safest option, create a fresh integration branch from the latest verified `main`. Add only the reviewed, still-needed changes; preserve newer `main` versions of shared files such as CI workflows unless a deliberate, evidence-backed merge is performed.
- Compare the integration branch against `main` and against every source PR. Prove that each intended change is represented once, no required change is omitted, no already-merged change is reintroduced, and no source-of-truth file is accidentally downgraded.
- Run the full required validation on the integration PR. Keep the original PRs open until the replacement is verified and the maintainer explicitly authorizes closing or superseding them.
- Never create a consolidation branch simply to make the PR count smaller. It must reduce real integration risk and remain reviewable.

### F. No-go conditions
Stop and report the evidence instead of merging when:
- The PR dependency graph or merge base is unknown.
- A PR is Draft, required checks are not green/current, or review requirements are unmet.
- A squash/rebase/retarget operation may reintroduce already-merged changes.
- The proposed action requires force-pushing, bypassing rules, deleting a branch with unresolved dependents, or weakening checks without explicit owner authorization and a documented recovery plan.
- The final tree cannot be predicted and verified with reasonable confidence.

Every merge decision must leave a concise audit trail in the PR or its linked engineering record: source links, inspected SHAs, dependency graph, merge method, checks, changed-file comparison, decision, post-merge SHA, and remaining risks.

**Non-negotiable rule:** No evidence, no merge. When uncertain, preserve the current branches and stop; a delayed merge is safer than an irreversible, duplicated, or cascadingly broken integration.


## 9.2 Immediate, independent PR lifecycle and owner-approval gate

This is the default operating workflow for every PR. The objective is to keep changes small, independent, reviewable, and continuously integrated instead of allowing ready work to accumulate into a dependent stack.

### A. Start each PR independently
- Create each feature/fix branch from the latest verified `main` and target its PR directly at `main` by default.
- Do not use another open PR's head branch as the base for routine work. Do not create stacked PRs as a convenience or to split work that can be delivered as independent, cohesive changes.
- If a genuine technical dependency makes a stack unavoidable, document why it cannot be split or sequenced independently, identify the complete dependency graph, and obtain owner agreement before building the stack. Apply the stacked-PR protocol in section 9.1.
- Keep PR scope small enough to validate and merge independently. Separate unrelated features, refactors, and fixes.

### B. Assess readiness promptly, not after a backlog forms
- When a PR is opened, inspect its scope, base/head SHAs, ancestry, dependency status, changed files, and early CI feedback. Identify topology or scope problems immediately and correct the plan before more PRs build on it.
- As soon as implementation is complete, perform the full merge-readiness assessment in section 9.1.C. Do not wait for a batch of PRs to accumulate.
- Record one explicit result: `READY — OWNER APPROVAL REQUIRED`, `NOT READY — BLOCKERS LISTED`, or `BLOCKED — EXTERNAL EVIDENCE/ACTION REQUIRED`. A Draft PR cannot be marked ready.
- If not ready, state the exact blockers, evidence needed, owner/action required, and next reassessment trigger. Do not request merge approval while blockers remain.

### C. Ask for explicit approval immediately when ready
- For a PR that has passed every applicable merge gate, promptly notify the project owner with the PR link, concise scope, exact tested head SHA, base SHA, required-check results, review/conflict state, merge method, post-merge verification plan, and any residual risk.
- Ask for explicit permission to merge that specific PR. Approval for one PR is not approval for another PR, a stack, a retarget/rebase, or a later changed head.
- Never infer approval from silence, a general desire to keep work moving, a previous PR approval, or an earlier approval that predates a material diff/head change.
- Keep the PR open and unchanged while awaiting approval. Do not let unrelated work depend on it unless the owner explicitly approves a documented dependency.

### D. Merge promptly after approval, with a final freshness check
- After explicit approval, re-fetch `main`, the PR base/head, mergeability, reviews, and all required checks. Confirm the approved head SHA and diff have not changed and all readiness conditions still hold.
- If the head, base, diff, checks, reviews, or mergeability changed, invalidate the previous approval request, reassess readiness, and ask again when appropriate.
- If all conditions remain satisfied, merge that PR promptly using the repository's configured method. Do not wait to collect unrelated PRs or combine them for convenience.
- Never bypass protections, merge Draft PRs, or merge while a required check is pending/failed/stale. Do not convert a Draft to ready merely to clear a procedural obstacle; resolve the actual blockers first.

### E. Close the loop before starting/merging the next change
- After merge, verify the merge result, new `main` SHA/tree, post-merge required CI, and deployment outcome where applicable, as required by section 9.1.D.
- Only after the new `main` is verified should the next independent PR be assessed for merge. Rebase/update it only when required and then rerun the checks affected by that update.
- If post-merge verification fails, stop further merges and follow the incident/recovery process. Do not allow a broken or unverified `main` to become the base for more work.
- Maintain a short PR status ledger (PR, base/head SHA, independent/dependent, readiness result, blockers, approval requested/received, merge SHA, post-merge verification). This prevents repeated rescanning and circular work.

**Non-negotiable operating rule:** One independent PR at a time: assess immediately, request owner approval as soon as it is genuinely ready, merge promptly after that specific approval, and verify `main` before moving on. No approval, no merge. No dependency without a documented, justified exception.

## 10. Metrics and continuous improvement

Establish a baseline before setting hard targets. Review trends rather than optimizing a single run.

### Delivery metrics
Track where data is available:
- Change lead time.
- Deployment frequency.
- Change failure rate.
- Time to restore service.
- PR feedback time and CI duration by job.
- Flaky-test rate and repeated defect rate.

### Product quality metrics
Track where measurement is feasible:
- Core Web Vitals and mobile/desktop split.
- Navigation and interaction latency on representative devices.
- Critical journey pass rate.
- Accessibility findings.
- Offline startup and asset-load success.
- User-reported issues and recurrence.

When a metric worsens:
1. Confirm the measurement and compare like-for-like conditions.
2. Identify the slowest or riskiest stage using evidence.
3. Find the cause before changing architecture or adding tools.
4. Make a measurable improvement.
5. Preserve the baseline and document the result.

Do not use vanity metrics such as commit count, line count, or raw test count as proxies for quality.

## 11. Review and evolution of this standard

At least quarterly, and after significant incidents or platform changes:
- Revisit DORA research and delivery metrics.
- Check current GitHub Actions and package-manager security guidance.
- Check Playwright/browser testing recommendations and supported versions.
- Revisit web.dev Core Web Vitals and relevant browser standards.
- Revisit OWASP ASVS and applicable security advisories.
- Review ORBIT's CI history, defects, user feedback, performance measurements, and maintenance burden.
- Propose updates with rationale, source links, compatibility impact, and an adoption plan.
- Make changes through reviewable PRs; do not silently alter policy or adopt tools without evidence.

## 12. Related ORBIT standards

This document is the umbrella engineering standard. Apply it together with:
- [Evidence-First Engineering & Debugging Standard](ENGINEERING_DEBUGGING_STANDARD.md)
- [Security Policy](../SECURITY.md)
- [Responsive Accessibility Standard](RESPONSIVE_ACCESSIBILITY_STANDARD.md)
- [Founder’s Mission & Community Goal](PRODUCT_MISSION.md)
- [Whole-Product Philosophy & Mobile Preview Standard](PRODUCT_PHILOSOPHY_AND_MOBILE_PREVIEW_STANDARD.md)
- [Human-Centered UX, Visual Design & Accessibility Standard](UX_DESIGN_STANDARD.md)
- [Psychology-Informed Product & Experience Framework](PSYCHOLOGY_INFORMED_PRODUCT_FRAMEWORK.md)

## 13. Authoritative references

- DORA, [Continuous Delivery](https://dora.dev/capabilities/continuous-delivery/)
- DORA, [Test Automation](https://dora.dev/capabilities/test-automation/)
- DORA, [Continuous Integration](https://dora.dev/capabilities/continuous-integration/)
- DORA, [Research and delivery performance model](https://dora.dev/research/)
- GitHub, [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
- GitHub, [Workflow dependency lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles)
- Node.js, [Release schedule and supported versions](https://nodejs.org/en/about/previous-releases)
- GitHub, [Maintaining dependencies securely](https://docs.github.com/en/code-security/concepts/supply-chain-security/best-practices-for-maintaining-dependencies)

- GitHub, [Stacked pull requests: branch relationships, required checks, linear history, and stack requirements](https://docs.github.com/en/pull-requests/reference/stacked-pull-requests)
- GitHub, [Merging stacked pull requests: bottom-up and contiguous merge order](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-stacked-pull-requests)
- GitHub, [Merge methods: squash changes commit identity and may cause previously squashed work to reappear in later PRs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)
- Git, [git-rebase: commit replay and history rewriting](https://git-scm.com/docs/git-rebase)
- Git, [git-merge-base: finding the common ancestor used for three-way merges](https://git-scm.com/docs/git-merge-base)
- DORA, [Continuous integration: small batches, automated checks, and stopping to fix a broken build](https://dora.dev/capabilities/continuous-integration/)
- GitHub, [CodeQL code scanning](https://docs.github.com/en/code-security/concepts/code-scanning/codeql/codeql-code-scanning)
- GitHub, [Dependabot configuration options](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file)
- Playwright, [Continuous Integration](https://playwright.dev/docs/ci)
- Playwright, [Test sharding](https://playwright.dev/docs/test-sharding)
- Google SRE Workbook, [Canarying Releases](https://sre.google/workbook/canarying-releases/)
- web.dev, [Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds)
- OWASP, [Application Security Verification Standard](https://asvs.owasp.org/)

---

**Guiding rule:** Build it deliberately, verify it objectively, ship it safely, observe its real-world behavior, and improve the process from evidence.
