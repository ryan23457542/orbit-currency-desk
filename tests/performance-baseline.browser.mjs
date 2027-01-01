import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = process.env.ORBIT_BASE_URL || "http://127.0.0.1:4173/";
const WARMUPS = 5;
const SAMPLES = 30;
const VIEWPORT = { width: 390, height: 844 };
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  await browser?.close();
});

function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)];
}

function summarize(values) {
  return {
    sampleCount: values.length,
    minMs: Number(Math.min(...values).toFixed(2)),
    medianMs: Number(percentile(values, 0.5).toFixed(2)),
    p75Ms: Number(percentile(values, 0.75).toFixed(2)),
    p95Ms: Number(percentile(values, 0.95).toFixed(2)),
    maxMs: Number(Math.max(...values).toFixed(2))
  };
}

async function openReadyPage(context, language = "en", observeBrowserEntries = false) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  if (observeBrowserEntries) {
    await page.addInitScript(() => {
      window.__orbitBrowserEntries = {
        largestContentfulPaint: [],
        eventTiming: [],
        supportedEntryTypes: typeof PerformanceObserver === "function" ? PerformanceObserver.supportedEntryTypes || [] : []
      };
      if (typeof PerformanceObserver !== "function") return;
      try {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            window.__orbitBrowserEntries.largestContentfulPaint.push({
              startTime: entry.startTime,
              renderTime: entry.renderTime || 0,
              loadTime: entry.loadTime || 0,
              size: entry.size || 0
            });
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
      try {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            window.__orbitBrowserEntries.eventTiming.push({
              name: entry.name,
              startTime: entry.startTime,
              duration: entry.duration,
              processingStart: entry.processingStart,
              processingEnd: entry.processingEnd,
              interactionId: entry.interactionId || 0
            });
          }
        }).observe({ type: "event", buffered: true, durationThreshold: 16 });
      } catch {}
    });
  }
  const started = performance.now();
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator(`[data-language="${language}"]`).click();
  await page.locator("#appShell.ready").waitFor();
  const readyMs = performance.now() - started;
  return { page, errors, readyMs };
}

async function measureInteraction(page, action, readySelector) {
  const started = performance.now();
  await action();
  await page.locator(readySelector).waitFor({ state: "visible" });
  return performance.now() - started;
}

test("collects repeatable app-only browser performance samples", async () => {
  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    commit: process.env.GITHUB_SHA || "local",
    environment: {
      browser: "Chromium",
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      locale: "en",
      timezone: "Asia/Kolkata",
      baseUrl: BASE_URL,
      startupBatches: 3,
      warmupIterationsPerContextProfile: WARMUPS * 3,
      measuredIterationsPerContextProfile: SAMPLES,
      startupContextBatchOrder: ["freshContext,reusedContext", "reusedContext,freshContext", "freshContext,reusedContext"],
      startupContextProfiles: {
        freshContext: "A new isolated browser context for every sample. Each context starts without this test's prior service-worker registration or Cache Storage state. Three batches, each with five warm-ups and ten measured samples.",
        reusedContext: "One browser context is shared within each batch. Service-worker registration and Cache Storage state can persist between samples; app language/onboarding storage keys are cleared. Three batches, each with five warm-ups and ten measured samples."
      },
      startupContextLimitations: "These profiles compare browser-context lifecycle and retained origin state, not HTTP-cache hit versus miss. The production service worker fetches online requests with cache: no-store. Both profiles run in the same browser process and do not represent full browser-process, OS, device, or network cold starts.",
      measurementSemantics: {
        startup: "Node-runner wall-clock from before page.goto() until #appShell.ready is observed; includes navigation, onboarding language selection, Playwright command/transport overhead, and selector waiting.",
        navigation: "Node-runner wall-clock around the Playwright click command and active-screen selector wait; includes automation/transport overhead.",
        calculations: "Node-runner wall-clock around Playwright fill/selectOption commands and result-text wait conditions; includes automation/transport overhead.",
        localeSwitch: "Node-runner wall-clock around Settings toggle/select commands and document-language/settings-screen wait; includes automation/transport overhead.",
        offlineReload: "Node-runner wall-clock around page.reload() and #appShell.ready wait while the browser context is offline; includes automation/transport overhead.",
        interpretation: "These are repeatable Playwright-observed end-to-end lab timings, not isolated browser-main-thread execution times, physical touch-to-paint latency, Event Timing/INP, or real-device measurements."
      },
      note: "CI lab measurements; not field Core Web Vitals or real-device Android measurements.",
      browserEntryDiagnostics: {
        largestContentfulPaint: "One-page lab diagnostic collected by PerformanceObserver before navigation; it is a browser LCP candidate, not a field LCP distribution.",
        eventTiming: "Synthetic Playwright-triggered browser Event Timing entries with the browser's 16 ms duration threshold; these are diagnostic samples, not field INP or physical touch-to-paint measurements."
      }
    },
    metrics: {},
    observations: { longTasks: [], layoutShifts: [] }
  };

  // Alternate context-lifecycle profile order across three batches to reduce fixed order/time drift.
  // Each profile receives five warm-ups and ten measured samples per batch.
  async function collectStartupBatch(reuseContextState, measuredSamples) {
    const samples = [];
    const sharedContext = reuseContextState
      ? await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 })
      : null;
    try {
      for (let index = 0; index < WARMUPS + measuredSamples; index += 1) {
        const context = sharedContext || await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
        try {
          const session = await openReadyPage(context);
          if (index >= WARMUPS) samples.push(session.readyMs);
          if (reuseContextState && index === WARMUPS + measuredSamples - 1) {
            report.navigationTiming = await session.page.evaluate(() => {
              const entry = performance.getEntriesByType("navigation")[0];
              return entry ? {
                responseStartMs: Number(entry.responseStart.toFixed(2)),
                domContentLoadedMs: Number(entry.domContentLoadedEventEnd.toFixed(2)),
                loadEventMs: Number(entry.loadEventEnd.toFixed(2))
              } : null;
            });
          }
          await session.page.evaluate(() => {
            localStorage.removeItem("orbit-language");
            localStorage.removeItem("orbit-onboarded");
          });
          await session.page.close();
        } finally {
          if (!sharedContext) await context.close();
        }
      }
    } finally {
      await sharedContext?.close();
    }
    return samples;
  }

  const startupSamples = { freshContext: [], reusedContext: [] };
  const startupContextBatchOrders = [["freshContext", "reusedContext"], ["reusedContext", "freshContext"], ["freshContext", "reusedContext"]];
  for (const order of startupContextBatchOrders) {
    for (const profile of order) {
      const samples = await collectStartupBatch(profile === "reusedContext", SAMPLES / startupContextBatchOrders.length);
      startupSamples[profile].push(...samples);
    }
  }
  report.metrics.appReadyFreshContext = summarize(startupSamples.freshContext);
  report.metrics.appReadyReusedContext = summarize(startupSamples.reusedContext);

  // Cycle through all three supported runtime locales. The measured
  // transitions cover English→Myanmar, Myanmar→Hindi, and Hindi→English.
  const localeContext = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  let localeSession;
  try {
    localeSession = await openReadyPage(localeContext, "en");
    const localeSwitches = [];
    const transitionSamples = { enToMy: [], myToHi: [], hiToEn: [] };
    const transitionOrder = [
      { from: "en", to: "my", key: "enToMy" },
      { from: "my", to: "hi", key: "myToHi" },
      { from: "hi", to: "en", key: "hiToEn" }
    ];
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const transition = transitionOrder[index % transitionOrder.length];
      const currentLanguage = await localeSession.page.locator("html").getAttribute("lang");
      assert.equal(currentLanguage, transition.from, "locale transition should start in the expected language");
      const started = performance.now();
      await localeSession.page.locator("#languageToggle").click();
      await localeSession.page.locator("#settingsLanguage").selectOption(transition.to);
      await localeSession.page.waitForFunction(language =>
        document.documentElement.lang === language &&
        document.querySelector("#screen-settings")?.classList.contains("active"),
      transition.to);
      const duration = performance.now() - started;
      if (index >= WARMUPS) {
        localeSwitches.push(duration);
        transitionSamples[transition.key].push(duration);
      }
    }
    report.metrics.localeSwitchAcrossLanguages = summarize(localeSwitches);
    report.metrics.localeSwitchTransitions = Object.fromEntries(
      Object.entries(transitionSamples).map(([key, values]) => [key, summarize(values)])
    );
    assert.equal(report.metrics.localeSwitchAcrossLanguages.sampleCount, SAMPLES);
    for (const [key, values] of Object.entries(transitionSamples)) {
      assert.equal(values.length, SAMPLES / transitionOrder.length, `${key} should have ten measured samples`);
    }
    assert.deepEqual(localeSession.errors, [], "locale switching should not emit browser runtime errors");
  } finally {
    await localeContext.close();
  }

  // Measure offline reload only after confirming the production service worker
  // controls the page and its complete declared core shell is cached.
  const offlineContext = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  let offlineSession;
  try {
    offlineSession = await openReadyPage(offlineContext);
    await offlineContext.pages()[0].waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const serviceWorkerState = await offlineContext.pages()[0].evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const cacheNames = await caches.keys();
      const cacheName = cacheNames.find(name => name.startsWith("orbit-currency-desk-"));
      if (!registration.active || !cacheName) {
        throw new Error("active ORBIT service worker and app-shell cache are required");
      }
      const cache = await caches.open(cacheName);
      const cachedUrls = await cache.keys();
      // Keep this inventory aligned with the production CORE_SHELL list in sw.js.
      const requiredPaths = [
        "./", "./index.html", "./styles.css", "./src/onboarding.js", "./src/app.js",
        "./src/platform/browser/service-worker.mjs",
        "./src/features/currency/calculation.mjs", "./src/features/currency/ui.mjs",
        "./src/features/weight/calculation.mjs", "./src/features/weight/ui.mjs",
        "./src/features/history/ui.mjs", "./src/features/trade/calculation.mjs",
        "./src/features/trade/ui.mjs", "./src/features/age/calculation.mjs",
        "./src/features/age/ui.mjs", "./src/features/datetime/ui.mjs",
        "./src/core/local-date.mjs", "./src/features/calendar/date-math.mjs",
        "./src/features/calendar/ui.mjs", "./src/core/format.mjs",
        "./src/core/storage.mjs", "./src/i18n/catalog.mjs",
        "./manifest.webmanifest", "./icons/icon.svg"
      ];
      const missingPaths = requiredPaths.filter(path =>
        !cachedUrls.some(request => request.url === new URL(path, registration.scope).href)
      );
      if (missingPaths.length) {
        throw new Error("required offline cache entries are missing: " + missingPaths.join(", "));
      }
      return {
        controllerPresent: Boolean(navigator.serviceWorker.controller),
        activeState: registration.active.state,
        cacheName,
        cachedRequestCount: cachedUrls.length,
        requiredEntryCount: requiredPaths.length
      };
    });
    await offlineContext.setOffline(true);
    const offlineReloads = [];
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const started = performance.now();
      await offlineSession.page.reload({ waitUntil: "domcontentloaded" });
      await offlineSession.page.locator("#appShell.ready").waitFor();
      const duration = performance.now() - started;
      if (index >= WARMUPS) offlineReloads.push(duration);
    }
    report.metrics.offlineReload = summarize(offlineReloads);
    report.observations.serviceWorker = {
      ...serviceWorkerState,
      networkDisabled: true,
      warmupIterations: WARMUPS,
      measuredIterations: SAMPLES,
      readinessSignal: "#appShell.ready"
    };
    assert.deepEqual(offlineSession.errors, [], "offline reloads should not emit browser runtime errors");
  } finally {
    await offlineContext.close();
  }

  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  const session = await openReadyPage(context, "en", true);
  try {
    const { page } = session;
    await page.evaluate(() => {
      window.__orbitPerformance = { longTasks: [], layoutShifts: [] };
      if (typeof PerformanceObserver === "function") {
        try {
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              window.__orbitPerformance.longTasks.push({ startTime: entry.startTime, duration: entry.duration });
            }
          }).observe({ type: "longtask", buffered: true });
        } catch {}
        try {
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              window.__orbitPerformance.layoutShifts.push({
                startTime: entry.startTime,
                value: entry.value,
                hadRecentInput: entry.hadRecentInput
              });
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch {}
      }
    });

    const navigation = [];
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const duration = await measureInteraction(page,
        () => page.locator('#screen-home [data-go="converter"]').first().click(),
        "#screen-converter.active");
      await page.locator('#appNav [data-go="home"]').click();
      await page.locator("#screen-home.active").waitFor();
      if (index >= WARMUPS) navigation.push(duration);
    }
    report.metrics.homeToCurrencyNavigation = summarize(navigation);

    const currency = [];
    await page.locator('#appNav [data-go="converter"]').click();
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const started = performance.now();
      await page.locator("#amount").fill("100");
      await page.locator("#manualRate").fill("55");
      await page.waitForFunction(() => document.querySelector("#converted")?.textContent.includes("5,500"));
      const duration = performance.now() - started;
      if (index >= WARMUPS) currency.push(duration);
    }
    report.metrics.currencyCalculation = summarize(currency);

    const weight = [];
    await page.locator('#appNav [data-go="weight"]').click();
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const started = performance.now();
      await page.locator("#weightUnit").selectOption("kg");
      await page.locator("#weightCurrency").selectOption("INR");
      await page.locator("#weightUnitPrice").fill("100");
      await page.locator("#weightGrams").fill("2");
      await page.waitForFunction(() => document.querySelector("#weightINR")?.textContent.includes("200"));
      const duration = performance.now() - started;
      if (index >= WARMUPS) weight.push(duration);
    }
    report.metrics.weightCalculation = summarize(weight);

    const trade = [];
    await page.locator('#appNav [data-go="home"]').click();
    await page.locator("#screen-home.active").waitFor();
    await page.locator('#screen-home [data-go="trade"]').first().click();
    for (let index = 0; index < WARMUPS + SAMPLES; index += 1) {
      const started = performance.now();
      await page.locator("#buyRate").fill("100");
      await page.locator("#sellRate").fill("120");
      await page.locator("#tradeAmount").fill("3");
      await page.waitForFunction(() => document.querySelector("#plAmount")?.textContent.includes("60"));
      const duration = performance.now() - started;
      if (index >= WARMUPS) trade.push(duration);
    }
    report.metrics.tradeCalculation = summarize(trade);

    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    report.observations = {
      ...report.observations,
      ...(await page.evaluate(() => ({
        longTasks: window.__orbitPerformance.longTasks,
        layoutShifts: window.__orbitPerformance.layoutShifts,
        cumulativeLayoutShiftWithoutRecentInput: window.__orbitPerformance.layoutShifts
          .filter(entry => !entry.hadRecentInput)
          .reduce((sum, entry) => sum + entry.value, 0),
        browserPerformanceEntries: window.__orbitBrowserEntries || {
          largestContentfulPaint: [],
          eventTiming: [],
          supportedEntryTypes: []
        }
      })))
    };
    assert.deepEqual(session.errors, [], "browser runtime should not emit page errors");
  } finally {
    await context.close();
  }

  await mkdir("artifacts/performance", { recursive: true });
  await writeFile("artifacts/performance/browser-baseline.json", `${JSON.stringify(report, null, 2)}\n`);
  assert.equal(report.metrics.appReadyFreshContext.sampleCount, SAMPLES);
  assert.equal(report.metrics.appReadyReusedContext.sampleCount, SAMPLES);
  assert.equal(report.metrics.localeSwitchAcrossLanguages.sampleCount, SAMPLES);
  assert.equal(report.metrics.offlineReload.sampleCount, SAMPLES);
  assert.equal(report.metrics.homeToCurrencyNavigation.sampleCount, SAMPLES);
  assert.equal(report.metrics.currencyCalculation.sampleCount, SAMPLES);
  assert.equal(report.metrics.weightCalculation.sampleCount, SAMPLES);
  assert.equal(report.metrics.tradeCalculation.sampleCount, SAMPLES);
  assert.ok(Array.isArray(report.observations.browserPerformanceEntries.largestContentfulPaint));
  assert.ok(Array.isArray(report.observations.browserPerformanceEntries.eventTiming));
  assert.ok(Array.isArray(report.observations.browserPerformanceEntries.supportedEntryTypes));
});
