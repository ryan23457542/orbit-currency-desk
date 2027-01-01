# ORBIT Architecture Refactor Plan

**Status:** Phases 1–6 complete and CI-verified; the refactor is ready for review.
**Baseline:** `main` at `e031eb5f94f57c4029277a67267c82c9185527e2` (2027-01-01).
**Governing standard:** [Engineering Excellence Standard](ENGINEERING_EXCELLENCE_STANDARD.md).

## 1. Outcome

Restructure ORBIT into clear, cohesive first-party modules with explicit boundaries while preserving the current product, user-visible behavior, mobile-first experience, localization, and offline-first delivery.

This is a structural refactor, not a product redesign or feature expansion. A module is created when it owns a real responsibility; the plan is not a requirement to create every listed file or directory.

## 2. Verified baseline

- `index.html` is 77,546 characters and contains the application markup plus two inline scripts: a 1,494-character onboarding bridge and a 55,556-character application runtime.
- `styles.css` is already separate (24,437 characters).
- The application runtime currently combines localization, currency conversion, weight pricing, buy/sell profit-and-loss, age/date calculations, calendar rendering, navigation, saved-rate history, settings, and browser lifecycle behavior.
- `package.json` defines `node --test` and Capacitor dependencies. There is currently no committed `package-lock.json`; the Android workflow uses `npm install`.
- The Pages build stages a deliberately small static runtime. The service worker maintains an explicit offline core shell. Any new runtime file must be included consistently in both paths and Android staging.
- Several tests locate functions by searching the HTML source text. These are useful temporary regression checks but are not a suitable long-term module-testing boundary; tests will move toward importing exported domain functions directly.
- The latest `main` push quality workflow and CodeQL workflow both completed successfully after the Character System removal.

## 3. Target responsibility boundaries

A practical target—not a rigid directory quota—is:

```text
src/
  app.js                    # small bootstrap and application composition
  core/
    dom.js                  # shared DOM helpers only where genuinely reused
    storage.js              # safe local persistence boundary
    format.js               # shared number/date formatting where appropriate
  i18n/
    catalog.js              # language dictionaries
    index.js                # translation and language application
  features/
    currency/               # manual-rate conversion and pair interaction
    weight/                 # weight/price calculation and interaction
    trade/                  # buy/sell and profit/loss
    age/                    # age calculation
    calendar/               # calendar and date difference
    datetime/               # local clock/date behavior
    history/                # saved rates, search, CSV export
    market/                 # external market references and their limitations
    settings/               # user preferences
  platform/
    browser/                # browser lifecycle and service-worker registration
```

Only create a shared helper when more than one real consumer needs it. Keep a feature's domain logic and UI wiring together where splitting them would add indirection without improving testability or ownership.

## 4. Implementation sequence

### Phase 0 — Baseline and safety
- Record the exact main commit and current workflow results.
- Inspect source, tests, build staging, service worker, Android staging, and existing project standards.
- Keep this baseline available for comparison and rollback.

### Phase 1 — Establish source boundaries
- Move the onboarding bridge and application runtime out of `index.html` without changing their execution order or behavior.
- Keep the HTML document focused on markup and explicit script references.
- Update Pages staging, service-worker precache, Android staging, and tests together.
- Verify online startup, offline reload, language selection, and all existing critical journeys.
- **Status: complete.** Quality CI and CodeQL both passed on commit `b368ed2482b2cd32f3f8240a787d2a642e4c73dd`.

### Phase 2 — Extract deterministic domain logic
- Move calculation rules into cohesive, dependency-light modules with explicit exports.
- Start with currency, weight, and trade calculations; then age and calendar/date calculations.
- Preserve existing rounding, invalid-input, zero, overflow, and reverse-rate behavior.
- Test domain functions directly, including boundary and failure cases.
- **Status: complete and verified.** Currency conversion, weight totals, trade P/L, age parts, and calendar date math now live in five dependency-light `.mjs` feature modules. The app imports them explicitly; migrated calculations are tested through direct module imports. Quality CI passed on `6d741dc2732729e7807447000d6c302bb9db2f5f`, including regression, responsive-browser, and populated-formula browser checks. CodeQL also passed.

### Phase 3 — Separate shared application services
- Extract localization/catalogue, formatting, and safe local-storage behavior where boundaries are clear.
- **Status: complete and verified.** The bilingual catalogue lives in `src/i18n/catalog.mjs`; number and amount-word formatting lives in `src/core/format.mjs`; reusable local-storage access lives in `src/core/storage.mjs`. App code consumes these through explicit imports. Quality CI passed on `e3fd53b407c3e2cdbd5286872b737688eb6374a5`, including regression, responsive, and populated-formula browser checks. CodeQL passed on the same commit.
- Avoid a generic framework or global state container.
- Make dependencies explicit and prevent feature-to-feature circular imports.

### Phase 4 — Integrate feature modules
- Move one feature at a time, keeping its event wiring and screen behavior understandable.
- **Status: complete and verified.** Age, calendar, date-time, trade, weight, history, and currency UI/event wiring now live in cohesive feature modules. The browser service-worker lifecycle is isolated in `src/platform/browser/service-worker.mjs`; the application entry point composes feature modules through explicit dependencies. Local date formatting remains shared through `src/core/local-date.mjs`.
- Currency ownership includes currency selection/search, pair reversal, manual-rate conversion, contextual amount prompts, and saved-rate integration. History owns persistence, rendering, deletion, and CSV export. The browser platform module owns service-worker registration, update checks, and safe reload when a new worker takes control.
- Quality CI passed on `1c174baeeb25d38a3e28d46edfa5c4de751131fa`: mission-integrity gate, regression suite, responsive browser checks, populated calculation formula browser checks, and screenshot artifact upload. CodeQL also passed on the same commit.
- Keep navigation/bootstrap responsible for composition, not feature-specific calculations.
- Ensure external market-reference failures cannot break offline calculators.

### Phase 5 — Reproducible dependency management
- **Status: complete and verified.** Committed npm lockfile v3, aligned with the package manifest. Quality CI and Android packaging now use Node 24 and `npm ci` for exact locked dependency installation.
- Added narrowly scoped Capacitor CLI transitive dependency overrides for patched `rimraf`, `tar`, `glob`, and `minimatch` releases while retaining the Capacitor 6 runtime.
- Verified clean `npm ci`, `npm ls --depth=0`, npm audit with **zero vulnerabilities** (0 critical, 0 high, 0 moderate, 0 low), Capacitor CLI compatibility, Android project generation, and successful Android debug APK build in [dependency audit CI](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53126077916).
- Added an explicit CI guard that fails if any npm audit vulnerability is reported.
- Third-party packages remain managed through package manifests and the lockfile, not copied into first-party source.
- No framework or bundler was introduced.

### Phase 6 — Full verification and cleanup
- **Status: complete and verified.** The final quality run passed on `f1176461ad6ffda81f16a430cffdcdc8f503be2c`: mission-integrity, regression tests, production Pages staging build, responsive browser checks, localized calculation formula checks, offline PWA journey, keyboard focus and modal accessibility checks, and screenshot artifact upload. [Quality CI](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53126593063)
- **CodeQL passed** on the same final commit. [CodeQL](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53126593059)
- **Dependency and Android validation passed:** clean `npm ci`, resolved dependency verification, zero-vulnerability npm audit, Capacitor CLI compatibility, and Android debug APK build. [Dependency audit and Android build](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53126470825)
- The production browser journeys were served from the actual `_site/` staging directory produced by `scripts/build-site.sh`, not the repository source root.
- Final diff review found only the planned runtime extraction, source/test updates, build staging, dependency management, and architecture documentation. No product feature redesign or foundational mission-record change was included.
- Keep the draft PR unmerged pending explicit user authorization.

## 5. Non-negotiable constraints

- Preserve all current non-character utility features and their existing semantics.
- Preserve the foundational human-purpose record and apply the human-centered guardrails to code, defaults, failure behavior, and UX—not just visual design.
- Do not reintroduce any Character System runtime or assets.
- Do not change product scope, formulas, user-facing copy, or visual design as incidental side effects of structural work.
- Keep static hosting, PWA installation, service-worker updates, and Android web-asset packaging working.
- Prefer native browser capabilities and explicit imports/exports; add tooling only when the measured need justifies it.
- Keep changes cohesive and reviewable. No unrelated cleanup batches.
- Never claim a test, device check, or build passed unless it actually ran and its result is available.
- Do not merge to `main` without explicit authorization.

## 6. Completion criteria

All seven completion criteria have been met and verified:
1. HTML, application bootstrap, feature logic, shared services, and platform concerns have clear ownership.
2. Critical domain rules are independently testable without scraping functions out of HTML.
3. Runtime dependencies are reproducibly installed from the committed npm lockfile.
4. Pages production staging, offline startup/reload, and Android staging contain the required runtime files.
5. Existing critical journeys, supported languages, accessibility, and mission-integrity checks pass.
6. The source tree uses cohesive feature modules and explicit composition rather than a generic framework or excessive micro-modules.
7. Architecture documentation and PR evidence reflect the verified implementation.

**Merge safety:** The work remains on `refactor/architecture-clean-main` in draft PR #172. The `main` branch has not been modified or merged by this refactor.
