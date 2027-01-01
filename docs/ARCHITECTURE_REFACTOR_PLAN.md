# ORBIT Architecture Refactor Plan

**Status:** Incremental refactor in progress. This document describes the intended boundaries; it is not a claim that every layer has already been implemented.

## Goals

- Keep the application understandable and maintainable without creating unnecessary tiny files or abstractions.
- Give each feature clear ownership of its UI behavior, calculations, and persistence.
- Keep shared infrastructure separate from feature-specific behavior.
- Keep third-party packages managed by the package manifest and a committed lockfile; do not copy vendor code into first-party source.
- Preserve the offline-first browser and Android builds, all non-character utilities, accessibility, localization, and the foundational human-purpose requirements.

## Current baseline

The original application placed its markup, onboarding bridge, and main runtime in `index.html`. The main inline runtime was approximately 55 KB and contained the currency, weight, trade, age, calendar, navigation, localization, history, and service-worker registration behavior. The stylesheet was already separate, but the JavaScript source boundaries were not.

The first low-risk step in this refactor moves the two existing scripts to:

- `src/onboarding.js` — independent language/onboarding fallback bridge.
- `src/app.js` — existing application runtime, initially preserved as-is.

The document now references these files. Pages staging, Android Capacitor staging, and the service-worker offline shell must all include them.

## Target source boundaries

The following is a target structure, not a requirement to create every directory immediately:

```text
src/
  app.js                  # small application bootstrap
  core/
    dom.js                # shared DOM lookup/helpers, only if genuinely shared
    storage.js            # safe local-storage boundary and shared storage primitives
    format/
      numbers.js          # locale-aware numeric formatting
  i18n/
    catalog.js            # English and Myanmar copy
    index.js              # translation lookup and language application
  features/
    currency/             # pair selection, manual-rate conversion, rate direction
    weight/               # unit-specific price and quantity calculations
    trade/                # buy/sell and profit/loss calculations
    age/                  # age calculation
    calendar/             # month rendering and date difference
    datetime/             # device-local clock and date
    history/              # saved rates, search, CSV export
    market/               # external market references and disclaimers
    settings/             # language and local preferences
  platform/
    browser/              # browser lifecycle and service-worker registration
```

## Refactor sequence

1. **Establish source boundaries:** move inline scripts out of the HTML and update all deployment/offline packaging. Keep runtime behavior unchanged.
2. **Separate shared data and localization:** extract translation catalogues, currency metadata, and common formatting into cohesive modules.
3. **Separate feature logic:** move one feature at a time, starting with pure calculation functions, then its UI/event wiring. Keep explicit imports and exports.
4. **Separate platform concerns:** keep browser lifecycle, offline caching, and Capacitor packaging outside feature calculation logic.
5. **Make dependency installation reproducible:** verify the actual dependency tree, generate and commit the correct npm lockfile, and use `npm ci` in CI/build workflows.
6. **Verify and simplify:** run unit, browser, accessibility, production-staging, and Android packaging checks after each meaningful step. Remove obsolete code only after references and tests prove it is unused.

## Design constraints

- Do not introduce a framework, state-management library, bundler, or extra dependency unless measured needs justify it.
- Prefer native browser modules and explicit imports/exports where they fit the existing deployment model.
- Keep calculation functions deterministic and independently testable.
- Keep user data local unless a feature explicitly requires a network source.
- Keep feature modules independent: a failure in an external market reference must not prevent calculators from working.
- Avoid circular imports and hidden global state.
- Preserve user-facing behavior during structural refactors; behavior changes require separate tests and rationale.

## Acceptance criteria

- The HTML document contains structure and references, not the application implementation.
- Each feature's calculations and interactions have a clear home.
- Shared infrastructure is genuinely shared rather than duplicated or over-generalized.
- Third-party dependencies are version-locked and are not vendored into application source.
- Pages, offline reload, and Android builds include exactly the runtime files they need.
- Existing feature and mission-integrity tests continue to pass.
