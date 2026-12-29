# ORBIT Currency Desk

> **Why ORBIT exists:** to make everyday cross-border money and price calculations clearer for ordinary people who depend on daily trade between Myanmar and Moreh, while gently building practical digital and language confidence. Read the [Founder’s Mission & Community Goal](docs/PRODUCT_MISSION.md) for the project’s purpose, intended users, principles, and long-term direction.

An offline-first everyday utility app for currency, weight and trade calculations, age, calendar dates, and a local clock. Manual rates power calculations; external market references remain separate.

## Product direction and design standards

- [Founder’s Mission & Community Goal](docs/PRODUCT_MISSION.md) — who ORBIT serves and why it exists.
- [Everyday Utility Product Roadmap](docs/PRODUCT_ROADMAP.md) — priorities for time, date, age, and later everyday tools.
- [Human-Centered UX, Visual Design & Accessibility Standard](docs/UX_DESIGN_STANDARD.md) — evidence-informed rules for cognitive load, color, typography, layout, motion, accessibility, privacy, and usability testing.
- [Psychology-Informed Product & Experience Framework](docs/PSYCHOLOGY_INFORMED_PRODUCT_FRAMEWORK.md) — how motivation, cognitive load, self-efficacy, contextual learning, character behavior, tone, visual design, engineering, and ethical safeguards connect across ORBIT.
- [Defined Feature Scope & UX Research Brief](docs/PRODUCT_SCOPE_AND_UX_RESEARCH_BRIEF.md) — the six agreed tools grouped into Money & Trade, Personal & Dates, and Time, plus the app-wide UX audit and validation plan.

## Features

- 30 currencies, including Indian Rupee (INR), with country/region flag emoji labels.
- Manual-first multi-currency conversion; generic official/reference FX feed is intentionally not used as a substitute for local market quotes.
- USD/MMK comparison panel with ETCurrency embedded widget and an Exchange Myanmar source status/link.
- Exchange Myanmar automatic data integration is pending an authorized public feed or provider-approved access. The dashboard does not invent or scrape its quotes.
- Last successfully downloaded rates are saved locally and can be reused offline.
- Manual rate override for locally observed bank, money-changer, or personal rates.
- Buy/sell profit and loss estimate, before fees and taxes.
- Saved rate history in browser/device Local Storage.
- CSV export for backups.
- Installable Progressive Web App (PWA) with a commit-versioned offline app shell and automatic browser-tab update checks.
- Android app wrapper using Capacitor, with a GitHub Actions workflow that builds one universal debug APK.

## Web update behavior

Every successful GitHub Pages deployment stamps the service worker with that commit SHA. Open browser tabs check for a new worker every 30 seconds while visible and immediately when returning to the foreground. When the new worker is installed and takes control, an already-controlled tab reloads automatically so it displays the deployed version. Online requests bypass the browser HTTP cache; offline requests continue to use the local app cache. A deployment must finish before devices can receive it, and backgrounded mobile browsers may defer checks until they become active.

## Offline behavior

Open the app once while online so the app shell can be cached. Manual rates and saved history are stored locally. After that:
- The app interface, manual conversion, weight and profit/loss calculations, age calculator, calendar/date tools, local clock, saved history, and CSV export work offline.
- Live market-source comparison is displayed separately from the manual converter. ETCurrency is embedded as a third-party informational widget; Exchange Myanmar remains marked unavailable until an authorized data feed is confirmed.
- ORBIT does not currently connect a first-party live FX feed to the converter. Enter the rate you want to use; external market information remains separate and requires internet.

## Run locally

Serve this directory from a local HTTP server (service workers do not work from ordinary `file://` URLs):

```bash
python -m http.server 8000
```

Open http://localhost:8000.

## Android APK

The repository includes `capacitor.config.ts` and an Android build workflow.

1. Push changes to `main` or manually run **Actions → Build Android Universal APK → Run workflow**.
2. Open the completed workflow run.
3. Download the artifact named **ORBIT-Currency-Desk-Universal-APK**.
4. Extract and install `app-debug.apk` on Android. It is a universal debug APK intended for testing and direct installation, not a Play Store release.

The generated APK uses the Android Gradle project's default ABI packaging (one APK, rather than separate ABI APKs). Device compatibility still depends on Android version and CPU ABI support in included native libraries.

## Install as a PWA

Open the deployed HTTPS site in a supported browser and choose **Install app** or **Add to Home screen**.

## Data and privacy

Manual rates, cached live rates, and rate history stay on the current device/browser. They are not synchronized between devices. Use **Export CSV** to back up history. Clearing app/browser data may remove locally stored information.

ETCurrency rates are indicative aggregated market observations and may reflect P2P / USDT data rather than physical USD cash quotes. Its widget documentation states hourly refresh and requires visible attribution. Exchange Myanmar data is not automatically imported until a provider-approved feed is available. Never treat differing cash and USDT channels as directly interchangeable. The dashboard is informational only and does not execute trades.

## Current scope

This is a client-side utility. It does not execute currency trades or hold funds.
