# ORBIT Psychology-Informed UX Implementation Standard

**Status:** Product design and implementation guardrails for the web/PWA.
**Scope:** Everyday utility tasks, calculator comprehension, language confidence, error recovery, mascot interactions, and accessibility.
**Evidence stance:** These are evidence-informed design hypotheses, not clinical interventions or guarantees of behavioral outcomes. Validate them with representative users and task observations.

## 1. Product outcome

ORBIT should help people complete everyday tasks accurately, understand what a result means, and feel able to repeat the task independently. The goal is not to maximize time in the app, mascot interaction, notifications, or return frequency.

Prioritize:
1. Task completion and correctness.
2. Understanding of inputs, units, rate direction, formulas, and limitations.
3. Independent repeat use without needing a tutorial.
4. Confidence that comes from comprehension and control.
5. A calm, welcoming experience that does not distract from the task.

## 2. Evidence-informed principles and UI decisions

| Principle | Design implication in ORBIT | How to validate |
|---|---|---|
| Cognitive load and working-memory limits | One primary instruction at a time; group related inputs; avoid competing mascot speech bubbles and repeated prompts. | Observe hesitation, missed fields, and task completion time without treating speed as the only success measure. |
| Progressive disclosure | Keep the calculator immediately usable; put “Why this result?” and deeper examples behind optional controls. | Check whether users can complete the task without opening explanations and can find them when needed. |
| Autonomy-supportive design | Make help dismissible and reopenable; do not force onboarding, practice, streaks, or notifications. | Ask whether users felt in control and could skip help without losing functionality. |
| Competence and informative feedback | Explain what the result is based on and what to correct, not generic praise or blame. | Ask users to explain the result and identify the next step after an error. |
| Recognition over recall | Keep selected unit, currency pair, and rate direction visible near the values they affect. | Check unit/rate-direction mistakes during realistic tasks. |
| Error prevention and recovery | Validate at meaningful moments; identify the specific missing or invalid value; preserve entered data when possible. | Record recoverable errors, repeated corrections, and whether users understand how to proceed. |
| Plain-language comprehension | Use familiar Burmese wording, consistent terms, short sentences, and examples tied to the current task. | Test comprehension with speakers of each supported language; do not infer comprehension from reading level alone. |
| Accessibility and inclusive interaction | Support text enlargement, keyboard and screen-reader use, adequate touch targets, reduced motion, and low-distraction presentation. | Test narrow viewports, 200% text enlargement, reduced-motion settings, and assistive technologies. |

## 3. Mascot interaction rules

- Keep the four original mascot designs unchanged.
- Keep the four static role cards separate from the contextual character dock and floating virtual companion.
- Select one speaker per message. A proxy must identify itself and must not impersonate the specialist.
- Keep dialogue short and task-relevant. The calculation remains available if all character UI is dismissed.
- Do not animate on every keystroke or repeatedly celebrate routine edits.
- Never use guilt, shame, false intimacy, urgency, or claims that a character monitors the user.
- Respect reduced-motion preferences. Provide a low-distraction path that preserves the actual help text.
- Never let a character cover an input, result, keyboard, navigation, or accessibility control.

## 4. “Why this result?” explanation contract

The explanation must be optional, concise, localized, and derived from the actual calculation state. It must not independently recalculate with different assumptions.

### Currency
Show the actual amount, direction, and entered rate used. State whether the result was calculated by multiplication or division. If the pair is reversed, explain the reversed direction clearly.

### Weight
Show the selected unit and the exact rule: price per selected unit × quantity. State clearly that ORBIT does not convert between units.

### Buy/Sell and Profit/Loss
Show the formula: (sell price − buy price) × quantity. State that the estimate excludes fees and taxes. Avoid presenting the estimate as a guaranteed return or recommendation.

### Safety and correctness
- Read values from the calculator's existing state; do not create a second source of truth.
- Do not transmit user-entered amounts, rates, or history to an external service.
- Do not show an explanation if required inputs are invalid or incomplete.
- Use localized labels and accessible text; do not put essential explanation only inside an image or animation.

## 5. Burmese-first language confidence

- Prefer natural, respectful Burmese rather than literal English word order.
- Keep key technical terms consistent across screens and explain unavoidable English terms at first use.
- Preserve familiar financial and weight vocabulary while making unit boundaries explicit.
- Introduce practical English only as an optional contextual aid, never as a prerequisite for completing a task.
- Review English, Myanmar, and Hindi independently; do not assume a translation that fits one language will fit another.

## 6. What not to optimize

Do not use session length, number of mascot taps, daily opens, streaks, notification response, or animation views as proxies for user benefit. Avoid manipulative scarcity, social comparison, guilt, variable rewards, or forced practice.

## 7. Validation protocol

Test with people who use English, Myanmar, and Hindi, including varied ages, literacy levels, and device familiarity.

For each core task, observe:
- Can the person finish without reading mascot dialogue?
- Can they identify the source and target currency and explain rate direction?
- Can they explain the selected weight unit and why both price and quantity use it?
- Can they explain what a P/L estimate includes and excludes?
- Can they recover from an invalid value without losing unrelated input?
- Can they dismiss and reopen help?
- Does the UI remain usable at 320 CSS pixels and 200% text enlargement?
- Does reduced motion remove nonessential movement without removing information?

Use task success, input errors, comprehension, and user-reported control as primary evidence. Treat small-sample findings as formative, not population-wide proof.

## 8. Implementation sequence

1. Keep current calculator logic as the single source of truth.
2. Resolve any outstanding CI/check annotations and maintain regression coverage.
3. Implement the optional “Why this result?” panel from live calculator state, beginning with currency, then weight, then P/L.
4. Add tests for formula direction, selected unit, fee/tax caveats, incomplete inputs, localization, dismissal, and accessibility.
5. Add the character gallery only after the calculation explanation is stable.
6. Validate all three languages and physical Android devices before release.

**Release gate:** No merge or production release without founder approval. No Android APK/native build until the web/PWA is satisfactory and explicitly approved.
