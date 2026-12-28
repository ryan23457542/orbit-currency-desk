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
- **Optional extras:** Notifications, motivational messages, and learning aids must never interrupt essential tasks or be enabled without clear user choice.
- **Honest output:** Explain assumptions, units, date conventions, and calculation methods. Never invent missing data.

## 3. Proposed feature roadmap

### Foundation — protect and improve the current core

Keep these tools reliable before broad expansion:

- Multi-currency conversion with clear manual-rate direction.
- Weight-based price calculation from one unit-price input.
- Buy/sell profit-and-loss estimates with clear units and limitations.
- Saved manual-rate history and transparent market-reference information.
- Language selection, offline behavior, and privacy explanations.

### Everyday time and date — next utility group

1. **Clock and time**
   - Display the device's local time clearly.
   - Optional 12-hour / 24-hour display preference.
   - Show the current date and weekday alongside the time.
   - Avoid adding alarm functionality until its reliability and permission behavior can be properly tested.

2. **Calendar and date tools**
   - Clear month calendar with a simple way to move between months.
   - Date difference: calculate the number of days between two dates.
   - Add/subtract days from a date.
   - Make date order and inclusive/exclusive counting explicit.
   - Use the device's local time zone and explain any calendar-system limitations.

3. **Age calculator**
   - Enter date of birth and calculate completed years, months, and days.
   - Show the next birthday and remaining days when meaningful.
   - Explain the date convention used; handle leap-day birthdays consistently.
   - Calculate locally without sending date of birth to a server.
   - Do not retain date of birth after the task unless the user explicitly asks for a saved reminder feature.

### Later everyday utilities — validate before building

- Common unit converter (weight, length, temperature, volume) based on demonstrated community needs.
- Simple elapsed-time / duration calculator.
- Optional reminders for user-chosen events, only after permission, reliability, privacy, and offline behavior are defined.
- Optional contextual glossary for terms used in the app.

### Deferred / not in the initial scope

- Motivational notifications and daily quotes.
- Alarm clock and complex scheduling.
- Broad productivity suites or feature-heavy dashboards.
- Any feature that needs intrusive permissions without a clear, demonstrated benefit.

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
