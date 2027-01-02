# Evidence-First Engineering & Debugging Standard

## Purpose

Reduce repeated fixes, regressions, and avoidable CI failures by identifying the actual cause before changing code. A symptom is not proof of a root cause.

## Required workflow for every defect

1. **Reproduce and define the failure**
   - Record the exact symptom, affected screen/device/browser, expected behavior, actual behavior, and reproduction steps.
   - Capture the relevant console output, stack trace, network response, CI log, DOM/layout measurements, or screenshot.
   - Identify the smallest reliable reproduction. Do not edit code merely because a plausible cause comes to mind.

2. **Search for the same or similar known problem before editing**
   - Search authoritative sources that fit the technology involved: official documentation, standards/specifications, upstream issue trackers, release notes, known bug reports, and maintained project discussions.
   - Search the repository history, existing tests, dependencies, and related implementation paths for similar failures.
   - Use specific error text, API names, browser behavior, and relevant version numbers as search terms.
   - Prefer primary sources and verified reproductions over unsourced forum guesses. Record useful links and note when no matching issue is found.

3. **Compare evidence with this project**
   - Check whether the reported issue actually matches ORBIT's runtime, dependency versions, browser/device conditions, and code path.
   - Trace the complete relevant flow, including initialization, hidden/visible layout states, asynchronous updates, caching, and responsive behavior where applicable.
   - Separate confirmed facts from hypotheses. If evidence is insufficient, gather more evidence instead of guessing.

4. **Identify and document the root cause**
   - State the causal chain: triggering condition → faulty assumption/state/operation → observed failure.
   - Explain why earlier behavior or fixes did not address the cause, when applicable.
   - Keep unrelated symptoms separate; do not bundle speculative cleanups into a defect fix.

5. **Make the smallest evidence-based correction**
   - Change the narrowest responsible code path.
   - Preserve existing behavior and project constraints.
   - Avoid arbitrary constants, timing delays, broad selectors, fallback behavior, or extra complexity unless evidence demonstrates they are necessary.
   - Do not hide a failure by weakening, skipping, or deleting a meaningful test.

6. **Add a regression test**
   - Reproduce the original failure in a test where practical.
   - Assert the underlying condition or invariant, not only a superficial symptom.
   - Include relevant viewport, language, layout, async, and device conditions when they contributed to the failure.
   - Ensure the test would fail against the defective implementation and pass against the corrected one.

7. **Validate in layers**
   - Run the narrow targeted test first, then the relevant full test suite and CI checks.
   - Inspect browser screenshots and runtime evidence for visual/UI changes; passing automated tests alone does not prove visual correctness.
   - Check neighboring flows for regressions and review the final diff.
   - Report exact test counts, CI run links, screenshots/artifacts, and any remaining limitations. Never claim an unrun check passed.

8. **Record the resolution**
   - In the PR or issue, include: symptom, reproduction, root cause, relevant external references, correction, regression coverage, validation evidence, and remaining risks.
   - If the same defect returns, compare the new evidence with the previous root-cause record before changing code again.

## Source-search checklist

Use the sources relevant to the failure; not every category applies to every defect:

- Official API, browser, framework, language, and platform documentation.
- Web standards and specifications (for example, W3C/WHATWG/MDN where applicable).
- Upstream repository issues, pull requests, changelogs, and release notes.
- Dependency and browser bug trackers, including version-specific known issues.
- ORBIT's source history, test suite, workflow definitions, and prior incident/PR notes.

Record the exact source URL, the relevant version or date when available, and how its evidence applies to ORBIT. Do not copy a workaround from another project without verifying that its conditions match.

## Review and merge gate

A fix is not ready merely because the code changed or one test passed. Before merge:

- Root cause is supported by reproducible evidence.
- The correction is minimal and directly addresses that cause.
- A meaningful regression test covers the failure.
- Required CI checks pass on the latest commit.
- Relevant screenshots/runtime checks have been reviewed for UI changes.
- No unresolved conflicts, blocking review requests, or material known risks remain.

Deployment, releases, and native Android builds remain separate actions and require the project's existing authorization rules.

## Expected defect/PR record

Use this compact structure in PR descriptions or issue notes:

- **Symptom / impact:**
- **Reproduction and evidence:**
- **Sources searched:** (links and findings)
- **Root cause:**
- **Correction:**
- **Regression test:**
- **Validation:** (commands, counts, CI/artifact links)
- **Remaining risks / limitations:**

## Guiding rule

**Investigate first. Search for known causes. Verify against ORBIT. Then fix and prove it.**

## CI efficiency and test-selection standard

### Goal

Keep feedback fast without reducing confidence, hiding failures, or making required checks unreliable. Optimize repeated work first; do not optimize by blindly deleting tests or weakening assertions.

### Required CI design principles

1. **Run the smallest sufficient test set for each change**
   - Keep fast, deterministic checks (format/static validation where configured, unit tests, core mission-integrity checks) as early feedback.
   - Select targeted tests from the changed files and their actual dependency/impact map. A UI, shared component, calculation, localization, build, workflow, dependency, or test-harness change must trigger the corresponding checks.
   - Do not rely on fragile filename-only guesses when a change can affect shared behavior. When impact cannot be determined confidently, run the broader relevant suite.
   - Keep a complete validation path for high-risk/shared infrastructure changes, release candidates, and the default branch (including scheduled or manually dispatched full-suite runs where appropriate).
   - Before merge, all checks required for the changed behavior must pass on the latest commit. A targeted PR run does not replace broader release/main-branch validation.

2. **Do not execute the same test twice**
   - Understand each test command's discovery rules before adding explicit test invocations.
   - If a broad command already discovers a test file, do not separately run that same file unless there is a documented reason (for example, a distinct environment or isolated diagnostic run).
   - Keep test ownership and command-to-test mapping clear. Report which tests ran, rather than counting duplicate invocations as extra coverage.

3. **Reuse downloads safely**
   - Cache package-manager download data using the supported setup action and a cache key derived from the lockfile, operating system, and relevant runtime/tool versions.
   - Continue using the lockfile-enforcing clean install (for npm, `npm ci`) so cache hits never substitute for dependency integrity or reproducibility. Do not treat a cached `node_modules` directory as the source of truth.
   - Reuse only immutable or safely reproducible downloads. Invalidate caches when lockfiles, Node versions, operating systems, or tool versions change.
   - Do not cache secrets, credentials, mutable build outputs, or unverified artifacts.
   - For browser automation, install only the browser actually used. Follow the browser framework's current guidance before caching browser binaries: browser caches can cost as much to restore as to download, and operating-system browser dependencies are not made reusable by caching browser files alone.
   - Avoid repeating expensive system package installation when a supported, version-compatible runner/container image or job design can provide the same environment more efficiently. Pin versions and verify compatibility before adopting it.

4. **Avoid unnecessary workflow work**
   - Use path/impact-based job conditions only when their coverage is explicit and tested. Changes to workflow definitions, package manifests/lockfiles, shared build scripts, global styles, common runtime code, or test infrastructure must not accidentally bypass relevant checks.
   - Prefer a lightweight no-op/summary job over skipping a workflow in a way that leaves required checks permanently pending.
   - Keep concurrency cancellation for superseded commits where safe; do not cancel deployment, release, or other non-interchangeable jobs.
   - Upload artifacts only when useful for review, debugging, or audit. Keep retention appropriate to their value and avoid uploading duplicate or empty output.
   - Run independent jobs in parallel only when this reduces total feedback time without causing resource contention, flaky tests, or duplicated setup cost. Measure before adding matrix jobs or sharding.

5. **Measure before and after optimization**
   - Record total workflow duration and the duration of expensive steps (dependency install, browser/system setup, test groups, build, audit, and artifact upload).
   - Use recent comparable runs and cache-hit/miss data to identify the actual bottleneck; do not assume downloads or tests are the slowest step.
   - Change one meaningful factor at a time where practical, then compare several comparable runs. Keep the change only if it improves elapsed time or resource use without reducing required coverage, reliability, or security.
   - Track test coverage by behavior/risk, not merely by the number of commands or total test count.

### Safe optimization order

1. Remove verified duplicate test execution.
2. Enable lockfile-keyed package download caching while retaining clean locked installs.
3. Install only required browsers and avoid redundant setup.
4. Split fast targeted checks from relevant browser/integration checks using an explicit impact map.
5. Reuse compatible runner/container environments or parallelize/shard only after measuring the trade-offs.
6. Review path filters, concurrency, artifact upload, and scheduled full-suite coverage to ensure no important validation is lost.

### CI optimization acceptance criteria

An optimization is acceptable only when:
- The exact work removed or reused is identified and proven redundant or safely cacheable.
- Required tests and security checks still run for every relevant change.
- Cache keys and invalidation prevent stale or incompatible dependencies/tools from being reused.
- Required checks remain visible and report a reliable pass/fail result.
- Before/after timing evidence is recorded across comparable runs.
- No failure is hidden by skipped jobs, softened assertions, stale artifacts, or reduced test scope without an explicit risk decision.

**Guiding rule: Reuse what is safely reusable. Run what the change actually requires. Measure the savings. Never trade away trustworthy validation for a faster green check.**

