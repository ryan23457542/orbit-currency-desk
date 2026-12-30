# ORBIT — Everyday Utility Product Roadmap

**Status:** Product direction approved for planning; individual features require validation before implementation.  
**Parent document:** [Founder’s Mission & Community Goal](PRODUCT_MISSION.md)  
**Product principle:** Everyday tools for everyone — useful, understandable, dependable, and calm.

## 1. Product direction

ORBIT should grow from a focused currency and trade calculator into a small, dependable collection of everyday utilities. The goal is not to accumulate features. It is to help people complete common tasks with less confusion, less mental effort, and greater confidence.

The product serves people across ages, languages, literacy levels, occupations, and levels of digital confidence. Its initial community context includes vendors, daily earners, parents and caregivers, small traders, buyers, shopkeepers, older adults, and first-time smartphone users in communities connected to cross-border life around Moreh.

A feature belongs in ORBIT when it solves a real recurring task and can be made simple enough that a first-time user can understand it without training.

## 2. Feature principles

- **Useful before impressive:** Prioritize repeated everyday needs over novelty.
- **UX before feature count:** A small set of excellent tools is better than a crowded app.
- **One clear purpose per screen:** Avoid mixing unrelated tasks into one interface.
- **Language inclusion:** Myanmar, English, and Hindi remain supported; mother-tongue clarity comes first.
- **Offline-first:** Core utilities should work without a network wherever technically practical.
- **Privacy by default:** Do not request accounts, contacts, location, or personal details unless a feature genuinely needs them.
- **Learning by design:** Relevant understanding is embedded in normal task flows; deeper lessons and practice are optional and never gate the utility result.
- **No dependency:** Success means users become more capable and independent, not more reliant on the app.
- **Mobile preview first:** Current web/PWA work is a mobile-app-shaped preview; desktop-specific product UI is out of scope.
- **Honest output:** Explain assumptions, units, date conventions, and calculation methods. Never invent missing data.

## 3. Agreed initial feature scope

The founder-aligned initial scope contains six tools grouped into three simple areas. This grouping is intended to keep navigation understandable; it does not mean the app has only three individual tools.

### A. Money & Trade
- Currency calculator for user-entered/custom exchange rates, with explicit direction and clear distinction from external market references.
- Weight and price calculator with clear unit pricing and transparent totals.
- Buy/Sell profit-and-loss calculator with visible quantities, units, and exclusions such as fees or taxes.

### B. Personal & Dates
- Age calculator showing years, months, and days, with next-birthday information where useful; calculate locally and do not retain date of birth by default.
- Calendar and practical date tools, beginning with a readable month view and simple date calculations. Clearly state date format and calendar system.

### C. Time
- Clock showing local time and date, with an optional 12/24-hour preference.
- Alarm, timers, and notifications are not automatically included in the initial clock scope.

Existing language selection, settings, offline support, saved rate history, and market references are supporting app capabilities.

### Later or deferred
- Common unit conversion and elapsed-time tools may be considered after the initial scope is stable and community needs are validated.
- Motivational notifications, daily quotes, reminders, alarm functionality, and complex scheduling are deferred.
- Do not add new headline tools until the six agreed tools are coherent, accessible, translated, and regression-tested.

See [Defined Feature Scope & UX Research Brief](PRODUCT_SCOPE_AND_UX_RESEARCH_BRIEF.md) for the detailed behavior boundaries, psychological/UX principles, app-wide audit checklist, and validation requirements.

## 4. Feature prioritization gate

Before implementation, score each candidate against these questions:

1. Is this a real, recurring task for the people ORBIT serves?
2. Can a user understand its purpose immediately?
3. Can the main task be completed with few steps and little reading?
4. Can the result be checked and explained?
5. Does it work offline, or is the online dependency clearly justified?
6. Does it avoid unnecessary personal data and permissions?
7. Does it preserve the simplicity of existing high-priority tools?
8. Can it be translated and tested in Myanmar, English, and Hindi?
9. Can we test it with people across age and digital-confidence levels?

A feature should not be added merely because it is easy to code or common in other apps.

## 5. Navigation and information architecture direction

- Keep the primary navigation short and stable.
- Group related secondary utilities under a clear **Everyday Tools** area rather than placing every feature on the bottom bar.
- Keep the most-used actions visible; reveal less-used options only when needed.
- Home should prioritize a small number of likely tasks and avoid turning into a long feature catalogue.
- Do not introduce notification badges, streaks, urgency cues, or gamification to manufacture engagement.
- Every screen must have a clear title, a clear primary action, and an understandable empty/error state.

## 6. Success measures

Measure task success, not feature volume:

- Can a first-time user identify the correct tool?
- Can they complete the task without help?
- Do they understand the result and its units?
- Can they recover from an incorrect entry?
- Can older adults and users with limited digital confidence use it comfortably?
- Does the screen remain understandable in each supported language?
- Does the feature remain useful when offline?
- Does it avoid collecting information that is not needed?

Where possible, observe real task completion with consent and without collecting unnecessary personal data.


## 7. Current development mode: mobile-app-shaped web preview

The immediate development target is a smartphone-first experience delivered through the web/PWA so the founder can inspect changes quickly on a phone without repeatedly building and installing a native app. This is a development and validation strategy, not a decision to build a desktop website.

Desktop-specific navigation, layouts, and workflows are not product goals. Retain only the responsive and accessibility behavior needed to support different mobile devices and browsers. Native app implementation and builds remain deferred until the mobile preview is satisfactory and explicitly approved by the founder.

## 8. Product outcome: understanding and independence

ORBIT's purpose is not to make users dependent on the app. It should help them complete a task, understand how the task works, and become more able to do it independently.

Apply **Help → Teach → Empower** to every feature:
- Help the user complete the immediate task accurately.
- Teach relevant concepts through the task's normal inputs, outputs, explanations, and examples.
- Empower the user to check, adapt, and transfer the method without the app.

Do not turn every screen into a classroom. Keep essential flows fast; never withhold results or force tutorials. Deeper learning remains available by choice. Evaluate understanding and independence through voluntary research rather than engagement metrics.
