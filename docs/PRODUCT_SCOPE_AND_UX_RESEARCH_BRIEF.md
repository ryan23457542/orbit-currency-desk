# ORBIT — Defined Feature Scope & UX Research Brief

**Status:** Founder-aligned product scope and standing design brief  
**Purpose:** Preserve the current product decisions so future contributors can make consistent product, UX, visual, and engineering decisions without asking the founder to repeat the context.  
**Related:** [Product Mission](PRODUCT_MISSION.md) · [Product Roadmap](PRODUCT_ROADMAP.md) · [Human-Centered UX Standard](UX_DESIGN_STANDARD.md)

## 1. Agreed product shape

ORBIT is intended to be a small, dependable everyday utility app, not a large collection of unrelated features. Its current planned scope is organized into **three understandable areas**. These are groups, not a commitment to show only three individual tools.

### A. Money & Trade

1. **Currency / custom exchange-rate calculator**
   - Let users enter the rate they personally use for the currency pair.
   - Make the rate direction explicit and keep the entered rate understandable when the pair is swapped.
   - Distinguish user-entered manual rates from external reference/market information.
   - Never imply that a manually entered or external reference rate is an official or guaranteed transaction rate.

2. **Weight and price calculator**
   - Support practical weight-based pricing, including the gram-based workflow.
   - Keep the unit price and its currency clear.
   - Calculate totals transparently and avoid requiring users to enter the same price in two currencies.
   - Show units beside every important number.

3. **Buy / Sell profit-and-loss calculator**
   - Help users estimate the difference between buying and selling.
   - Clearly label buy price, sell price, quantity, total profit/loss, and percentage.
   - State that fees, taxes, transport, and other costs are excluded unless explicitly entered.
   - Do not imply guaranteed earnings.

### B. Personal & Dates

4. **Age calculator**
   - Calculate age from a date of birth using a clear years/months/days explanation.
   - Show the next birthday and remaining days where useful.
   - Handle leap-day birthdays and date boundaries consistently.
   - Process the date locally; do not send or retain date of birth by default.

5. **Calendar and date tools**
   - Provide a readable month view and simple month navigation.
   - Support practical date tasks such as date difference and adding/subtracting days when they can be presented clearly.
   - State the calendar system and date format. Do not silently mix calendar systems.
   - Keep the initial calendar focused; event management and complex scheduling are not part of the first scope.

### C. Time

6. **Clock**
   - Show the device's current local time and date clearly.
   - Consider an optional 12/24-hour preference.
   - Keep the clock reliable and legible on small screens.
   - Alarm, timers, and notifications are separate future decisions, not assumed parts of the initial clock.

## 2. Scope boundaries

The initial product should focus on the six tools above, organized under three areas. Existing language selection, settings, offline support, saved rate history, and market references are supporting app capabilities, not additional headline tool categories.

Do not add more headline features until the current scope is coherent, usable, translated, and regression-tested.

Explicitly deferred:
- Motivational notifications and daily quotes.
- Push notifications and recurring reminders.
- Alarm clock and complex scheduling.
- Social, community-feed, or account-based features.
- Any feature that requires unnecessary personal data or permissions.

These may be reconsidered only when a clear community need, safe behavior, and a low-friction UX are demonstrated.

## 3. Product-wide UX research approach

The goal is not to decorate the app with psychological terminology. Apply evidence-informed human factors to reduce the effort required to understand and complete a task.

Use these principles as design hypotheses and verify them through testing:

- **Cognitive load:** Show only the information needed for the current task; group related controls; avoid asking users to remember values from another screen.
- **Recognition over recall:** Keep selected currencies, rate direction, units, date format, and calculation basis visible.
- **Progressive disclosure:** Show essential controls first; keep infrequent or advanced options secondary but discoverable.
- **Hick-Hyman law as a caution:** Too many equally prominent choices can slow selection. Keep the first decision simple and group related tools. Do not apply a formula mechanically.
- **Fitts's law as a touch-design guide:** Make frequent controls large and easy to reach, with adequate spacing; avoid tiny adjacent targets.
- **Gestalt grouping:** Use proximity, alignment, and consistent visual grouping to show which labels, fields, and results belong together.
- **Signal detection and visual hierarchy:** Make the primary action and important result easy to distinguish without making every card or label visually loud.
- **Error prevention and recovery:** Use sensible input types, clear units, forgiving editing, and actionable error messages.
- **Trust and psychological safety:** Do not shame users, manufacture urgency, or make uncertain values look authoritative.
- **Inclusive design:** Validate with people of different ages, languages, literacy levels, abilities, occupations, and digital confidence.

These concepts are not universal guarantees about human behavior. Cultural expectations, task familiarity, device quality, language, and context matter. Use them to form testable design decisions, not to justify arbitrary choices.

## 4. Visual design decisions must be task-led

For every screen, document and test:

### Color
- Define a restrained base palette and a small number of semantic colors.
- Maintain readable contrast in all supported languages and states.
- Never use color alone to communicate status, profit/loss, or errors.
- Avoid assuming that a color has a universal emotional meaning across cultures.
- Test the palette on real phones in different lighting conditions.

### Typography
- Choose readable system-compatible type with correct Myanmar, Devanagari, and Latin rendering.
- Keep body text and field labels comfortably readable.
- Allow translated copy to wrap naturally; never truncate important instructions or results.
- Use consistent numeric alignment for currency and calculation outputs.

### Layout and navigation
- Give each screen one clear primary task and action.
- Keep result, unit, and calculation basis close together.
- Group the six tools into the three areas defined above.
- Avoid placing every tool in the bottom navigation.
- Keep secondary options discoverable without competing with the main task.
- Design for small screens, short viewports, safe areas, and the on-screen keyboard.

### Motion
- Use motion only to clarify navigation, selection, or state change.
- Keep transitions short and subtle; never delay a result for animation.
- Respect the operating system's reduced-motion preference.
- Avoid flashing, bouncing, continuous movement, and decorative animation.

## 5. App-wide audit plan

Before adding new utilities, audit the existing app from onboarding to every screen:

1. Onboarding and language selection.
2. Home and tool discovery.
3. Currency converter and pair selection.
4. Weight calculator.
5. Buy/Sell profit-and-loss.
6. Market reference screen.
7. Saved history and export.
8. Settings and language switching.
9. Bottom navigation, dialogs, pickers, inputs, status messages, and footer.
10. Offline, empty, invalid-input, success, and error states.

For each screen, record:
- User task and intended audience.
- What the user must notice first.
- Whether the next action is obvious.
- Unnecessary choices, text, repetition, and decoration.
- Readability, contrast, touch size, keyboard behavior, and assistive semantics.
- Translation overflow and terminology consistency.
- Privacy and network dependencies.
- Animation behavior and reduced-motion support.
- Automated regression coverage and manual verification status.

Fix issues in small batches. Do not replace the whole UI at once or change working calculations while making unrelated visual changes.

## 6. Required validation

Automated tests are necessary but are not proof of good UX.

- Run existing quality and calculation tests after each change.
- Add tests for new date and age calculations, including leap years, month boundaries, timezone boundaries, and invalid dates.
- Test all supported languages for layout overflow and understandable wording.
- Inspect responsive layouts at narrow and short viewport sizes.
- Test keyboard navigation, visible focus, screen-reader labels, and reduced motion.
- Inspect on real Android phones and, where possible, other device/browser combinations.
- Conduct consent-based task tests with a diverse group, including older adults and first-time smartphone users.
- Record observed issues and fixes without collecting unnecessary personal data.
- Report separately what automated tests passed, what was visually inspected, and what was tested with people.

Never claim the app is user-validated based only on code review or automated tests.

## 7. Release rule

A release should improve clarity and reliability without making the app feel larger or harder to use. When feature richness conflicts with task simplicity, choose task simplicity. When a design assumption is uncertain, test it with intended users.


## 8. Product philosophy: Help, Teach, Empower

ORBIT must help people complete the task they came to do, use that same task to build understanding, and gradually strengthen their ability to perform similar tasks independently.

- **Help:** deliver the accurate, useful result with low friction.
- **Teach:** make the relevant method, terms, units, and assumptions understandable within the normal feature flow.
- **Empower:** support transfer, checking, and independent performance without the app.

This is a product-wide requirement, not a request to add a separate lesson to every tool. Essential results must never be withheld or delayed for teaching. Core reasoning should be understandable in context; deeper explanations and practice may be optional. Avoid engagement optimization and dependency-building patterns.

For each feature, define:
- The concept or skill a user may naturally learn during ordinary use.
- The specific UI/logic element that makes the method understandable.
- How a user can inspect assumptions and correct inputs.
- What independent transfer would look like.
- How comprehension can be evaluated ethically through voluntary task research.

## 9. Mobile-first web preview is the current product-development target

The current web implementation is a preview and iteration surface for the future mobile app experience. It is not a desktop website product.

- Treat smartphone UI and interaction as the product target.
- Use web hosting/PWA preview to make changes quickly inspectable without a native build/install cycle.
- Do not add desktop-specific product layouts, navigation, or workflows.
- Preserve responsive behavior needed across phone sizes, browser chrome, orientation, safe areas, text scaling, and mobile accessibility.
- Desktop browsers can support development and debugging, but desktop UI is not an acceptance target.
- Defer native implementation/build/release until the mobile preview is satisfactory and the founder explicitly authorizes that phase.

## 10. Psychology and evidence are engineering inputs

Psychology, cognitive science, behavioral science, learning science, and human-computer interaction must inform the full product lifecycle: requirements, architecture, code, calculation logic, state management, error handling, defaults, feedback, localization, visual design, tests, and release decisions.

For each significant change:
1. Identify the user behavior, cognitive demand, learning opportunity, and possible unintended harm.
2. Search relevant research, systematic reviews, expert discussion, official standards, and upstream technical documentation as appropriate.
3. Separate evidence-backed findings from hypotheses and product decisions.
4. Translate the finding into an explicit requirement and acceptance test.
5. Validate technical correctness, mobile usability, and—where the claim concerns learning—actual comprehension through suitable voluntary research.

Do not use psychological language to justify manipulation. The target is user autonomy, competence, understanding, and independence—not time-in-app, compulsive return, or dependence.


## 11. Full-spectrum psychology and visual/functional decision-making

Apply psychology across the complete product—not UX alone. Every relevant decision about UI, color, design composition, feature/function placement, layout, navigation, icons, typography, visual hierarchy, interaction, logic, defaults, feedback, automation, architecture, and code should be informed by relevant evidence and user context.

For each component, ask what people are likely to notice first, what they may infer it means, what familiar mental model it connects to, what they expect to happen, and whether its placement and behavior reduce or increase cognitive effort. Consider local cultural associations, language, literacy, age, device familiarity, and accessibility. Do not treat any psychological theory or visual convention as universally applicable.

## 12. Founder review and community-grounded feedback

The founder does not want to design every component or choose every small detail. The product development process is responsible for research, synthesis, rationale, implementation, and validation. The founder's primary role is to inspect the mobile preview and provide high-level feedback grounded in observing people in their neighborhood/community and understanding their practical preferences.

Present coherent proposals with concise explanations of the reasoning, trade-offs, and uncertainties. Use founder feedback as valuable local-context evidence, then combine it with research and testing. Ask for decisions only when founder authority or local knowledge is genuinely needed.

## 13. Preserve and improve existing work

Existing features, UI, artwork, and code are the baseline and must not be removed wholesale as a shortcut to applying the philosophy. Audit first. Preserve what works. Refine or restructure components where justified by evidence, user outcomes, and regression-safe implementation. Any significant removal or replacement must have a documented reason, dependency and user-impact assessment, and appropriate tests/rollback plan.
