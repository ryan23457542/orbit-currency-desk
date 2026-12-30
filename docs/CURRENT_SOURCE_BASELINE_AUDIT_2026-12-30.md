# ORBIT — Current Source Baseline Audit

**Audit date:** 2026-12-30  
**Baseline commit:** `0e7f6a2a586e8d02f5df7ad2917a38393dad5c67`  
**Evidence class:** Repository source inspection and existing automated test definitions. This is not a live-device usability study, screen-reader audit, or community comprehension study.

## 1. Purpose and evidence boundaries

This audit records what the application source contains before the first implementation batch under the whole-product philosophy. It distinguishes observable code from hypotheses about user experience. No claim of psychologist review, community validation, or WCAG conformance is made.

## 2. Current product inventory

The application has ten top-level screens:

- Home
- Currency converter
- Weight calculator
- Buy/sell profit-and-loss calculator
- Age calculator
- Local date and time
- Calendar and date calculator
- Market references
- Saved rate history
- Settings

The market comparison panel is contained inside the Market screen. Character dialogue and the floating virtual companion are supporting interface surfaces rather than additional top-level utility screens.

### Core task behavior

- **Currency:** manual exchange rate, currency-pair selection, reverse direction, immediate conversion, saved manual rates, and a rate-direction cue. The calculator does not consume a verified first-party live-rate feed.
- **Weight and price:** price per selected weight unit multiplied by measured quantity; optional INR/MMK rate converts the total so both currency totals can be shown. This calculator stores its own settings.
- **Buy/sell estimate:** calculates per-unit spread, total estimated profit/loss, and percentage relative to buy price. The UI states that fees and taxes are excluded.
- **Age/date/time:** date-based age calculation, calendar navigation/date difference, and device-local clock/time-zone display.
- **Market references:** one external embedded market widget and one source link marked as not connected. These references are not wired into the manual conversion calculation.
- **History:** locally stored manual rates, search, delete/clear, and CSV export.
- **Settings:** current application language choices are English and Myanmar; local data and offline behavior are described.

## 3. Implementation shape

At the audited baseline:

- Main application markup, translation dictionaries, and most application behavior are concentrated in `index.html` (approximately 104 KB).
- Shared styling is in `styles.css` (approximately 30 KB).
- The HTML contains two inline script blocks.
- Calculation functions are present for currency conversion, weight totals, profit/loss, age, calendar/date difference, and local time.
- The app uses local browser storage for selected preferences and saved history.
- The repository includes a static-site build script and a service worker for the web/PWA delivery path.

This is a characterization of the current implementation, not a recommendation to rewrite it. Any future module extraction must first be protected by behavior-level tests and must preserve offline/static hosting behavior.

## 4. Learning-through-use baseline

The three money calculators already calculate explanatory text after valid input:

- Currency explanation describes multiplication or division and the entered rate direction.
- Weight explanation describes unit price × quantity and the optional currency conversion.
- Buy/sell explanation describes the price spread, quantity, percentage, and exclusion of fees/taxes.

At baseline, these explanations are placed inside collapsed `<details>` disclosures. The immediate result is visible, and some nearby status text gives partial context, but the full worked calculation is not continuously visible in the primary result flow.

**Opportunity:** show a concise, localized worked calculation beside the result once the inputs are valid. Keep the utility result immediate; keep longer explanations optional. Clear the worked calculation whenever inputs become incomplete or invalid so stale reasoning is never displayed.

This is a design hypothesis to validate, not a claim that displaying a formula alone guarantees learning.

## 5. Existing automated coverage

The repository contains tests for:

- App structure, unique IDs, navigation targets, inline script syntax, translation keys, and static-site staging.
- Currency, weight, and profit/loss calculation behavior, including blank and invalid states, overflow, and zero/break-even cases.
- Responsive browser layouts at multiple viewport sizes, English and Myanmar language modes, enlarged text, and multiple device-pixel ratios.
- Character mask review and Android packaging configuration.

These tests provide useful regression protection. They do not establish comprehension, real-device touch comfort, full screen-reader task completion, or usability across the diversity of the intended community.

## 6. Gaps and risks to address in sequence

### P1 — Make core calculation reasoning visible at the point of use

The result is immediate, but the worked calculation is behind a disclosure. Surface a short formula for currency, weight, and buy/sell calculations. Keep extended explanation available, and remove the formula when its inputs are invalid or incomplete.

Acceptance:
- Formula uses the exact same validated inputs and computed result as the calculator.
- Forward and reverse currency formulas show the correct operation and rate direction.
- Weight formula names the selected unit and shows conversion only when a valid FX rate exists.
- Buy/sell formula correctly represents profit, loss, and break-even.
- Formula text is localized in every currently supported language.
- Clearing or invalidating inputs removes the prior formula and result.
- The formula does not become a noisy live announcement on every keystroke.
- Phone layouts remain readable at narrow widths and enlarged text.

### P2 — Improve behavior-level coverage before architectural changes

Expand sequence tests for pair changes, rate reversal, clearing fields, weight unit/currency changes, local-storage failure, and language switching. Keep tests tied to user-visible outcomes rather than only source patterns.

### P3 — Validate on actual phones and with intended users

Use short, consent-based tasks in supported languages. Observe whether participants can identify inputs, interpret rate direction, explain a result, spot a bad input, and transfer the method to a fresh example. Report device, browser, language, sample size, and limitations. Do not collect unnecessary personal data.

### P4 — Consider modularizing the application only after characterization

The single large HTML/inline-script structure limits isolation. First strengthen behavior tests; then extract pure calculation/domain logic without changing outputs or the static/offline delivery model.

## 7. Research informing the first improvement

Worked examples can help novices understand solution procedures by making steps and relationships inspectable, and research has examined their effects on retention and transfer. This evidence comes mainly from structured learning tasks, not from ORBIT's exact field setting; therefore it supports a cautious design hypothesis rather than a guaranteed outcome.

- Renkl & Atkinson, *Learning from Worked-Out Examples and Problem Solving*, Cambridge University Press: https://www.cambridge.org/core/books/abs/cognitive-load-theory/learning-from-workedout-examples-and-problem-solving/DBA85CE81E9A7B1B090547D12E2F2A04
- Barbieri et al., *A Meta-Analysis of the Worked Examples Effect on Mathematics Performance* (2023): https://link.springer.com/article/10.1007/s10648-022-096 exemplar
- Chen et al., *The Effect of Worked Examples on Learning Solution Steps and Knowledge Transfer* (2023): https://doi.org/10.1080/01443410.2023.2273762

Design implication: show a correct, concise worked relationship near the result; do not add forced practice or extra steps to the calculator flow. Test comprehension and transfer with users before claiming learning impact.

## 8. Scope and non-goals

This audit and the first implementation batch do not:
- introduce live exchange-rate integration;
- add new product screens;
- redesign navigation or the whole visual system;
- remove existing explanations, features, or character behavior;
- claim device-level or community validation that has not occurred;
- authorize a native build or release.

**Guiding rule:** preserve what works, make the reasoning easier to see, and prove technical correctness before claiming a learning benefit.
