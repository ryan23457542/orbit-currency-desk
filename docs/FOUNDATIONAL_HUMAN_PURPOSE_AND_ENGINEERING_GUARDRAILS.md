# ORBIT — Foundational Human Purpose & Engineering Guardrails

**Authority:** Founder-directed, product-wide governing requirement  
**Foundational source:** [Verbatim conversation record — 2026-12-30](conversation-records/2026-12-30-formula-and-human-understanding.txt)  
**Applies to:** Every product, design, research, code, architecture, data, test, documentation, workflow, review, merge, and release decision.

## 1. The source is the product's human purpose

The linked conversation record is not an inspirational note or optional UX reference. It is a foundational expression of why ORBIT exists and how it must treat people: with respect for the subtlety, tenderness, changing needs, dignity, and capability of human beings.

It is the living core of the product mission. Every part of ORBIT must preserve and advance that purpose. The original record is an immutable historical source: do not silently edit, summarize over, replace, or normalize it. Any proposed correction or addition must be a separate, dated record and must not erase the original wording.

The product-wide principle is:

> ရိုးရှင်းအောင်လုပ်ပါ။ ဒါပေမဲ့ အသုံးပြုသူကို ရိုးရှင်းတဲ့လူတစ်ယောက်လို မဆက်ဆံပါနဲ့။

Make things simple without treating people as simple-minded. Clarity must coexist with dignity.

## 2. Non-negotiable product outcomes

Every part of the product must contribute to these outcomes:

1. **Clarity:** people can recognize what something means and what it does without unnecessary decoding.
2. **Dignity:** simple language and accessible interactions never become childish, patronizing, shaming, or condescending.
3. **Confidence:** the product helps people understand what happened and feel able to act.
4. **Independence:** people gain transferable understanding and can perform familiar tasks without ORBIT.
5. **Human usefulness:** the immediate task is completed accurately, promptly, and respectfully.

The progression remains **Help → Teach → Empower**. Do not delay or withhold a useful result to force learning. Do not optimize for dependence, compulsive return, session length, or engagement proxies.

## 3. This governs implementation, not just the visible interface

The requirement applies across all layers:

- **Product direction:** mission, priorities, feature selection, scope, trade-offs, and what ORBIT deliberately does not build.
- **Architecture and code:** domain boundaries, data flow, naming, abstractions, error paths, defaults, persistence, privacy, and maintainability.
- **Logic and behavior:** calculations, assumptions, state transitions, automation, notifications, recovery, and consistency between results and explanations.
- **Experience:** navigation, interaction, visual hierarchy, color, typography, placement, accessibility, localization, and mobile behavior.
- **Identity and content:** brand voice, brand voice and visual identity, imagery, examples, learning content, and microcopy.
- **Quality and delivery:** research, tests, review, CI, previews, release gates, telemetry, and post-release evaluation.

A change is not mission-aligned merely because it adds a lesson, tooltip, friendly illustration, or mission statement. Its actual behavior and consequences must support the human purpose.

## 4. Required development workflow

Every pull request—whether it changes application code, tests, documentation, configuration, dependencies, or CI—must address the following before implementation and again during review.

### A. Establish the human need

- Name the real user task or maintenance need.
- Identify who may be affected, including people with limited time, English confidence, digital familiarity, eyesight, or reliable connectivity.
- Explain how the change relates to ORBIT's foundational human purpose.
- If there is no meaningful user or engineering need, do not add complexity merely to increase feature count.

### B. Research and form a testable hypothesis

- Inspect the existing implementation and preserve working behavior by default.
- Research relevant psychology, cognitive science, behavioral science, learning science, HCI, accessibility, cultural context, and authoritative technical documentation where relevant.
- Distinguish evidence from assumptions and product judgment. Record sources, limitations, and disagreements for significant decisions.
- State what users are expected to notice, understand, control, or do differently.
- Never use psychological terminology as decoration or claim universal results from a theory or a single study.

### C. Implement the whole behavior

- Keep essential tasks direct and results immediate.
- Make reasoning, units, assumptions, and state understandable where relevant.
- Derive explanations from the same domain logic as the result; avoid duplicated logic that can contradict it.
- Preserve user control, valid inputs, privacy, accessibility, and recoverability.
- Use simple, natural language without infantilizing the user.
- Avoid hidden substitutions, manipulative patterns, shame, artificial urgency, and dependency-building mechanics.
- Preserve existing features and architecture unless a documented, tested reason justifies change.

### D. Verify more than compilation

- Add regression tests for changed logic and important states.
- Test calculation correctness and explanation consistency.
- Test language, accessibility semantics, error recovery, offline behavior, and mobile layouts where affected.
- For learning claims, do not treat formula visibility or reading an explanation as proof of understanding.
- Plan voluntary, consent-based real-phone research when a claim depends on actual comprehension, transfer, error detection, or later independent recall.
- State what has and has not been validated. Automated tests cannot substitute for human comprehension research.

### E. Review, preview, and release

Review the PR against the questions in Section 5. Inspect the mobile preview for user-visible changes. Record material trade-offs and remaining risks. CI must run the foundational integrity test alongside the normal regression suite. A passing build is necessary but not sufficient: the change must also be consistent with this standard.

## 5. Mandatory mission review questions

Every PR author and reviewer must consider:

1. Does this preserve ORBIT's human purpose as expressed in the foundational conversation record?
2. Does it help people complete a real task accurately and without unnecessary friction?
3. Does it make the system easier to understand without treating the user as unintelligent?
4. Does it protect dignity, autonomy, privacy, and user control?
5. Does it help people gain transferable understanding rather than become dependent?
6. Are the implementation, logic, defaults, and failure states consistent with the same principles as the visible UI?
7. Have existing behavior and dependencies been inspected and protected against regressions?
8. Are evidence, assumptions, limitations, and validation needs stated honestly?
9. Are tests proportionate to the technical and human consequences of the change?
10. Would this still be the right change if it did not increase engagement, usage frequency, or feature count?

If any answer reveals a conflict, revise the proposal, document a necessary trade-off, or do not proceed.

## 6. Learning and independence: a strict evidence rule

ORBIT must not claim that users have learned simply because a formula is displayed, an explanation is readable, or a feature is used repeatedly.

Where the product makes a learning or independence claim, future user research should check whether people can, without relying on the displayed explanation:

- Complete a similar task independently.
- Transfer the method when the numbers or context change.
- Notice implausible results or identify an input/calculation error.
- Explain the relevant method in their own words.
- Recall and apply the method after a meaningful delay.

Use voluntary, culturally and linguistically appropriate, privacy-preserving studies. Report sample size and limitations. Never turn these checks into a gate that prevents someone from using the utility.

## 7. Source integrity and change control

The foundational conversation record must remain available at its canonical path and retain its original contents. The automated integrity test protects its Git blob identity. If the source needs additional context, add a separate dated companion document. Do not rewrite the record to make it sound more polished.

Changes to this governing standard must preserve the founder's intent and must not weaken the requirements silently. Any material change to the foundational source itself requires explicit founder approval.

## 8. Enforcement

- The pull request template makes mission review part of normal contribution work.
- The automated mission-integrity test verifies the canonical source record, its immutable content identity, the governing documentation links, the PR review requirements, and the CI integration.
- The quality workflow runs this test as an explicit required quality step in addition to the normal test suite.
- Reviewers must still evaluate actual product behavior; automated checks cannot judge dignity, comprehension, or community fit.

**Final rule:** technical convenience, speed, polish, feature growth, or metrics must never outrank ORBIT's human purpose.
