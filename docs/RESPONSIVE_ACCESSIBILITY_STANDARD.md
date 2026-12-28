# ORBIT Responsive Layout and Accessibility Standard

**Status:** Engineering standard for the Web/PWA product  
**Scope:** All screens, components, languages, browser zoom levels, Android display settings, and supported device sizes.

## 1. Product requirement

ORBIT must adapt its layout to available space and user text preferences. It must not make essential text smaller, truncate meaningful labels, hide controls, or remove information merely to preserve a fixed visual arrangement.

The layout may reflow from horizontal to vertical, wrap, expand, or scroll within an appropriate component. Content and functionality must remain available.

## 2. Platform distinction: Android density vs Web/PWA

Android's `mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, and `xxxhdpi` are native Android resource-density qualifiers. They are useful when selecting density-specific raster resources in an Android package. They are not CSS breakpoints and must not be copied into a PWA as device-model rules.

For the Web/PWA:
- Layout is based on CSS pixels and available viewport/container space.
- Browser/device-pixel-ratio handling is delegated to the browser for CSS layout.
- Use SVG for interface icons where practical.
- For raster images, provide responsive `srcset`/`sizes` candidates or density variants where justified.
- Never infer a user's layout from a phone brand/model or raw physical pixel count.

## 3. Layout strategy

Use a mobile-first, content-first approach:
1. Use CSS Grid and Flexbox with `minmax(0, 1fr)`, wrapping, and intrinsic sizing. Avoid fixed widths for content-bearing controls.
2. Use viewport media queries only for genuinely viewport-level changes, such as page gutters and navigation placement.
3. Use size container queries for reusable components whose available width differs from the viewport.
4. Let long text wrap. Use `overflow-wrap:anywhere` only for unbreakable tokens, codes, or numeric output; do not force arbitrary word breaks throughout ordinary prose.
5. Allow content height to grow. Prefer document scrolling over compressing text and controls to fit a fixed screen height.
6. Use dynamic viewport units such as `dvh` for mobile browser chrome-sensitive overlays and sheets, with sensible fallbacks where required.
7. Respect safe-area insets around fixed navigation and overlays.

## 4. Typography and user preferences

- Use a scalable type system based primarily on `rem` and `em`, with `clamp()` only where fluid scaling is useful and never with viewport-only font sizing.
- Do not set smaller font sizes at narrow breakpoints to force content to fit.
- Do not disable browser text resizing or page zoom.
- Support at least 200% text resizing without loss of content or functionality.
- Test browser zoom and Android accessibility/display settings independently; OS font scaling is not guaranteed to propagate identically through every browser/PWA host.
- Keep line height generous and labels understandable in Myanmar, English, and Hindi.

## 5. Reflow and accessibility acceptance criteria

Target WCAG 2.2 AA:
- **1.4.4 Resize Text:** text can be resized to 200% without loss of content/functionality.
- **1.4.10 Reflow:** ordinary vertically scrolling content works at 320 CSS px wide without two-dimensional page scrolling. Exceptions are limited to content that inherently requires two-dimensional layout, such as a data table; contain that scrolling within the table region.
- **2.5.8 Target Size (Minimum):** interactive targets meet 24 by 24 CSS px or a documented exception. ORBIT's practical touch target goal remains approximately 44 by 44 CSS px where space allows.
- Preserve visible keyboard focus, semantic labels, reading order, and reduced-motion preferences.

## 6. Density and screen test matrix

Do not test only named phone models. Test the rendered CSS viewport and device pixel ratio separately.

Minimum viewport matrix:
- 320 × 640 CSS px
- 360 × 800 CSS px
- 390 × 844 CSS px
- 430 × 932 CSS px
- 600 × 900 CSS px
- 768 × 1024 CSS px
- 1024 × 768 CSS px

For representative viewports, test:
- DPR 1, 2, and 3 (image sharpness and icon assets; layout should remain based on CSS px).
- 200% text enlargement without loss of content or functionality.
- 320 CSS px reflow target, including high-density (up to DPR 4) rendering. For a 1280-physical-pixel viewport at 400% browser zoom, the resulting layout viewport is 320 CSS px; validate that CSS viewport rather than simulating 400% text-size enlargement.
- Portrait and landscape.
- Myanmar, English, and Hindi, including longest labels and result words.
- Empty, normal, very long, invalid, and overflow calculator results.
- Short viewport height, on-screen keyboard, browser address-bar expansion/collapse.
- Keyboard navigation, screen-reader labels, and reduced motion.

## 7. Component-specific rules

- **Currency pair:** keep side-by-side only while both currency controls remain readable and operable; stack them when the card's own available width is insufficient.
- **Amount/result:** keep the numeric result prominent; place spoken/word-form output below it when space is constrained. Never hide it or shrink it to fit beside the number.
- **Home actions:** use intrinsic responsive columns; move to fewer columns as available width narrows.
- **Bottom navigation:** keep every destination available, labels readable, targets operable, and safe-area spacing intact. If the available width is insufficient, change navigation layout rather than clipping labels.
- **History table:** horizontal scrolling may be contained within the table wrapper; the page itself must not gain horizontal overflow.
- **Picker/dialog:** constrain to dynamic viewport height and allow its content list to scroll independently.

## 8. Verification policy

A passing static unit test is not proof of responsive quality. Before release:
1. Run logic and accessibility regression tests.
2. Run browser-based layout checks at the viewport, 200% text-resize, and 320 CSS-pixel reflow matrix; assert no page-level horizontal overflow, clipped text, overlapping controls, or unreachable actions.
3. Inspect screenshots for all three languages and key screens.
4. Perform real-device checks on representative Android phones, including at least one small viewport and one device with enlarged system text/display settings.
5. Record exact browser/device settings tested. Never claim universal device compatibility from one phone test.

## 9. References

- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C Understanding Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow
- Android Developers, Support different pixel densities: https://developer.android.com/training/multiscreen/screendensities
- Chrome for Developers, Responsive design: https://developer.chrome.com/docs/modern-web-guidance/guides/css/responsive-design
- MDN, Responsive design: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
- MDN, Container queries: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries
- MDN, Responsive images: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture
