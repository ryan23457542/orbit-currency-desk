# ORBIT — Human-Centered UX, Visual Design & Accessibility Standard

**Status:** Product-wide design standard for future design and implementation.  
**Applies to:** Every screen, component, interaction, feature, notification, visual state, and supported language in ORBIT.  
**Related:** [Founder’s Mission & Community Goal](PRODUCT_MISSION.md) · [Everyday Utility Product Roadmap](PRODUCT_ROADMAP.md)

## 1. Design objective

ORBIT must not be designed merely to look attractive. Its interface should reduce uncertainty and effort so that people can understand what is happening, know what to do next, and trust the result.

Design for the real range of people ORBIT serves: younger and older adults, parents and caregivers, vendors and daily earners, small traders, people with different literacy levels, people who do not read English confidently, and people using modest phones or unreliable connectivity.

Do not assume that a user is technically confident, has perfect eyesight or motor control, knows financial terminology, or has time to explore.

## 2. Evidence-informed foundations

Use established usability and accessibility guidance as a baseline, not as a substitute for testing with ORBIT's community:

- **Recognition rather than recall:** Keep labels, current selections, units, and next actions visible so people do not have to remember information between screens.
- **Aesthetic and minimalist design:** Remove visual and textual elements that compete with the task. Minimalism means task focus, not hiding necessary information.
- **Consistency and standards:** Use the same terms, control behavior, spacing logic, and visual meaning throughout the product.
- **Error prevention and recovery:** Prevent invalid inputs where possible; explain errors in plain language and make correction easy.
- **Visibility of system status:** Show whether a calculation is ready, incomplete, saved, unavailable, or offline.
- **Accessibility as a baseline:** Follow WCAG 2.2 AA where applicable, and aim for comfortable larger touch targets beyond minimum requirements.
- **Inclusive design:** Design with people who have different abilities, languages, devices, and levels of confidence; do not treat one user profile as universal.

References:
- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2: https://www.w3.org/TR/WCAG22/
- W3C, Understanding Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Nielsen Norman Group, UX Design for Seniors: https://www.nngroup.com/reports/senior-citizens-on-the-web/
- Microsoft Inclusive Design: https://inclusive.microsoft.design/

## 3. Cognitive-load and interaction rules

1. **One primary task at a time.** Make the main action visually obvious; avoid competing calls to action.
2. **Show, do not make users remember.** Keep selected currencies, rate direction, units, date format, and calculation basis visible near the result.
3. **Progressive disclosure.** Show essential controls first. Place advanced settings, explanations, and infrequent actions behind clearly labelled secondary controls.
4. **Plain language.** Prefer short everyday wording. Explain unfamiliar terms beside the task where they occur.
5. **Predictable controls.** Buttons should look like buttons; fields should have persistent labels; icons must have text labels where their meaning is not universal.
6. **Forgiving input.** Preserve valid entries when possible, avoid clearing forms unexpectedly, and provide a clear reset/recovery path.
7. **Immediate, calm feedback.** Confirm a save or calculation without disruptive animation, loud color, or modal interruption.
8. **No hidden essential gestures.** Do not require swipe, drag, long-press, or precision gestures when a visible tap control can do the job.
9. **Respect attention.** Avoid unnecessary onboarding steps, popups, banners, notification prompts, and repeated explanations.
10. **No engagement tricks.** No streak pressure, false urgency, manipulative scarcity, or guilt-based prompts.

## 4. Visual system: color, typography, and hierarchy

### Color

- Maintain a calm, low-glare foundation with clear contrast between text, surfaces, borders, and actions.
- Use color to communicate consistent meaning, not as decoration or as the only signal.
- Reserve semantic colors for states: success, warning, error, and neutral information.
- Never rely on red/green alone to communicate profit/loss or status; include words, signs, or icons.
- Check text and control contrast against WCAG 2.2 AA thresholds.
- Do not assume that a color has the same psychological meaning for every culture or person. Treat color choices as hypotheses and validate them with users in the intended communities.
- Avoid large saturated areas, excessive gradients, and multiple competing accent colors.

### Typography and content

- Use readable system fonts and support Myanmar, Devanagari/Hindi, and Latin glyphs without clipping or inconsistent line height.
- Prefer comfortable body text; do not shrink essential labels to fit a dense layout.
- Allow text to wrap and layouts to grow for translated strings.
- Use tabular numerals for amounts where supported.
- Keep labels persistent above fields; do not rely on placeholder text as the only instruction.
- Use familiar words first, with optional short explanations for technical terms.

### Layout

- Establish a consistent spacing scale, alignment, card treatment, and screen title hierarchy.
- Keep the primary result easy to find and visually dominant when a task produces a result.
- Avoid excessive cards, nested panels, decorative separators, and duplicated headings.
- Design for narrow screens and short viewports, but do not force all content into one viewport if that makes text or controls too small.
- Keep navigation stable and avoid exposing every secondary feature at once.
- Respect device safe areas and keyboard visibility.

## 5. Motion and animation

Motion should explain state changes, not entertain or distract.

- Use short, subtle transitions only when they help users understand navigation, selection, or feedback.
- Avoid continuous motion, bouncing, flashing, parallax, animated counters, and decorative movement.
- Never make a result wait for an animation.
- Respect the operating system's reduced-motion preference; provide a near-static experience when requested.
- Avoid motion that causes disorientation or makes controls appear to move away from the user's pointer.
- Test motion on lower-powered phones and ensure the app remains responsive.

## 6. Touch, keyboard, and assistive access

- Target at least 44 × 44 CSS pixels for primary touch controls where practical; never fall below WCAG 2.2 AA target-size requirements without a valid exception.
- Provide visible keyboard focus and logical focus order.
- Use semantic HTML, associated field labels, accessible names, and status announcements for important dynamic results.
- Ensure controls work with keyboard, touch, and assistive technologies.
- Do not communicate meaning by color, emoji, or icon alone.
- Avoid controls that require fine motor precision; prefer explicit buttons and native inputs where they are clearer.
- Test zoom/text enlargement and ensure content does not become clipped or unusable.

## 7. Multilingual and cultural inclusion

- First launch must let the user choose English, Myanmar, or Hindi; never silently impose a language before the user chooses.
- Translate meaning, not just individual words. Keep instructions natural and concise in each language.
- Avoid assuming that all users in a location share one language, religion, identity, or literacy level.
- Do not use flags as the only language identifier.
- Ensure long Myanmar and Hindi strings fit; test real screens, not only translation dictionaries.
- Optional English vocabulary can appear beside a familiar-language explanation when useful, but must never obstruct task completion.
- Use local date/time conventions carefully and label ambiguous formats.

## 8. Trust, privacy, and psychological safety

- Make the source and meaning of rates, estimates, and calculated values explicit.
- Never use persuasive visual treatments to make uncertain information look authoritative.
- Do not collect date of birth, location, contacts, or other personal information unless the feature genuinely needs it.
- Keep personal calculations local where possible; do not retain sensitive inputs by default.
- Notifications must be opt-in, easy to disable, infrequent, and useful. Motivational notifications are deferred and must not be used to pressure users.
- Error messages should describe the issue and the next step without blame or shame.
- Avoid language that implies the user is careless, slow, or at fault.

## 9. Required design and quality workflow

For each significant feature or redesign:

1. State the user problem and the intended task.
2. Identify the primary audience and the constraints of their real context.
3. Sketch the simplest task flow before writing UI code.
4. Check cognitive load, terminology, privacy, offline behavior, and accessibility.
5. Define empty, loading, success, error, and offline states.
6. Implement in small, reviewable changes; preserve working features.
7. Add automated tests for calculations, navigation, translations, semantics, and regressions.
8. Test responsive layouts at narrow and short viewport sizes.
9. Perform keyboard and reduced-motion checks.
10. Conduct task-based usability checks with a diverse set of willing users, including older adults and people with limited digital confidence, before claiming the experience is validated.

Automated tests do not replace real-device visual inspection or community usability testing. Report exactly what was tested and what remains unverified.

## 10. Release acceptance checklist

A feature or UI release is not ready until:

- [ ] Its purpose is immediately understandable.
- [ ] The main task has one obvious primary action.
- [ ] Labels, units, choices, and result basis remain visible.
- [ ] English, Myanmar, and Hindi layouts are checked for clipping and awkward wrapping.
- [ ] Touch targets and contrast are checked.
- [ ] Keyboard focus and semantic labels are present.
- [ ] Reduced-motion preferences are respected.
- [ ] Error and offline states are understandable.
- [ ] Personal data and permissions are minimized.
- [ ] Existing core calculations and navigation pass regression tests.
- [ ] Mobile layouts have been visually inspected on actual browser/device viewports.
- [ ] Any unperformed manual or user testing is clearly disclosed.

## 11. Decision rule

When visual beauty, feature richness, and ease of understanding conflict, choose ease of understanding. When a decorative element competes with the task, remove it. When evidence is uncertain, test with users rather than presenting a psychological assumption as a universal fact.


## 12. Mobile-app-first web preview scope

The current development surface is a **web-hosted preview of a mobile app experience**, not a desktop website product.

- Design the product UI for smartphone use first: portrait-oriented task flows, touch interaction, mobile safe areas, on-screen keyboard behavior, and realistic phone viewport constraints.
- Use the web/PWA deployment as a fast preview and validation channel so changes can be inspected without repeatedly building and installing a native package.
- Do not add desktop-specific navigation, wide-screen layouts, desktop productivity workflows, or desktop-only interaction patterns as product requirements.
- Do not remove responsive safeguards, semantic HTML, accessibility support, or browser compatibility that are needed across different phone sizes, orientations, zoom levels, and mobile browsers.
- Desktop browsers may be used as a development convenience, but desktop presentation is not a product acceptance target. A narrow mobile viewport emulation is not a substitute for real-device checks.
- Native app development/build/release is a later phase, after the mobile web preview has been reviewed and the founder explicitly approves moving to native implementation.

## 13. Embedded learning and user independence

Learning is a product-wide UX responsibility, not merely an optional destination or separate lesson feature.

For each core task, the primary flow should make the important inputs, units, assumptions, and basic method understandable at the point of use. Keep explanations short and close to the result. Let users explore a deeper explanation or practice example when they want, but never delay the utility result or force a lesson.

A successful design should help users progress from completing a task with ORBIT to understanding the method and being able to apply it independently. Do not use friction, withheld answers, shame, streaks, or pressure to manufacture this progression.

UX acceptance should therefore include:
- Can the user identify what each important input represents?
- Can the user tell which rate, unit, date convention, or assumption was used?
- Can the user explain the basic method after seeing the result?
- Can the user correct an input and understand how the output changes?
- Can the user apply the method to a new example without being forced through a tutorial?

Do not claim that a design teaches effectively without suitable user evidence. Automated tests can verify calculation/explanation consistency and interaction behavior; comprehension requires appropriate usability research.
