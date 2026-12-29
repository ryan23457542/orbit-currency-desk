# ORBIT — Product-wide Psychological & Functional Source Audit

**Status:** Founder-approved audit baseline; implementation must follow evidence, test results, and user validation.  
**Scope:** Every source file, feature, screen, interaction, language, visual state, data flow, and release workflow in ORBIT.  
**Principle:** ORBIT must be genuinely useful, understandable, reliable, and capability-building—not merely attractive or emotionally engaging.

## 1. Non-negotiable product principles

1. **Real utility first.** A feature must solve a real everyday task accurately and with understandable outputs.
2. **Feeling safe must correspond to actual safety.** Do not use reassuring language to conceal uncertainty, data loss, errors, or limitations.
3. **Understandability must be testable.** Users should be able to identify inputs, units, rate direction, result meaning, and next steps.
4. **Capability growth must be real.** Do not claim progress from animations, badges, time spent, or repeated visits. Measure task success, error reduction, independent completion, and transfer to a new but comparable task.
5. **Autonomy over engagement.** No guilt, shame, coercive reminders, streak loss, artificial urgency, or pressure to return.
6. **Digital companion boundary.** ORBIT is a tool, not a person. Warmth and mascot presence must not imply human love, loyalty, emotional reciprocity, or replacement of human relationships.
7. **Inclusive by evidence, not stereotype.** Validate with people across ages, languages, literacy, abilities, devices, and connectivity conditions; do not assume needs from group identity.
8. **Privacy and control.** Explain local storage and online dependencies; make reset, edit, and deletion behavior clear.
9. **Honest evidence.** Distinguish published research, expert consultation, community feedback, and internal hypotheses. Never claim psychologist review or clinical validation unless it occurred.

## 2. Audit coverage

| Layer | Files / areas | Audit questions |
|---|---|---|
| Product & scope | README, mission, roadmap, scope docs | Does each feature serve an agreed everyday need? Is anything redundant or misleading? |
| Interface & interaction | index.html | Are labels, defaults, states, validation, focus, navigation, errors, and feedback understandable? |
| Visual system | styles.css, icons/icon.svg | Do contrast, hierarchy, spacing, type, touch targets, motion, and visual signals support comprehension and accessibility? |
| Calculations | currency, weight, P/L, date and time logic as implemented | Are units, direction, rounding, edge cases, empty states, and outputs mathematically correct? |
| Language | English, Myanmar, Hindi dictionaries and dynamic text | Is meaning equivalent, natural, respectful, and readable? Are technical terms explained? |
| Persistence & privacy | localStorage, history, CSV export | Is data saved only when intended? Are failures safe and clearly communicated? |
| Offline & PWA | sw.js, manifest.webmanifest | Do core tools work offline? Are cache updates deterministic and recoverable? |
| Accessibility | semantic HTML, keyboard, screen readers, responsive layouts | Can users complete core tasks with keyboard, assistive technology, zoom, and small screens? |
| Quality & release | tests, package.json, GitHub Actions | Do tests verify behavior rather than fragile source patterns? Does deployment match the tested commit? |
| Companion behavior | welcome, guide, success, help roles | Is warmth supportive without anthropomorphism, dependency, manipulation, or false reassurance? |

## 3. Evidence framework

Use established research and standards as design inputs, not as universal guarantees:

- Self-Determination Theory: autonomy, competence, relatedness.
- Cognitive Load Theory and working-memory limits.
- Self-efficacy and mastery experiences.
- Human-centred and inclusive design.
- WCAG 2.2 accessibility requirements and W3C cognitive accessibility guidance.
- Usability heuristics, error prevention, feedback, consistency, and user control.

For every significant design decision, record:
- the user problem and affected task;
- the evidence source and its strength;
- the proposed change;
- the expected observable outcome;
- the risks and possible unintended effects;
- the test method and acceptance threshold.

Evidence labels:
- **Research-backed:** supported by relevant published research or standards.
- **Expert-reviewed:** directly reviewed by a qualified professional; name role and review date when permission allows.
- **Community-tested:** observed or reported in user testing; describe sample and limitations.
- **Product hypothesis:** plausible but not yet validated.

Do not describe ORBIT as psychologist-approved or clinically validated without appropriate direct review.

## 4. Measuring genuine user benefit

Establish baseline measurements before redesign and compare after each major change.

Core measures:
1. **Task completion:** proportion of participants who complete a defined task without intervention.
2. **Time to correct completion:** time to a correct result, not merely time spent.
3. **Error rate:** incorrect inputs, misunderstood units, wrong rate direction, navigation mistakes, and recovery failures.
4. **Independent completion:** proportion who can repeat the task without a guide after an initial explanation.
5. **Transfer:** ability to apply the concept to a different but comparable example.
6. **Comprehension:** users can explain what a result means and what assumptions it depends on.
7. **Confidence calibration:** confidence aligns with actual correctness; false confidence is a failure.
8. **Accessibility and inclusion:** completion and error differences across tested devices, language modes, zoom levels, and access needs.
9. **Reliability:** offline availability, data persistence behavior, update correctness, and regression rate.

Do not infer learning from retention, daily visits, session length, mascot interaction, or self-reported confidence alone.

For each test, define the task, participant context, sample size, success criteria, observed errors, and limitations. Small friend-group testing is useful formative feedback, not representative population proof.

## 5. Safe and ethical companion design

- Characters may welcome, explain, celebrate verified task completion, and offer help.
- Characters must not claim to miss, love, need, wait for, or feel abandoned by the user.
- No messages implying that ORBIT is the user's only support or a substitute for people.
- No guilt for absence, streaks, social comparison, artificial scarcity, or pressure to keep using the app.
- Keep help dismissible and optional; preserve user choice and control.
- Praise specific actions or demonstrated understanding, not unsupported traits or outcomes.
- When uncertain, state uncertainty plainly and avoid overconfident reassurance.

## 6. Implementation sequence

### Phase 0 — Stabilize the current baseline
- Resolve the open calculator auto-recalculation / blank-defaults PR only after behavioral tests pass.
- Record the current main commit and deployed Pages commit.
- Verify CI, Pages deployment, service-worker update, and a real browser refresh separately.

### Phase 1 — Inventory and baseline
- Map every screen, input, output, event handler, persistent key, translation key, and offline dependency.
- Capture existing behavior and known defects.
- Define critical user tasks and baseline test scripts.

### Phase 2 — Domain and correctness audit
- Verify calculation formulas, units, rounding, missing/invalid values, and state transitions.
- Separate calculation rules from UI where doing so improves testability and maintainability.
- Add behavioral unit and integration tests before changing user-facing behavior.

### Phase 3 — Experience redesign
- Redesign navigation, information hierarchy, labels, feedback, empty/error states, help, and character behavior.
- Validate language parity in English, Myanmar, and Hindi.
- Test small screens, low-end devices, keyboard, screen readers, zoom, and reduced motion.

### Phase 4 — Incremental implementation
- Make small, reviewable PRs grouped by user outcome.
- Each PR must include rationale, evidence label, acceptance criteria, regression tests, and explicit non-goals.
- Avoid broad rewrites that make regressions difficult to isolate.

### Phase 5 — Community validation and release
- Deploy the tested main commit to GitHub Pages.
- Verify the deployed commit/build identifier and service-worker update behavior.
- Invite founder and volunteer testers on different phones to run the same task scripts.
- Record findings, fix issues, and repeat before declaring success.

## 7. Release and web-testing contract

The web/PWA is the primary development and multi-device testing platform. Do not build Android APKs unless the founder explicitly approves.

A change is **not live** merely because CI passed. Release status must separately report:
1. PR checks;
2. merge commit on main;
3. Pages build and deployment result;
4. deployed build identifier matching the intended commit;
5. browser update/refresh verification;
6. device testing status and exactly which devices were tested.

Do not claim device validation based on CI or desktop inspection. If browser caching or a service worker prevents a fresh version, diagnose and fix the update path rather than asking testers to repeatedly reinstall or rebuild an APK.

## 8. Completion rule

A screen or feature is not considered redesigned merely because its code or appearance changed. It is complete only when:
- the intended user task is clearer and remains correct;
- acceptance tests pass;
- accessibility and language checks pass;
- no important regression is introduced;
- real users can complete the task in the tested conditions;
- any claimed capability improvement has observable supporting evidence.

This audit is a living engineering and research document. The source code is not fixed by convention: it may be restructured or replaced where evidence and user benefit justify it, while preserving correctness, privacy, accessibility, offline reliability, and maintainability.
