# ORBIT Mobile Performance Baseline Protocol

**Status:** Measurement protocol; numeric baseline results are not yet established.  
**Scope:** App-only web/PWA utility journeys.  
**Related work:** [Issue #125](https://github.com/ryan23457542/orbit-currency-desk/issues/125).

## 1. Purpose

Create repeatable, comparable measurements before optimizing ORBIT. This protocol deliberately separates browser-lab measurements from real-device and field data. A successful browser test is not, by itself, evidence that a lower-powered Android phone meets a performance target.

Do not introduce character, mascot, companion, rig, animation, segmentation, or related runtime work.

## 2. Measurement groups

| Group | Journey | Record |
|---|---|---|
| Startup | First navigation to the app shell; repeat navigation with cache warm | Navigation timing, DOM readiness, app usable-ready marker, resource count and transfer size |
| Navigation | Home to each utility screen and back; repeat transitions | Trigger-to-destination-visible and trigger-to-destination-heading-focus |
| Currency | Edit amount and manual rate; reverse pair; clear invalid input | Input-to-result update latency and correctness |
| Weight | Change unit, currency, price, weight and manual FX rate | Input-to-result update latency and correctness |
| Trade | Change buy, sell and quantity for profit, loss and break-even | Input-to-result update latency and correctness |
| Persistence | Save/read/delete history and restore language/settings | Operation completion time and data correctness |
| Offline | Load once online, then reload with network unavailable | Shell readiness, required asset availability and service-worker behavior |
| Layout stability | Open and use each utility at representative widths/locales | CLS, overflow, long tasks and layout dimensions |

## 3. Test environments

### Browser lab

Record for every run:
- Exact commit SHA and whether it is a production staging build.
- Operating system, runner image, browser name/version and Playwright version.
- Viewport width/height, device scale factor, locale, timezone and color scheme.
- Network profile and whether cache/service-worker state is cold or warm.
- Test data, run date, warm-up count, measured repetition count and any failed samples.

Use the same runner image, browser version, viewport, test data and network profile when comparing commits. Do not compare a cold-cache run with a warm-cache run as if they were equivalent.

For startup comparisons, define the cache boundary precisely. A fresh Playwright browser context isolates context-level HTTP cache, but it is not a full device, browser-process, operating-system or network cold start. A reused context allows HTTP cache and service-worker state to persist; it does not prove that every resource was served from cache. Record these as isolated-context and reused-context profiles unless deeper cache instrumentation verifies stronger claims.

### Real Android device

Before making real-device performance claims, measure at least one representative lower-powered Android phone. Record model, Android version, browser/WebView version, available memory class where known, power/battery state, network conditions and whether the device was thermally constrained. Do not infer device results from desktop emulation.

### Field data

Core Web Vitals field data may be used only when a valid source and sufficient eligible traffic exist. Label field data separately from lab measurements. Do not add personal identifiers or collect unnecessary user data to obtain these baselines.

## 4. Repetition and statistics

- Perform at least 5 unmeasured warm-up iterations for each browser-lab scenario or profile.
- Collect at least 30 measured iterations per scenario where the operation is repeatable and the runner budget allows.
- For cold-versus-warm startup comparisons, split the measurements into at least 3 batches and alternate profile order across batches (for example: cold→warm, warm→cold, cold→warm). Each profile must independently receive its warm-ups and measured samples in every batch.
- Report per-profile total warm-up and measured sample counts, the batch order, and the cache/context policy. Do not pool raw samples in a way that hides batch or order effects.
- Report sample count, median (p50), p75 and p95; include minimum/maximum only as context, not as the headline.
- Preserve raw samples as a machine-readable artifact (JSON or CSV) alongside a human-readable summary.
- Report failures and outliers. Do not silently discard slow samples; exclude a sample only for a documented infrastructure failure unrelated to the app.
- Run a second independent batch before treating a surprising result as a regression.
- Avoid hard absolute timing assertions in shared CI. CI should assert deterministic correctness and collect performance samples; compare performance trends in a controlled lab.

## 5. Browser instrumentation

Prefer browser-native APIs:
- Navigation Timing and Resource Timing for document and resource loading.
- User Timing marks/measures around app-defined readiness and utility interactions.
- PerformanceObserver for supported long-task and layout-shift entries.
- Playwright condition-based waits for destination visibility and updated results; avoid fixed sleeps.
- DOM measurements for viewport overflow and active-screen state.

Define app-ready as the point at which the selected language is applied, the app shell is visible and the first usable home-screen controls are actionable. Document the exact readiness signal used by the harness. Do not equate `DOMContentLoaded` with app-ready.

For interaction latency, start the clock immediately before the real user-like action and stop only after the expected result has changed and is visible. Validate the result independently so a fast incorrect response is never counted as a successful interaction.

Long-task and layout-shift observations must be collected over a defined window. Exclude layout shifts with `hadRecentInput` from CLS aggregation as required by the metric definition. Document browser support limitations when an API is unavailable.

## 6. Locale and viewport matrix

The target locale matrix is English (`en`), Myanmar (`my`) and Hindi (`hi`). The current main branch must be checked for actual locale support before a locale is included in a run; do not label an unsupported locale as tested. Extend the matrix when the Hindi localization change is integrated.

At minimum, cover:
- 320 × 640 CSS px narrow phone.
- 360 × 800 and 390 × 844 common phone sizes.
- 430 × 932 larger phone.
- 600 × 900 and 768 × 1024 tablet-oriented sizes.
- 1024 × 768 desktop/tablet landscape.

Include device scale factors 1, 2 and 3 for narrow-phone layout checks. Test 200% text enlargement at 320 CSS px. Report viewport and device scale factor separately.

## 7. Network and cache scenarios

Keep these scenarios distinct:
1. First online load in a fresh isolated browser context (context-level HTTP cache not reused).
2. Repeat online load in a reused context (context-level HTTP cache may be reused).
3. Offline reload after a successful online visit and service-worker activation.
4. Offline reload with a deliberately unavailable required asset, if safely reproducible.

For cold/warm comparisons, alternate profile order across repeated batches and report each profile separately. Browser-context isolation does not guarantee a completely cold browser process, operating system or network. A reused context does not by itself prove that all assets were cache hits. Record the service-worker controller state and relevant cache state where observable. Do not claim offline support from a browser context that still has network access. Do not clear or mutate real user data; use isolated test contexts and fixtures.

## 8. Interpretation

Use Core Web Vitals as reference targets for field experience at the 75th percentile:
- LCP: ≤ 2.5 s.
- INP: ≤ 200 ms.
- CLS: ≤ 0.1.

Lab interaction timing is not INP. A Playwright input-to-result measure is an app-specific lab metric and must be named accordingly. Do not label it INP.

Establish the first baseline before setting ORBIT-specific hard thresholds. For each metric, state the environment, sample size, distribution, variance and limitations. Compare like with like and investigate the slowest reproducible path before optimizing.

## 9. Baseline report template

Each baseline report should include:

- Commit SHA and build URL.
- Date, runner/device and browser versions.
- Viewport, scale factor, locale, timezone and network/cache scenario.
- Warm-up and measured sample counts, including per-profile totals and per-batch counts where applicable.
- Startup profile order by batch and exact context/cache policy.
- Median, p75 and p95 for each measured journey.
- LCP/CLS/long-task observations where supported, with metric definitions.
- Correctness results and any browser errors.
- Raw sample artifact and reproducible command/workflow link.
- Differences from the prior comparable baseline.
- Known limitations, especially emulation and device coverage.
- Follow-up actions tied to a reproducible bottleneck.

## 10. Current limitations and prerequisites

- This document defines the protocol; it does not claim that performance measurements have already been collected.
- The Hindi locale matrix becomes executable on the integrated Hindi-enabled branch; do not imply current main includes Hindi.
- Use a committed, locked Playwright dependency for reproducible browser measurements once the dependency PR is integrated. Until then, CI's ad-hoc runner installation is a known reproducibility limitation.
- A real Android measurement remains required before making real-device performance claims.
- Do not enable browser-binary or npm caching solely on intuition. Measure comparable cache-hit and cache-miss runs and retain caching only if it produces a repeatable net benefit without reducing reliability.

## References

- [web.dev: Web Vitals](https://web.dev/articles/vitals)
- [web.dev: Optimize Interaction to Next Paint](https://web.dev/articles/optimize-inp)
- [MDN: Performance API](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API)
- [MDN: PerformanceObserver](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver)
- [Playwright: Test performance](https://playwright.dev/docs/test-performance)
- [Playwright: Best practices](https://playwright.dev/docs/best-practices)
