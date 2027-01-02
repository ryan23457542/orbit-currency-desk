# ORBIT Weight Calculator — Screen Preview

An isolated, dependency-free design study for the Weight Calculator. It does not import or connect to production code, storage, rate services, or navigation.

## Interaction model
1. Choose one unit (kg, g, lb, oz, or viss).
2. Enter the selling price for one of that unit, and choose INR or MMK.
3. Enter the measured quantity in the same unit.
4. See the total in the selected currency immediately.
5. Optionally enter the calculator's own INR/MMK rate to show the equivalent total in the other currency.

## Important calculation boundary
The preview intentionally does not convert between weight units. The unit used for the unit price and measured quantity must match. For example, INR 100 per kg × 2 kg = INR 200. If 1 INR = 55 MMK is entered, the equivalent total is MMK 11,000. The entered rate is illustrative and is not fetched or saved.

## Design rationale
- Weight unit is an explicit first step, because it determines both the price basis and the measured quantity label.
- Unit price and measured quantity are separate, vertically ordered inputs with persistent labels.
- The selected currency is attached to the unit-price field; the result is initially shown in that currency.
- The exchange rate is optional and disclosed separately, so a user can get the primary total without entering unrelated currency information.
- The formula is visible, while the longer explanation is optional.
- English, Myanmar and Hindi copy; Myanmar-specific line-height; responsive layout; keyboard focus; reduced-motion, reduced-transparency and forced-colors fallbacks.

## Scope
Preview only. No production behavior, calculation logic, persistence, service worker, dependencies, or native packaging is changed. Chromium screenshots are not physical-device or assistive-technology validation.
