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

## 3. Interface structure, layout, and visual hierarchy

Psychology-informed design applies to the spatial interface, not only copy and interaction behavior.

| UI decision | User-centered rationale | ORBIT implementation and review |
|---|---|---|
| Screen hierarchy | A clear first focal point reduces search effort and competing attention. | Each screen should have one clear task heading, a short context line when needed, the task inputs, then the result. Avoid multiple equally prominent panels. |
| Proximity and grouping | Related controls are easier to understand when their relationship is visible. | Keep currency pair and rate direction together; group weight unit, price basis, and quantity; keep buy, sell, and quantity together. |
| Reading and action order | Predictable top-to-bottom flow supports scanning and reduces missed steps. | Place context before inputs and the result immediately after the inputs that produce it. Keep secondary actions below the primary task. |
| Spatial consistency | Stable placement helps users recognize patterns instead of relearning each screen. | Reuse card edges, heading spacing, field rhythm, result styling, and navigation placement across calculators. |
| Responsive density | Excessive compression can make labels and controls hard to distinguish; excessive stacking creates unnecessary scrolling. | Use compact multi-column home tool cards when there is room, but let calculator fields reflow when a narrow card cannot support side-by-side controls. Never shrink text to force a layout. |
| Visual emphasis | Emphasis should communicate importance, not manufacture urgency. | Give entered values and calculated results clear contrast; keep helper copy and secondary metadata quieter. Do not use alarm-like color for ordinary states. |
| Spatial memory | People benefit when a label remains close to the value it qualifies. | Keep selected unit beside or immediately above unit-dependent values; keep currency codes and rate direction near the amount and result. |
| Companion placement | A helper that covers the task creates divided attention and blocks agency. | Keep the floating companion away from inputs, result values, keyboard, bottom navigation, and screen-reader focus. Dismissal must not change calculator layout or function. |
| Touch and reach | Controls need enough room to be targeted reliably, especially on small phones. | Preserve comfortable touch targets and safe-area spacing; test one-handed reach and keyboard-visible states on physical devices. |

### Layout audit order

Review each screen in this order: (1) task purpose and primary action, (2) information grouping and reading order, (3) responsive layout and text reflow, (4) visual hierarchy and color meaning, (5) companion/navigation collision, and (6) keyboard, screen-reader, and reduced-motion behavior.

A layout change is not successful merely because it looks cleaner. It must also preserve calculation correctness, make relationships easier to understand, avoid hiding information, and remain usable in English, Myanmar, and Hindi.

## 4. Mascot interaction rules

- Keep the four original mascot designs unchanged.
- Keep the four static role cards separate from the contextual character dock and floating virtual companion.
- Select one speaker per message. A proxy must identify itself and must not impersonate the specialist.
- Keep dialogue short and task-relevant. The calculation remains available if all character UI is dismissed.
- Do not animate on every keystroke or repeatedly celebrate routine edits.
- Never use guilt, shame, false intimacy, urgency, or claims that a character monitors the user.
- Respect reduced-motion preferences. Provide a low-distraction path that preserves the actual help text.
- Never let a character cover an input, result, keyboard, navigation, or accessibility control.

## 5. “Why this result?” explanation contract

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

## 6. Burmese-first language confidence

- Prefer natural, respectful Burmese rather than literal English word order.
- Keep key technical terms consistent across screens and explain unavoidable English terms at first use.
- Preserve familiar financial and weight vocabulary while making unit boundaries explicit.
- Introduce practical English only as an optional contextual aid, never as a prerequisite for completing a task.
- Review English, Myanmar, and Hindi independently; do not assume a translation that fits one language will fit another.

## 7. What not to optimize

Do not use session length, number of mascot taps, daily opens, streaks, notification response, or animation views as proxies for user benefit. Avoid manipulative scarcity, social comparison, guilt, variable rewards, or forced practice.

## 8. Validation protocol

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

## 9. Implementation sequence

1. Keep current calculator logic as the single source of truth.
2. Resolve any outstanding CI/check annotations and maintain regression coverage.
3. Implement the optional “Why this result?” panel from live calculator state, beginning with currency, then weight, then P/L.
4. Add tests for formula direction, selected unit, fee/tax caveats, incomplete inputs, localization, dismissal, and accessibility.
5. Add the character gallery only after the calculation explanation is stable.
6. Validate all three languages and physical Android devices before release.

**Release gate:** No merge or production release without founder approval. No Android APK/native build until the web/PWA is satisfactory and explicitly approved.
