# ORBIT Home Design Preview

This directory contains an isolated, dependency-free visual prototype. Both preview screens load the same `tokens.css` foundation for shared color, typography, border, shadow, and motion values. It is not part of the production app and does not connect to production calculations, storage, market data, or navigation.

## Open

Serve the repository root with any static HTTP server and open `/design-preview/` for Home or `/design-preview/features.html` for the feature-screen preview. The preview uses only local HTML, CSS, and JavaScript.

## Scope

- Home screen information architecture with the existing four groups and eight tools.
- Five-item bottom navigation concept.
- Currency Converter and Weight Calculator screen concepts, with sample values clearly marked as illustrative.
- Three-language feature-screen copy and responsive feature layouts.
- English, Myanmar, and Hindi copy preview.
- Responsive two-column tool grid on phone widths.
- Keyboard focus styles, reduced-motion support, and reduced-transparency fallback.
- The preview runtime does not import or modify production files. Automated parity tests read the production localization catalog to keep tool labels, descriptions, and group names consistent.

## Important limitations

- Tool and navigation actions are visual placeholders.
- Tool names, tool descriptions, and group labels are aligned with the production localization dictionary. The welcome headline, introductory copy, and preview-only notice remain concept copy for design review.
- This preview is not a native iOS screen and does not claim native platform behavior.
- Automated browser checks cover responsive layouts at seven viewport widths in all three languages, keyboard focus, reduced motion, reduced transparency, and WCAG contrast thresholds for the core palette. CI captures viewport-sized English and Myanmar review screenshots. Actual font rendering and assistive-technology behavior still need validation on representative physical devices before production adoption.


### Shared typography and spacing foundation

The shared token file also defines a compact type scale, body/display line-height values, script-aware Myanmar leading, and a consistent 4px-based spacing rhythm. Screen styles consume these tokens for primary body and display typography while retaining local layout decisions. The browser checks verify computed line-height across English, Myanmar, and Hindi; they do not replace real-device font rendering or native assistive-technology review.
