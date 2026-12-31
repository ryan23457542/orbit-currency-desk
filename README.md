# ORBIT Currency Desk

> **Why ORBIT exists:** to make everyday cross-border money and price calculations clearer for ordinary people who depend on daily trade between Myanmar and Moreh—and to help people build understanding and practical independence through ordinary use. **We don't build dependency. We build understanding.** Read the [Founder’s Mission & Community Goal](docs/PRODUCT_MISSION.md) for the project’s purpose, intended users, principles, and long-term direction.

An offline-first everyday utility app for currency, weight and trade calculations, age, calendar dates, and a local clock. Manual rates power calculations; external market references remain separate.

## Product direction and design standards

- [Low-cost cloud GPU and phone-based SAM2 review workflow](docs/CLOUD_GPU_SAM2_WORKFLOW.md) — on-demand inference, protected phone access, provenance-checked review bundles, and explicit human-approval gates.
- [Foundational Human Purpose & Engineering Guardrails](docs/FOUNDATIONAL_HUMAN_PURPOSE_AND_ENGINEERING_GUARDRAILS.md) — the founder-designated human-purpose source and mandatory implementation, review, testing, and release requirements. The original [verbatim conversation record](docs/conversation-records/2026-12-30-formula-and-human-understanding.txt) is preserved as the foundational source.

- [Whole-Product Philosophy & Mobile Preview Standard](docs/PRODUCT_PHILOSOPHY_AND_MOBILE_PREVIEW_STANDARD.md) — the governing Help → Teach → Empower philosophy, psychology-informed engineering, evidence discipline, mobile-app-first web preview, and native-app transition gate.

- [Founder’s Mission & Community Goal](docs/PRODUCT_MISSION.md) — who ORBIT serves and why it exists.
- [Everyday Utility Product Roadmap](docs/PRODUCT_ROADMAP.md) — priorities for time, date, age, and later everyday tools.
- [Human-Centered UX, Visual Design & Accessibility Standard](docs/UX_DESIGN_STANDARD.md) — evidence-informed rules for cognitive load, color, typography, layout, motion, accessibility, privacy, and usability testing.
- [Living Character Companion — Milestone 1](docs/CHARACTER_LIVING_COMPANION_MILESTONE_1.md) — the first lightweight motion layer, interaction states, accessibility, and staged path toward richer character animation.
- [Character System Architecture](docs/CHARACTER_SYSTEM_ARCHITECTURE.md) — independent character domains, shared contracts, behavior/emotional-state boundaries, and browser/Android adapter separation.
- [Psychology-Informed Product & Experience Framework](docs/PSYCHOLOGY_INFORMED_PRODUCT_FRAMEWORK.md) — how motivation, cognitive load, self-efficacy, contextual learning, character behavior, tone, visual design, engineering, and ethical safeguards connect across ORBIT.
- [Defined Feature Scope & UX Research Brief](docs/PRODUCT_SCOPE_AND_UX_RESEARCH_BRIEF.md) — the six agreed tools grouped into Money & Trade, Personal & Dates, and Time, plus the app-wide UX audit and validation plan.
- [Evidence-First Engineering & Debugging Standard](docs/ENGINEERING_DEBUGGING_STANDARD.md) — investigate root causes and search authoritative sources before changing code; then add regression coverage and verify the fix.

## Features

- 30 currencies, including Indian Rupee (INR), with country/region flag emoji labels.
- Manual-first multi-currency conversion; generic official/reference FX feed is intentionally not used as a substitute for local market quotes.
- USD/MMK comparison panel with ETCurrency embedded widget and an Exchange Myanmar source status/link.
- Exchange Myanmar automatic data integration is pending an authorized public feed or provider-approved access. The dashboard does not invent or scrape its quotes.
- Manual rate override for locally observed bank, money-changer, or personal rates.
- Buy/sell profit and loss estimate, before fees and taxes.
- Saved rate history in browser/device Local Storage.
- CSV export for backups.
- Installable Progressive Web App (PWA) with a commit-versioned offline app shell and automatic browser-tab update checks.
- A Capacitor configuration is present for possible future native packaging; native Android builds and releases are deferred while the web/PWA experience is being completed and validated.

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

## Native Android app

Native Android packaging is intentionally deferred. The current development and validation priority is the web/PWA experience. Do not trigger Android build workflows or produce APKs unless the founder has first confirmed that the web/PWA version is satisfactory and explicitly authorized native app builds.

## Install as a PWA

Open the deployed HTTPS site in a supported browser and choose **Install app** or **Add to Home screen**.

## Data and privacy

Manual rates and saved rate history stay on the current device/browser. They are not synchronized between devices. Use **Export CSV** to back up history. Clearing app/browser data may remove locally stored information.

ETCurrency rates are indicative aggregated market observations and may reflect P2P / USDT data rather than physical USD cash quotes. Its widget documentation states hourly refresh and requires visible attribution. Exchange Myanmar data is not automatically imported until a provider-approved feed is available. Never treat differing cash and USDT channels as directly interchangeable. The dashboard is informational only and does not execute trades.

## Current scope

This is a client-side utility. It does not execute currency trades or hold funds.
