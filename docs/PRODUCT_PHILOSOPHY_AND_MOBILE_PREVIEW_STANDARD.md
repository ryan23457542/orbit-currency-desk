# ORBIT — Whole-Product Philosophy & Mobile Preview Standard

**Status:** Founder-directed governing product and development standard  
**Applies to:** Product strategy, feature scope, UX, learning, brand, mascot/character system, architecture, code, data, tests, and release decisions  
**Related:** [Founder’s Mission](PRODUCT_MISSION.md) · [Psychology-Informed Framework](PSYCHOLOGY_INFORMED_PRODUCT_FRAMEWORK.md) · [UX Standard](UX_DESIGN_STANDARD.md) · [Feature Scope & Research Brief](PRODUCT_SCOPE_AND_UX_RESEARCH_BRIEF.md) · [Roadmap](PRODUCT_ROADMAP.md)

## 1. The central philosophy

**We don't build dependency. We build understanding.**

ORBIT must not aim to make people rely on the app indefinitely. It should help people complete a real task, gradually understand the concepts and methods involved, and become more capable of doing similar tasks independently.

The intended progression is:

### Help → Teach → Empower

- **Help:** make the immediate task easier, accurate, clear, and accessible.
- **Teach:** let relevant knowledge emerge naturally through the feature's normal inputs, outputs, labels, feedback, examples, and explanations.
- **Empower:** strengthen the user's ability to reason, check, adapt, and perform the task without the app.

This is not a mandate to turn every interaction into a lesson. Do not slow down essential work, withhold results, force tutorials, or make the user prove knowledge before receiving a useful result. The learning experience should be proportionate, contextual, respectful, and easy to explore further or dismiss.

## 2. Learning belongs inside the product, not only in a learning section

Every feature must be reviewed for what a person can understand while using it normally.

For example, a currency calculator should not merely output a converted amount. It should make the entered rate direction, currency pair, operation, units, and calculation basis clear enough that a user can understand why multiplication or division was applied. A short worked relationship can reveal the method without requiring a separate course.

Apply the same principle to:
- Weight and price: unit price, quantity, conversion of units, and total.
- Buy/sell estimates: difference, profit/loss, percentage, and excluded costs.
- Age and date tools: date boundaries, calendar conventions, and how the result was derived.
- Future tools: the practical concepts, assumptions, and checking methods relevant to the task.

Use contextual micro-explanations, visible formulas, worked examples, editable examples, useful terminology, and optional practice when appropriate. Do not assume that exposure alone teaches; test whether users actually understand and can transfer the method.

## 3. Psychology and learning science are whole-product foundations

Psychology is not a decorative UX layer. It must inform the complete product lifecycle and implementation:

- Product goals, feature selection, and requirements.
- Information architecture, navigation, interaction patterns, and visual hierarchy.
- Language, localization, microcopy, learning content, and feedback.
- Character/mascot role, personality, timing, and behavior.
- Domain models, calculation logic, defaults, state transitions, error handling, and data persistence.
- Architecture, code structure, automated tests, accessibility, and release criteria.

Relevant disciplines include psychology, cognitive science, behavioral science, learning science, education, and human-computer interaction. Apply them to reduce unnecessary cognitive burden, support autonomy and competence, make errors recoverable, and help people build transferable understanding.

Use theories as evidence-informed design lenses and testable hypotheses, not universal laws. Search and critically synthesize relevant primary research, systematic reviews, reputable expert discussions, standards, and upstream technical documentation. Record sources, dates, limitations, disagreements, and the concrete decision they inform. Do not invent research support or present a hypothesis as proven.

## 4. Ethical boundaries

ORBIT must support autonomy and capability, not exploit attention or vulnerability.

Never:
- Optimize for time spent, compulsive return, or dependence.
- Use shame, guilt, fear, false urgency, artificial scarcity, or manipulative rewards.
- Use streaks or social comparison to pressure people.
- Withhold a result or introduce deliberate friction to make a person learn.
- Infer a user's intelligence, education, or competence from age, language, or mistakes.
- Collect personal data merely to measure learning or behavior.

Always:
- Respect the user's pace and choice.
- Explain relevant inputs, assumptions, and calculation methods.
- Make mistakes recoverable and feedback informative.
- Keep deeper lessons optional while embedding basic understanding in the normal task.
- Measure learning through voluntary, privacy-preserving task research—not engagement proxies.

## 5. Psychology-informed engineering requirements

Engineering decisions must express the product philosophy in observable behavior.

- Keep domain calculations deterministic, pure where practical, and independently testable.
- Represent rate direction, units, rounding, assumptions, and invalid states explicitly.
- Keep UI explanations derived from the same domain logic that produces the result; avoid duplicated formulas that can disagree.
- Separate calculation/domain rules, presentation, localization, storage, and network adapters.
- Avoid hidden automatic substitutions, unexplained defaults, and state changes users cannot inspect or reverse.
- Provide clear recovery paths and preserve valid input when possible.
- Test numeric correctness, explanation consistency, translation keys, accessibility semantics, and important state transitions.
- Prefer maintainable solutions that improve reliability, comprehension, accessibility, performance, offline behavior, or testability.

A code change is not psychology-informed merely because it adds a tooltip or lesson. Review whether its logic, state, defaults, feedback, and failure behavior support understanding and user control.

## 6. Current development target: mobile-app-first web preview

The current web application is a **web-hosted preview of a mobile app experience**. It is not a desktop website product.

The reason for using the web at this stage is practical: the founder wants to open a preview link on a phone and inspect changes quickly, without repeatedly waiting for a native build, installing it, and testing every iteration.

Requirements:
- Design the UI and interaction model for smartphones first.
- Treat phone viewport, portrait task flow, touch, safe areas, browser chrome, on-screen keyboard, text scaling, and mobile accessibility as primary constraints.
- Use web/PWA hosting as the fast preview and validation channel.
- Do not create desktop-specific navigation, wide-screen product layouts, or desktop-only workflows as product requirements.
- Desktop browser access may be useful for development and debugging, but desktop presentation is not a product acceptance target.
- Do not remove responsive safeguards that are necessary across different phone sizes, orientations, zoom settings, and mobile browsers.
- Test on actual phones; viewport emulation alone is not sufficient for final mobile verification.

## 7. Native app transition gate

Native app implementation is a later phase, not the current build priority.

Move to native implementation only after:
1. The mobile web preview's product direction and core experience are satisfactory.
2. Core calculations, state behavior, offline requirements, localization, accessibility, and mobile UX have been validated to the agreed level.
3. The founder explicitly approves the transition to native development.

Do not trigger native Android builds, install cycles, or releases before that approval. The web preview should remain a faithful reference for the approved mobile experience, while native implementation may need platform-specific adaptations that preserve the same product philosophy.

## 8. Decision and acceptance checklist

For each significant feature, design, or code change, ask:

1. What real user need does it address?
2. Does it help complete the immediate task accurately?
3. What can the user understand or learn through normal use?
4. Does it help the user check, adapt, or eventually perform the task independently?
5. Does it preserve autonomy and avoid pressure or unnecessary dependency?
6. Are the reasoning, assumptions, units, and data sources clear?
7. Have relevant psychological, learning, accessibility, and technical sources been researched critically?
8. Are the requirements reflected in code and regression tests?
9. Does it work well on real mobile devices and in supported languages?
10. Are unverified claims and remaining limitations stated honestly?

A feature is not accepted solely because it looks polished or its code compiles. Technical correctness, mobile usability, user understanding, and ethical behavior all matter.

## 9. Measuring success

Do not use app opens, session length, streaks, or frequency of use as evidence of learning.

Where feasible, use voluntary, consent-based task research to understand whether people can:
- Complete the task accurately.
- Explain the key inputs and method.
- Identify the assumptions and units used.
- Spot and correct common mistakes.
- Apply the method to a new example.
- Complete a familiar task independently when the app is unavailable.

Keep research proportionate, culturally and linguistically appropriate, privacy-preserving, and honest about sample size and limitations.

---

**Governing principle:** ORBIT should leave people more capable than before they used it—not more dependent on the app.
