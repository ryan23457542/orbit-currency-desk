# ORBIT Buy & Sell — Screen Preview

An isolated, dependency-free UI design study. It does not import production code, storage, rate services, or navigation.

## Interaction
- Shows a clearly labeled illustrative INR → MMK pair.
- Enter buy rate, sell rate, and base-currency amount.
- Updates estimated profit/loss, per-unit spread, percentage against buy price, and visible formula immediately.
- Negative results are presented as losses; equal rates produce zero.
- Invalid or incomplete values are identified without hiding the editable inputs.
- Includes English, Myanmar, and Hindi copy.

## Calculation
The preview mirrors the production trade calculation: spread = sell rate − buy rate; estimated profit/loss = spread × quantity; percentage = spread ÷ buy rate × 100. Example: buy 70, sell 75, amount 100 INR gives +500 MMK, +5 MMK per INR, and +7.14%.

Fees and taxes are excluded. The result is an estimate, not an executed trade or guaranteed outcome. Pair values are illustrative, not live rates.

## Scope
Preview only. No production behavior, calculation, persistence, service worker, dependencies, or native packaging is changed. Chromium browser checks are not physical-device or assistive-technology validation.