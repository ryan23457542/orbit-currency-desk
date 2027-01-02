# ORBIT Currency Converter — isolated screen preview

This is a standalone, dependency-free design study for the primary currency-conversion task. It is served beside the Home preview and does not import or modify production code.

## Design intent

- Keep the task in one vertical reading flow, with the two related currencies grouped together.
- Keep persistent labels above amount and rate inputs; placeholders are not used as the only instruction.
- Put the result immediately after the inputs and show the arithmetic used to derive it.
- Keep the longer explanation available on demand without hiding the result or requiring a tutorial.
- Make it explicit that the rate is user-entered and not a live market quote.
- Support English, Myanmar, and Hindi; retain larger Myanmar line-height and wrapping.
- Provide touch-friendly controls, keyboard focus, reduced-motion, reduced-transparency, and forced-colors fallbacks.

## Interaction

The example amount and rate are editable. The result recalculates locally, currency direction can be swapped, and invalid values receive a textual explanation. No external rates, storage, production calculation module, or live navigation is connected.

## Validation limits

Chromium automation checks responsive layouts, language switching, arithmetic presentation, swap behavior, and accessibility preferences. It does not replace physical Android/iPhone or real assistive-technology testing, nor task-based research with people.
