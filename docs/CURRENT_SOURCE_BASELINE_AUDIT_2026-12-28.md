# ORBIT — Current Source Baseline Audit

**Audit date:** 2026-12-28  
**Audited main commit:** `8a0702781996864d0650500d5466432a0ba1f938`  
**Evidence class:** Static source inspection plus repository CI results. This is not a live-device usability study or a professional accessibility audit.

## 1. Purpose and limits

This document records what the current repository actually contains before broad redesign work. It separates observed implementation facts from risks and proposed follow-up work. It does not claim that users have validated these findings.

The audit covers the current app shell, screens, inputs, calculation functions, persistence, translations, service worker, CSS responsive rules, and automated tests.

## 2. Current implementation inventory

### Screens and navigation

The current HTML contains these top-level app screens:

- Home
- Currency converter
- Weight calculator
- Buy / sell profit-and-loss calculator
- Market references
- Saved rate history
- Settings

The market comparison element is nested within the Market screen, not a separate navigation screen.

Current bottom navigation exposes Home, Convert, Weight, History, and Settings. Trade and Market are reachable through Home cards and their own screen links.

### Numeric inputs

Seven numeric inputs are present:

- Currency amount
- Manual exchange rate
- Weight unit price
- Weight in grams
- Buy rate
- Sell rate
- Trade quantity

The numeric inputs have no hard-coded initial `value` attributes in the audited commit. Two additional search inputs serve history and currency selection.

### Current calculator logic

- Currency conversion uses a manually entered rate and supports reverse-direction calculation when the pair is swapped.
- Weight calculation takes one 1g price in INR or MMK and derives both INR and MMK totals using the manual INR/MMK rate.
- Profit/loss calculates the quote-currency spread multiplied by quantity and labels the result as before fees and taxes.
- The three calculators have explicit input listeners intended to recalculate immediately.

The calculations remain embedded in the page's inline JavaScript rather than being organized as separately imported domain modules.

## 3. Findings and follow-up priorities

### F-01 — Product scope is ahead of implementation

**Observed:** The agreed six-tool product scope includes currency, weight/price, buy/sell P&L, age, calendar/date tools, and local clock. The current source implements the three Money & Trade calculators, plus supporting market, history, and settings screens. No age calculator, calendar/date tool, or local clock screen or calculation module was found in the current source inventory.

**Impact:** The product roadmap and current app capability are not yet aligned. This is a known scope gap, not a reason to add the remaining tools before the existing experience is stable.

**Priority:** Medium; plan after core calculator correctness and usability baseline.

**Acceptance:** Each agreed tool has a defined user task, clear inputs/outputs, localization, offline behavior, tests, and an explicit release decision before it is represented as available in the UI or README.

### F-02 — Live-rate integration is not implemented as a first-party data flow

**Observed:** The current page initializes `liveRate` to `null`; no first-party `fetch()` call or live-rate retrieval handler was found in the audited page. A rate-cache read/write helper is present, but no call site for the write helper was found. The Market screen embeds an ETCurrency third-party iframe and links to Exchange Myanmar while explicitly marking that source as not connected.

**Impact:** The embedded market reference must not be confused with a rate that powers the converter. README wording about downloaded/cached rates should be kept aligned with actual code behavior.

**Priority:** Low for the current founder direction, which prioritizes manual calculation and does not require live rates as a release blocker.

**Acceptance:** Either remove dead cache/live-rate claims and code, or implement a clearly sourced, consent-compatible, tested provider flow. Never manufacture a rate or silently substitute a third-party widget value into the manual calculator.

### F-03 — Core calculation behavior needs broader behavioral tests

**Observed:** Existing tests cover manual conversion direction, P/L calculation, blank defaults, and the presence of input listeners. The source also contains important state transitions: pair swap, changing to a different pair, clearing inputs, weight currency selection, local-storage failure, and language switching.

**Risk:** Source-pattern assertions can confirm that code is present without proving that a user-visible result is correct after a sequence of actions.

**Priority:** High.

**Acceptance:** Add behavioral tests for:
- forward and reverse conversion with representative INR/MMK values;
- preserving the entered raw rate during pair reversal;
- selecting an unrelated currency pair and clearing stale rates/results;
- empty, zero, negative, invalid, and very large values;
- weight calculation in both quote currencies;
- clearing either weight input and clearing the result immediately;
- P/L profit, loss, break-even, zero quantity, blank values, and pair reversal;
- local-storage unavailable/quota-failure behavior;
- all supported languages rendering equivalent calculation meaning.

### F-04 — Inline application architecture limits isolated testing

**Observed:** Most UI behavior and calculation logic live in one large `index.html` file. The page includes inline JavaScript and translation dictionaries alongside markup.

**Risk:** Changes to unrelated features are harder to isolate, and calculation tests depend partly on extracting or matching source code.

**Priority:** Medium, after the behavioral test baseline exists.

**Acceptance:** Extract pure calculation/domain functions and validation rules into small modules with no DOM or storage dependency. Keep UI, localization, persistence, and network adapters separate. Preserve static hosting and offline PWA behavior.

### F-05 — Accessibility coverage is partial

**Observed:** The currency picker includes dialog semantics, keyboard trapping, Escape close, and focus restoration. CSS includes small-screen, short-viewport, reduced-motion, and reduced-transparency media queries. Automated tests check some picker behavior and source-level accessibility attributes.

**Not yet established:** Full screen-reader task completion, contrast conformance, 200%/400% zoom behavior, touch-target compliance on real devices, and comprehension across the three languages.

**Priority:** High for the next UX validation cycle.

**Acceptance:** Run keyboard-only and screen-reader task scripts, inspect contrast and target sizes against WCAG 2.2, test zoom/reflow, and record exact browser/device/assistive-technology combinations. Do not claim WCAG conformance from source inspection alone.

### F-06 — Community testing must remain separate from automated evidence

**Observed:** The project has an automated Node test suite and the founder has a small volunteer phone-testing group.

**Limit:** A small convenience sample is valuable formative feedback but cannot establish accessibility or usability for all ages, literacy levels, languages, or devices.

**Priority:** High during each user-facing redesign.

**Acceptance:** Use short, repeatable task scripts; record completion, errors, assistance required, device/browser, language, and participant feedback without collecting unnecessary personal data. Report sample size and limitations.

## 4. Current release baseline

- Main commit audited: `8a0702781996864d0650500d5466432a0ba1f938`.
- Quality workflow run `52313072478`: passed.
- Pages workflow run `52313072373`: deployment was still in progress at the time of this audit; do not treat the commit as deployed until the run completes successfully.
- No new device-level test is claimed by this audit.
- No Android APK build is part of this work.

## 5. Recommended next implementation sequence

1. Confirm Pages deployment for the audited main commit and verify the deployed build identifier.
2. Build a calculator behavior matrix and add tests for pair transitions, blank/invalid states, weight currency modes, and P/L edge cases.
3. Run the same core tasks in English, Myanmar, and Hindi; fix semantic translation differences before visual polish.
4. Conduct keyboard, screen-reader, zoom, contrast, and touch-target checks.
5. Extract pure calculation modules only after tests characterize current expected behavior.
6. Use the founder and volunteer phone testers for structured formative validation, and keep their evidence clearly labeled as a small sample.
7. Plan age, date/calendar, and local-clock tools only after the current Money & Trade tasks meet correctness and usability acceptance criteria.

## 6. Non-goals

This baseline audit does not:
- add live exchange-rate integrations;
- add the age, calendar, or clock tools;
- redesign the UI;
- claim psychologist review, clinical validation, or WCAG conformance;
- claim testing on devices that were not actually tested.

The source may be restructured or replaced where measurable user benefit justifies it, but changes must remain incremental, testable, accessible, privacy-respecting, and offline-first.
