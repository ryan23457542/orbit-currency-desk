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
