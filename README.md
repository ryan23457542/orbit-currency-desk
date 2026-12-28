# ORBIT Currency Desk

A personal multi-currency calculator with live reference rates and manual rate entry.

## Features

- Multi-currency conversion for 30 common currencies.
- Live reference rates from the public [open.er-api.com](https://open.er-api.com/) endpoint.
- Manual rate override for locally observed bank, money-changer, or personal rates.
- Buy/sell profit and loss estimate, before fees and taxes.
- Saved rate history in browser Local Storage.
- CSV export for backups.
- Installable Progressive Web App (PWA) with an offline app shell.

## Run locally

Serve this directory from a local HTTP server (service workers do not work from ordinary `file://` URLs):

```bash
python -m http.server 8000
```

Open http://localhost:8000.

## Deploy with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for the Pages deployment to finish. The site URL will appear on that settings page.

The app is static; no backend, account, or API key is required.

## Install on a phone

Open the deployed HTTPS site in a supported browser and choose **Install app** or **Add to Home screen** from the browser menu.

## Data and privacy

Manual rates and rate history stay in the current browser's Local Storage. They are not synchronized between devices. Use **Export CSV** to back up history. Clearing browser site data may remove locally stored information.

Live rates are indicative reference rates, not guaranteed bank or money-changer execution quotes. Availability and refresh frequency depend on the upstream provider and internet access. Compare actual fees, spreads, and settlement terms before exchanging money.

## Current scope

This release is a client-side personal utility. It does not execute currency trades, hold funds, or provide financial advice.
