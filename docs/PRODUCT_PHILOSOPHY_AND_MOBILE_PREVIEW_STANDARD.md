# ORBIT — Whole-Product Philosophy & Mobile Preview Standard

**Status:** Founder-directed governing product and development standard  
**Applies to:** Product strategy, feature scope, UX, learning, brand, illustration and character system (historical scope; removed from the current app), architecture, code, data, tests, and release decisions  
**Related:** [Founder’s Mission](PRODUCT_MISSION.md) · [Psychology-Informed Framework](PSYCHOLOGY_INFORMED_PRODUCT_FRAMEWORK.md) · [UX Standard](UX_DESIGN_STANDARD.md) · [Feature Scope & Research Brief](PRODUCT_SCOPE_AND_UX_RESEARCH_BRIEF.md) · [Roadmap](PRODUCT_ROADMAP.md)

## 0. Foundational human-purpose authority

The founder-designated [verbatim conversation record](conversation-records/2026-12-30-formula-and-human-understanding.txt) is a foundational expression of ORBIT's human purpose, not an optional UX reference. The [Foundational Human Purpose & Engineering Guardrails](FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS.md) translate that source into mandatory requirements across product direction, architecture, code, logic, behavior, design, research, tests, CI, review, and release. Every change must preserve the source's emphasis on human dignity, subtlety, clarity, confidence, and independence. The source record is immutable; add context separately rather than rewriting it.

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
- Visual identity and illustration choices, while keeping task comprehension and user agency primary.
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


## 10. Fully psychology-informed design across every product dimension

“Psychology-informed” means the whole product—not UX alone, and not merely adding educational hints. Psychology, cognitive science, behavioral science, learning science, perception research, and human-computer interaction must inform every decision that can affect how people notice, interpret, understand, feel about, choose, and use something.

This explicitly includes:

- **UI and visual communication:** what a person recognizes at a glance; whether a screen, control, symbol, icon, label, number, or status communicates its purpose without explanation.
- **Color:** associations, learned conventions, contrast, salience, emotional tone, cultural interpretation, accessibility, and the risk of colors implying incorrect meanings (for example, success, danger, buy/sell, or positive/negative).
- **Visual design and composition:** hierarchy, grouping, spacing, typography, shape, iconography, imagery, consistency, visual weight, and the order in which information is noticed.
- **Layout and placement:** where a feature or action belongs, what people expect to find in that location, how proximity and grouping affect interpretation, and whether the most important task is discoverable without searching.
- **Navigation and interaction:** affordances, feedback, predictability, choice architecture, error prevention, recovery, attention, motor effort, and cognitive load.
- **Features and functions:** purpose, sequencing, defaults, availability, discoverability, timing, feedback, and whether a function supports or undermines user autonomy and learning.
- **Logic and behavior:** calculation models, state transitions, recommendations, automation, notifications, persistence, error handling, and the mental model users form about what the system is doing.
- **Architecture and code:** whether internal structures make behavior reliable, explainable, consistent, testable, reversible, and accessible. Psychology-informed implementation is not limited to visible screens.
- **Content and identity:** language, microcopy, learning materials, brand identity, visual identity, imagery, and interaction behavior.

For example, deciding where a currency conversion function belongs is not just a layout preference. Examine users' real tasks, expectations, visual scanning patterns, familiar conventions, cognitive demands, and the relationship between that function and related actions. Then propose and test the placement. Similarly, a UI element should communicate its purpose through a recognizable mental model and clear visual cues, rather than relying on users to guess or memorize instructions.

Do not assume that one color, position, symbol, or pattern has the same meaning for everyone. Cultural context, age, literacy, language, device familiarity, vision, and local community conventions matter. Treat design interpretations as hypotheses to research and validate.

## 11. Existing work is the starting point; do not delete by default

The current product, features, components, artwork, layouts, and code are not to be discarded simply because a new philosophy is being applied. Preserve existing work as the baseline while reviewing each part against the whole-product standard.

- Do not make a sweeping redesign or remove existing features/components as a first step.
- Audit what exists, understand its purpose and dependencies, and identify what already works.
- Refine, reposition, restyle, simplify, or restructure only where evidence and product goals justify it.
- Before deleting or replacing an existing feature or major component, document the reason, user impact, dependencies, migration/rollback path, and regression coverage.
- Preserve the current behavior unless a change is justified and tested; avoid regressions and unverified assumptions.
- The founder has explicitly delegated detailed design decisions. Do not make the founder specify every color, position, layout, interaction, or implementation detail.

## 12. Research-led design ownership and founder review

The product/engineering work should proactively research, synthesize, and apply relevant psychology and design evidence, then make coherent recommendations. The founder should not have to repeatedly request research or pre-design each component.

For every meaningful UI, visual, functional, or logic decision:
1. Understand the user task and context, including the intended local community and realistic phone use.
2. Research relevant psychological, cognitive, perceptual, behavioral, learning, HCI, accessibility, and cultural evidence.
3. Review established platform conventions and comparable patterns where relevant.
4. Translate the evidence into a clear design hypothesis and implementation rationale.
5. Build the best-supported coherent proposal into the mobile preview, preserving existing work unless change is justified.
6. Test technical behavior and inspect the actual mobile presentation.
7. Present the preview and explain the important rationale, trade-offs, uncertainties, and what should be observed.

The founder's primary role in this workflow is to inspect the preview and provide a real-world judgment informed by people in their neighborhood/community—for example, whether the placement, wording, appearance, or behavior would feel natural and convenient to them. Treat this feedback as important contextual evidence, not as a demand that the founder design the solution. Incorporate it alongside research and testing, resolve conflicts transparently, and iterate.

Do not shift the burden of detailed product design back to the founder by asking them to choose every small implementation detail. Ask for founder input when it concerns product direction, community realities, meaningful trade-offs, or a decision that genuinely requires their authority.

## 13. Full-psychology decision record and acceptance

For significant decisions, record:
- The product element and user task affected.
- The psychological/perceptual principle or research finding considered.
- Source links and evidence quality, including conflicting findings or limitations.
- The design hypothesis: what users may notice, infer, expect, or do.
- The chosen implementation and why alternatives were rejected.
- Accessibility, language, and local-cultural considerations.
- Technical tests, mobile preview evidence, and user/community validation still needed.

A design is not accepted merely because it is attractive, trendy, or described with psychological terminology. It must be understandable, usable, culturally appropriate, accessible, technically correct, and validated to the extent the claim requires.
