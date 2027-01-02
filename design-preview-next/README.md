# ORBIT Home Preview — Iteration 2

An isolated, dependency-free Home-screen design study. It does not replace or import the production application and does not connect to calculations, local storage, rates, or production navigation.

## Design decisions

- Preserve all eight existing entry points while distinguishing the six headline tools across Money & Trade, Personal & Dates, and Time from supporting records and references.
- Give Currency Converter the clearest entry point because it is the central everyday currency task; keep Weight and Buy & Sell immediately available. Keep Rate History and Market References available without presenting them as additional headline tool categories.
- Use a lighter information hierarchy: a single large page title, grouped tool sections, compact secondary rows, and restrained surfaces.
- Keep the bottom bar for navigation only, with five clearly labelled destinations matching the production navigation model.
- Use translucency only on the navigation control. Content cards remain solid and legible rather than applying Liquid Glass everywhere.
- Provide English, Myanmar, and Hindi copy, with additional Myanmar line-height and wrapping.
- Include visible keyboard focus, reduced-motion and reduced-transparency fallbacks, forced-colors support, and responsive layouts.

## Open

Serve the repository root with a static HTTP server and visit `/design-preview-next/`.

## Limitations

All tool cards except the Home tab display a clear preview-only notice; they do not launch production tools. This is not a native iOS implementation. Chromium CI and screenshots cannot establish physical iPhone/Android rendering or real assistive-technology behavior.
