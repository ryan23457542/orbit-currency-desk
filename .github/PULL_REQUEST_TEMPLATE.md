## Summary
<!-- What changed and why? -->

## Foundational human purpose
- [ ] I checked this change against ORBIT's foundational human-purpose record and governing standard.
- [ ] This supports a real user need and preserves dignity, clarity, autonomy, and independence.
- [ ] Simplicity does not become childish, patronizing, or condescending.
- [ ] The architecture, code, logic, defaults, data behavior, and failure paths are consistent with the mission—not only the visible UI.
- [ ] Existing behavior and dependencies were inspected; regressions and removals are justified and covered.
- [ ] Relevant evidence, assumptions, limitations, and trade-offs are recorded.
- [ ] Tests cover technical correctness and relevant user-facing behavior.
- [ ] Any claim about learning or independence has a plan for real-phone or community validation; formula visibility alone is not treated as proof.

## Verification
- [ ] Automated tests pass.
- [ ] Mobile preview checked when user-visible behavior changes.
- [ ] Remaining risks and unverified areas are stated below.

## Evidence, assumptions, and limitations
<!-- Link research or technical references where relevant. State what remains unverified. -->

## Test results and preview
<!-- List commands, results, screenshots, preview links, and device/browser details. -->


## PR topology and merge safety (complete before merge; mark N/A only when genuinely independent)
- [ ] Current `main`, PR base, and PR head SHAs were fetched and recorded.
- [ ] This PR is classified as independent or dependent/stacked; the complete dependency order is recorded where applicable.
- [ ] Commit ancestry/merge-base and the complete base...head diff were inspected; overlapping and already-merged changes were checked.
- [ ] The selected merge method is enabled by the active repository ruleset; squash/rebase history effects were considered.
- [ ] For a stack, all lower dependencies are ready and the merge follows supported bottom-up/contiguous-stack semantics.
- [ ] Latest required checks passed on the exact current head SHA; no pending, stale, skipped-required, cancelled, or unexplained failing checks remain.
- [ ] No Draft state, merge conflict, unresolved required review thread, or unmet repository rule remains.
- [ ] A post-merge verification and recovery plan is defined; high-impact changes record the pre-merge `main` SHA.
- [ ] After merge, the new `main` tree and dependent PR diffs will be checked before any further merge.

## Merge evidence record
- PR classification / dependency graph:
- Base SHA and head SHA inspected:
- Merge base / ancestry findings:
- Changed-file overlap / duplicate-change findings:
- Allowed merge method and rationale:
- Required CI/security checks:
- Post-merge main SHA and verification:
- Remaining risks / recovery plan:


## Independent PR lifecycle and merge authorization (required)
- [ ] This PR was created from the latest verified `main` and targets `main` directly; any dependency/stack is exceptional, justified, documented, and owner-approved.
- [ ] Readiness was assessed promptly after implementation; blockers and the next reassessment trigger are explicit if not ready.
- [ ] If ready, the owner was given the exact PR link, base/head SHAs, CI/review/conflict results, merge method, residual risks, and post-merge plan.
- [ ] Explicit owner approval for this exact PR and current diff/head SHA was received before merge; approval was not inferred or reused.
- [ ] Immediately before merge, `main`, PR base/head, diff, mergeability, reviews, and required checks were re-fetched and remain valid.
- [ ] After merge, the new `main` tree, required CI, and deployment were verified before proceeding to another merge.

**Readiness outcome:** READY — OWNER APPROVAL REQUIRED / NOT READY — BLOCKERS LISTED / BLOCKED — EXTERNAL EVIDENCE/ACTION REQUIRED
**Approval record (PR-specific):**
**Post-merge verification:**
