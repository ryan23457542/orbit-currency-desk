import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { convertByManualRate } from "../src/features/currency/calculation.mjs";
import { calculateWeightTotal } from "../src/features/weight/calculation.mjs";
import { calculateProfitLoss } from "../src/features/trade/calculation.mjs";
import { calculateAgeParts } from "../src/features/age/calculation.mjs";
import { parseCalendarDate, calculateDateDifferenceDays } from "../src/features/calendar/date-math.mjs";
import { I18N } from "../src/i18n/catalog.mjs";
import { formatNumber, formatAmountWords } from "../src/core/format.mjs";
import { readStoredJson, writeStoredJson, readStoredValue, writeStoredValue } from "../src/core/storage.mjs";
import { initializeAgeFeature } from "../src/features/age/ui.mjs";
import { localDateInputValue } from "../src/core/local-date.mjs";
import { readHistory, writeHistory, csvSafeCell } from "../src/features/history/ui.mjs";
import { initializeCurrencyFeature, applyCurrencyAmountPrompt } from "../src/features/currency/ui.mjs";

const markup = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appRuntime = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const serviceWorkerRuntime = readFileSync(new URL("../src/platform/browser/service-worker.mjs", import.meta.url), "utf8");
const calendarFeature = readFileSync(new URL("../src/features/calendar/ui.mjs", import.meta.url), "utf8");
const tradeFeatureSource = readFileSync(new URL("../src/features/trade/ui.mjs", import.meta.url), "utf8");
const weightFeatureSource = readFileSync(new URL("../src/features/weight/ui.mjs", import.meta.url), "utf8");
const historyFeatureSource = readFileSync(new URL("../src/features/history/ui.mjs", import.meta.url), "utf8");
const currencyFeatureSource = readFileSync(new URL("../src/features/currency/ui.mjs", import.meta.url), "utf8");
const onboardingRuntime = readFileSync(new URL("../src/onboarding.js", import.meta.url), "utf8");
const html = markup + "\n" + appRuntime;
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const expectedScreens = [
  "screen-home", "screen-converter", "screen-weight", "screen-trade",
  "screen-age", "screen-datetime", "screen-calendar", "screen-market", "screen-history", "screen-settings"
];

test("all primary screens exist exactly once and are top-level siblings", () => {
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML contains duplicate IDs");
  for (const id of expectedScreens) {
    assert.equal(ids.filter((value) => value === id).length, 1, "Missing or duplicated screen: " + id);
  }

  const stack = [];
  const screenParents = new Map();
  for (const match of markup.matchAll(/<\/?section\b[^>]*>/gi)) {
    const token = match[0];
    if (token.startsWith("</")) {
      assert.ok(stack.length, "Unexpected closing section tag");
      stack.pop();
      continue;
    }
    const id = token.match(/\bid="([^"]+)"/)?.[1] ?? null;
    const classes = token.match(/\bclass="([^"]+)"/)?.[1]?.split(/\s+/) ?? [];
    if (classes.includes("screen")) screenParents.set(id, stack.findLast((item) => item.isScreen)?.id ?? null);
    stack.push({ id, isScreen: classes.includes("screen") });
  }
  assert.equal(stack.length, 0, "Unclosed section tag");
  for (const id of expectedScreens) assert.equal(screenParents.get(id), null, id + " is nested inside another screen");
});

test("every navigation target points to an existing screen", () => {
  const targets = [...markup.matchAll(/data-go="([^"]+)"/g)].map((m) => m[1]);
  for (const target of targets) assert.ok(html.includes('id="screen-' + target + '"'), "Missing screen for nav target: " + target);
});

test("external runtime scripts load in order and parse without syntax errors", () => {
  assert.deepEqual([...markup.matchAll(/<script(?:\s+type="module")?\s+src="([^"]+)"\s*>/gi)].map((match) => match[1]), ["./src/onboarding.js", "./src/app.js"]);
  assert.match(markup, /<script type="module" src="\.\/src\/app\.js"><\/script>/);
  assert.doesNotThrow(() => new Function(onboardingRuntime), "Onboarding runtime has a syntax error");
  assert.doesNotThrow(() => execFileSync("node", ["--input-type=module", "--check"], { input: appRuntime }), "Application module has a syntax error");
});

test("service worker parses without syntax errors", () => {
  assert.doesNotThrow(() => new Function(serviceWorker));
});

test("manual conversion multiplies forward and divides in reverse", () => {
  assert.equal(convertByManualRate(100, "INR", "MMK", "INR", "MMK", 55), 5500);
  assert.equal(convertByManualRate(5500, "MMK", "INR", "INR", "MMK", 55), 100);
  assert.equal(convertByManualRate(100, "USD", "MMK", "INR", "MMK", 55), null);
  assert.equal(convertByManualRate(100, "INR", "MMK", "INR", "MMK", 0), null);
});

test("profit and loss uses quote-currency spread and rejects blank quantity", () => {
  assert.deepEqual(calculateProfitLoss(55, 56, 100), { profit: 100, percent: 100 / 55, spread: 1 });
  const loss = calculateProfitLoss(56, 55, 100);
  assert.equal(loss.profit, -100);
  assert.equal(loss.spread, -1);
  assert.ok(Math.abs(loss.percent - (-100 / 56)) < 1e-12);
  assert.equal(calculateProfitLoss(55, 56, ""), null);
  const reversed = calculateProfitLoss(1 / 56, 1 / 55, 100);
  assert.ok(Math.abs(reversed.profit - (100 / 3080)) < 1e-12);
  assert.ok(Math.abs(reversed.percent - (100 / 55)) < 1e-12);
});

test("Myanmar amount words are only produced in Myanmar language mode", () => {
  assert.equal(formatAmountWords(1000, "MMK", "my"), "တစ်ထောင်ကျပ်");
  assert.equal(formatAmountWords(1000, "MMK", "en"), "");
  assert.equal(formatAmountWords(1000, "USD", "en"), "");
});

test("every visible translation key exists in English and Myanmar", () => {
  const dictionary = I18N;
  const keys = [
    ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-i18n-placeholder="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-i18n-aria="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\btr\("([^"]+)"\)/g)].map((m) => m[1])
  ];
  for (const language of ["en", "my", "hi"]) {
    for (const key of keys) assert.ok(dictionary[language]?.[key], "Missing " + language + " translation: " + key);
  }
});

test("onboarding uses one delegated handler without forcing a screen visible", () => {
  assert.equal([...html.matchAll(/data-language="/g)].length, 3);
  assert.doesNotMatch(html, /onclick="orbitPickLanguage/);
  assert.doesNotMatch(html, /screen-home[^>]*style=/);
});

test("language shortcut is wired and the PWA caches its stylesheet", () => {
  assert.match(html, /\$\("languageToggle"\)\.onclick=/);
  assert.match(html, /href="\.\/*styles\.css"/);
  assert.match(serviceWorker, /"\.\/styles\.css"/);
  assert.doesNotMatch(html, /<style>/i, "The old conflicting inline style stack remains");
  assert.doesNotMatch(html, /\sstyle="/i, "Inline layout styles should stay in the shared stylesheet");
  const markupOnly = markup.slice(0, markup.indexOf("<script src="));
  assert.doesNotMatch(markup, /\\n/, "Markup should not contain escaped newline text");
});


test("saved history ignores malformed, incomplete and non-positive records", () => {
  const entries = [
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: 55, source: "Manual" },
    { date: "not-a-date", from: "INR", to: "MMK", rate: 55 },
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: 0 },
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: " " },
    { date: "2026-12-29T10:00:00.000Z", from: 12, to: "MMK", rate: 55 },
    ["unexpected", "array"]
  ];
  const storage = { getItem: () => JSON.stringify(entries) };
  assert.deepEqual(readHistory(() => storage), [entries[0]]);
  assert.deepEqual(readHistory(() => ({ getItem: () => "{" })), []);
  assert.deepEqual(readHistory(() => ({ getItem: () => null })), []);
});

test("CSV history export escapes formulas and preserves CSV quoting", () => {
  assert.equal(csvSafeCell("=1+1"), "\"'=1+1\"");
  assert.equal(csvSafeCell("  @SUM(A1:A2)"), "\"'  @SUM(A1:A2)\"");
  assert.equal(csvSafeCell("hello, \"ORBIT\""), "\"hello, \"\"ORBIT\"\"\"");
  assert.equal(csvSafeCell("INR"), "\"INR\"");
});

test("history delete and clear retain visible records when storage writes fail", () => {
  assert.match(historyFeatureSource, /function handleDelete\(event\)/);
  assert.match(historyFeatureSource, /if \(!writeHistory\(history, getStorage\)\)/);
  assert.match(historyFeatureSource, /if \(!writeHistory\(\[\], getStorage\)\)/);
  assert.match(historyFeatureSource, /historyStorageError/);
  assert.match(historyFeatureSource, /addEventListener\("click", handleDelete\)/);
});

test("saved history is rendered with text nodes, not persisted HTML", () => {
  const start = historyFeatureSource.indexOf("function render()");
  const end = historyFeatureSource.indexOf("\n  function addRate", start);
  assert.ok(start >= 0 && end > start, "History renderer not found");
  const renderer = historyFeatureSource.slice(start, end);
  assert.match(renderer, /createElement\("td"\)/);
  assert.match(renderer, /textContent\s*=/);
  assert.doesNotMatch(renderer, /\.innerHTML\s*=/);
});

test("age feature uses the device-local date for initial value, Today and reset", () => {
  const fixedLocalDate = new Date(2026, 11, 29, 23, 45);
  const getLocalDateInputValue = () => localDateInputValue(fixedLocalDate);
  assert.equal(getLocalDateInputValue(), "2026-12-29");

  const node = () => ({ value: "", textContent: "", listeners: {}, addEventListener(type, callback) { this.listeners[type] = callback; } });
  const nodes = {
    ageBirth: node(),
    ageAsOf: node(),
    ageOutput: node(),
    ageStatus: node(),
    ageToday: { onclick: null },
    ageReset: { onclick: null }
  };
  const refreshAge = initializeAgeFeature({
    getElement: (id) => nodes[id],
    translate: (key) => key,
    getLanguage: () => "en",
    getLocalDateInputValue
  });

  assert.equal(nodes.ageAsOf.value, "2026-12-29");
  nodes.ageBirth.value = "2000-01-01";
  nodes.ageBirth.listeners.input();
  assert.match(nodes.ageOutput.textContent, /years/);
  nodes.ageToday.onclick();
  assert.equal(nodes.ageAsOf.value, "2026-12-29");
  nodes.ageReset.onclick();
  assert.equal(nodes.ageBirth.value, "");
  assert.equal(nodes.ageAsOf.value, "2026-12-29");
  assert.equal(nodes.ageStatus.textContent, "ageInvalid");
  assert.equal(typeof refreshAge, "function");
});

test("age calculator handles month boundaries and rejects future birth dates", () => {
  assert.deepEqual(calculateAgeParts("2000-01-31", "2000-03-01"), { years: 0, months: 1, days: 1 });
  assert.deepEqual(calculateAgeParts("2024-02-28", "2024-03-01"), { years: 0, months: 0, days: 2 });
  assert.deepEqual(calculateAgeParts("2024-02-29", "2025-02-28"), { years: 1, months: 0, days: 0 });
  assert.deepEqual(calculateAgeParts("2024-02-29", "2025-03-01"), { years: 1, months: 0, days: 1 });
  assert.equal(calculateAgeParts("2026-12-30", "2026-12-29"), null);
  assert.equal(calculateAgeParts("", "2026-12-29"), null);
  for (const invalidDate of ["2023-02-29", "2023-02-30", "2024-02-30", "2023-04-31", "2023-13-01", "2023-00-10", "2023-1-01", "2023-01-01junk"]) {
    assert.equal(calculateAgeParts(invalidDate, "2024-01-01"), null, "invalid birth date: " + invalidDate);
    assert.equal(calculateAgeParts("2000-01-01", invalidDate), null, "invalid as-of date: " + invalidDate);
  }
  assert.deepEqual(calculateAgeParts("2024-02-29", "2025-02-28"), { years: 1, months: 0, days: 0 });
});

test("calendar date difference counts date-only days in either direction and validates leap dates", () => {
  assert.ok(parseCalendarDate("2024-02-29") instanceof Date);
  assert.equal(parseCalendarDate("2023-02-29"), null);
  assert.equal(calculateDateDifferenceDays("2024-02-28", "2024-03-01"), 2);
  assert.equal(calculateDateDifferenceDays("2024-03-01", "2024-02-28"), 2);
  assert.equal(calculateDateDifferenceDays("2024-02-29", "2024-03-01"), 1);
  assert.equal(calculateDateDifferenceDays("2023-02-29", "2023-03-01"), null);
  assert.equal(calculateDateDifferenceDays("", "2024-03-01"), null);
});

test("calendar screen, month navigation, and offline date tool are present",()=>{
 assert.match(html,/id="screen-calendar"/);
 assert.match(html,/id="calendarPrev"/);
 assert.match(html,/id="calendarNext"/);
 assert.match(html,/class="calendar-table" role="table" aria-labelledby="calendarTitle"/);
 assert.match(html,/id="calendarTitle"/);
 assert.match(html,/role="rowgroup"/);
 assert.match(calendarFeature,/setAttribute\("role",\s*"columnheader"\)/);
 assert.match(calendarFeature,/setAttribute\("role",\s*"row"\)/);
 assert.match(calendarFeature,/setAttribute\("role",\s*"cell"\)/);
 assert.doesNotMatch(html,/id="calendarDays" role="grid"/);
 assert.match(calendarFeature,/function renderCalendar\(\)/);
 assert.match(calendarFeature,/function refreshCalendarDifference\(\)/);
 assert.match(html,/data-go="calendar"/);
});
test("local history and weight settings use the shared storage boundary", () => {
  assert.match(historyFeatureSource, /readStoredJson\(HISTORY_KEY, \[\], storage\)/);
  assert.match(historyFeatureSource, /writeStoredJson\(HISTORY_KEY, Array\.isArray\(entries\) \? entries : \[\], storage\)/);
  assert.match(weightFeatureSource, /function saveSettings\(\)[\s\S]*?writeStoredJson\(WEIGHT_SETTINGS_KEY/);
  const storage = { values: new Map(), getItem(key) { return this.values.get(key) ?? null; }, setItem(key, value) { this.values.set(key, String(value)); } };
  assert.deepEqual(readStoredJson("missing", [], () => storage), []);
  writeStoredJson("settings", { unit: "kg" }, () => storage);
  assert.deepEqual(readStoredJson("settings", {}, () => storage), { unit: "kg" });
  assert.equal(readStoredValue("settings", () => storage), "{\"unit\":\"kg\"}");
  writeStoredValue("language", "my", () => storage);
  assert.equal(readStoredValue("language", () => storage), "my");
  assert.throws(() => readStoredJson("bad", {}, () => ({ getItem: () => "{" })));
  assert.throws(() => writeStoredValue("blocked", "x", () => ({ setItem() { throw new Error("blocked"); } })));
  assert.equal(writeHistory([{ date: "2026-12-29", from: "INR", to: "MMK", rate: 55 }], () => storage), true);
  assert.equal(readHistory(() => storage).length, 1);
  assert.equal(writeHistory([], () => ({ setItem() { throw new Error("blocked"); } })), false);
});

test("service worker caches all first-party modules and only removes ORBIT caches", () => {
  for (const path of ["./src/features/currency/calculation.mjs", "./src/features/weight/calculation.mjs", "./src/features/trade/calculation.mjs", "./src/features/age/calculation.mjs", "./src/features/calendar/date-math.mjs", "./src/features/calendar/ui.mjs", "./src/features/age/ui.mjs", "./src/features/datetime/ui.mjs", "./src/features/trade/ui.mjs", "./src/features/weight/ui.mjs", "./src/core/local-date.mjs", "./src/core/format.mjs", "./src/core/storage.mjs", "./src/i18n/catalog.mjs"]) assert.ok(serviceWorker.includes(path), "offline shell missing " + path);
  assert.match(serviceWorker, /key\.startsWith\("orbit-currency-desk-"\)/);
  assert.match(serviceWorker, /url\.origin!==APP_SCOPE\.origin\|\|!url\.pathname\.startsWith\(APP_SCOPE\.pathname\)/);
  assert.match(serviceWorker, /request\.mode==="navigate"/);
  assert.match(serviceWorker, /__ORBIT_BUILD_ID__/);
  assert.ok(serviceWorker.includes('orbit-currency-desk-"+BUILD_ID'));
  assert.ok(serviceWorker.includes('fetch(request,{cache:"no-store"})'));
});



test("CSV export neutralizes spreadsheet formulas in untrusted text cells", () => {
  assert.equal(csvSafeCell("=1+1"), "\"'=1+1\"");
  assert.equal(csvSafeCell("  +SUM(A1:A2)"), "\"'  +SUM(A1:A2)\"");
  assert.equal(csvSafeCell("@HYPERLINK(\"https://example.com\")"), "\"'@HYPERLINK(\"\"https://example.com\"\")\"");
  assert.equal(csvSafeCell("INR"), "\"INR\"");
  assert.equal(csvSafeCell(-55), "\"-55\"");
});
test("CSV export delays object URL revocation after triggering download", () => {
  assert.match(historyFeatureSource, /windowRef\.setTimeout\(\s*\(\)\s*=>\s*windowRef\.URL\.revokeObjectURL\(url\),\s*1000\)/);
});


test("currency picker feature preserves dialog semantics and keyboard focus", () => {
  assert.match(markup, /id="currencyPicker" aria-hidden="true" role="dialog" aria-modal="true"/);
  assert.match(markup, /id="fromPicker" aria-haspopup="dialog" aria-expanded="false"/);
  assert.match(markup, /id="toPicker" aria-haspopup="dialog" aria-expanded="false"/);
  assert.match(appRuntime, /initializeCurrencyFeature/);
  assert.match(currencyFeatureSource, /pickerReturnFocus = \$\(side \+ "Picker"\)/);
  assert.match(currencyFeatureSource, /pickerReturnFocus\.focus\(\)/);
  assert.match(currencyFeatureSource, /event\.key === "Escape"[\s\S]*?closeCurrencyPicker\(\)/);
  assert.match(currencyFeatureSource, /event\.shiftKey && documentRef\.activeElement === first/);
  assert.match(currencyFeatureSource, /!event\.shiftKey && documentRef\.activeElement === last/);
  assert.ok(currencyFeatureSource.indexOf('$("to").value = "MMK"') < currencyFeatureSource.indexOf('activePair = { from: $("from").value, to: $("to").value }'));
});;

test("production Pages deployment waits for successful main CI and stamps the verified commit", () => {
  const workflow = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_run:/);
  assert.match(workflow, /branches: \[main\]/);
  assert.match(workflow, /github\.event\.workflow_run\.conclusion == 'success'/);
  assert.match(workflow, /github\.event\.workflow_run\.event == 'push'/);
  assert.match(workflow, /ref: \$\{\{ github\.event\.workflow_run\.head_sha \}\}/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /include-hidden-files: true/);
  assert.match(workflow, /actions\/configure-pages@[0-9a-f]{40} # v6\.0\.0/);
  assert.match(workflow, /actions\/upload-pages-artifact@[0-9a-f]{40} # v5\.0\.1/);
  assert.match(workflow, /Stamp the service worker with this commit and assemble site/);
  assert.match(workflow, /bash scripts\/build-site\.sh _site/);
  assert.match(workflow, /path: _site/);
  assert.doesNotMatch(workflow, /path: \./);
  assert.doesNotMatch(workflow, /cp -R (docs|tests|tools)/);
  assert.match(workflow, /pages: read/);
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
  assert.match(workflow, /actions: read/);
  assert.doesNotMatch(workflow, /workflow_dispatch:/);
  assert.match(workflow, /Stamp the service worker with this commit/);
  const stagingScript = readFileSync(new URL("../scripts/build-site.sh", import.meta.url), "utf8");
  assert.match(stagingScript, /__ORBIT_BUILD_ID__/);
  assert.match(stagingScript, /ORBIT_BUILD_ID/);
  assert.match(workflow, /GITHUB_SHA/);
});

test("open browser tabs check for updates and reload when a new worker takes control", () => {
  assert.match(appRuntime, /registerServiceWorker\(\)/);
  assert.match(serviceWorkerRuntime, /navigatorRef\.serviceWorker\.register\("\.\/sw\.js", \{ updateViaCache: "none" \}\)/);
  assert.match(serviceWorkerRuntime, /windowRef\.setInterval/);
  assert.match(serviceWorkerRuntime, /checkForUpdate\(\)/);
  assert.match(serviceWorkerRuntime, /documentRef\.addEventListener\("visibilitychange"/);
  assert.match(serviceWorkerRuntime, /navigatorRef\.serviceWorker\.addEventListener\("controllerchange"/);
  assert.match(serviceWorkerRuntime, /windowRef\.location\.reload\(\)/);
});


test("calculator inputs start blank and do not restore previous amounts", () => {
  assert.match(html, /id="amount" type="number" min="0" step="any" placeholder="Amount to convert" data-i18n-placeholder="amountPlaceholder"/);
  assert.match(html, /id="tradeAmount" type="number" min="0" step="any" placeholder=/);
  assert.doesNotMatch(html, /id="amount"[^>]*value=/);
  assert.doesNotMatch(html, /id="tradeAmount"[^>]*value=/);
  assert.match(weightFeatureSource, /function loadSettings\(\)[\s\S]*?weightUnitPrice[\s\S]*?weightGrams/);
  const loadStart = weightFeatureSource.indexOf("function loadSettings()");
  const loadEnd = weightFeatureSource.indexOf("\n  function saveSettings()", loadStart);
  assert.ok(loadStart >= 0 && loadEnd > loadStart, "Weight settings loader not found");
  assert.match(weightFeatureSource.slice(loadStart, loadEnd), /saved\.rate/);
  assert.doesNotMatch(weightFeatureSource.slice(loadStart, loadEnd), /saved\.(?:price|grams)/);
  assert.match(weightFeatureSource, /function saveSettings\(\)[\s\S]*?writeStoredJson\(WEIGHT_SETTINGS_KEY/);
});

test("weight calculator restores only its saved quote currency and manual rate", () => {
  const start = weightFeatureSource.indexOf("function loadSettings()");
  const end = weightFeatureSource.indexOf("\n  function saveSettings()", start);
  assert.ok(start >= 0 && end > start, "Weight settings loader not found");
  const loader = weightFeatureSource.slice(start, end);
  assert.match(loader, /saved\.currency === "INR" \|\| saved\.currency === "MMK"/);
  assert.ok(loader.includes("saved.rate"));
  assert.match(loader, /\$\("weightUnitPrice"\)\.value = ""/);
  assert.match(loader, /\$\("weightGrams"\)\.value = ""/);
});

test("calculator fields recalculate on every input edit", () => {
  assert.match(currencyFeatureSource, /\["amount", "manualRate"\]\.forEach/);
  assert.match(currencyFeatureSource, /addEventListener\("input", calculate\)/);
  assert.match(weightFeatureSource, /\["weightUnitPrice", "weightGrams", "weightManualRate"\]\.forEach/);
  assert.match(weightFeatureSource, /addEventListener\("input", \(\) =>/);
  assert.match(tradeFeatureSource, /\["buyRate", "sellRate", "tradeAmount"\]\.forEach/);
  assert.match(tradeFeatureSource, /addEventListener\("input", calculate\)/);
});

test("calculator event ownership prevents unrelated tools from recalculating weight", () => {
  const listener = currencyFeatureSource.slice(
    currencyFeatureSource.indexOf('["amount", "manualRate"]'),
    currencyFeatureSource.indexOf('$("from").onchange')
  );
  assert.ok(listener.includes('addEventListener("input", calculate)'));
  assert.doesNotMatch(listener, /calcWeight/);
  const pairStart = currencyFeatureSource.indexOf("function handlePairChange()");
  const pairEnd = currencyFeatureSource.indexOf("\n  for (const [code, name]", pairStart);
  assert.ok(pairStart >= 0 && pairEnd > pairStart, "Pair handler not found");
  assert.doesNotMatch(currencyFeatureSource.slice(pairStart, pairEnd), /calcWeight/);
});

test("screen entry refreshes only the active calculator", () => {
  const start = html.indexOf("function goScreen(name)");
  const end = html.indexOf("\nfunction chooseLanguage", start);
  assert.ok(start >= 0 && end > start, "Screen navigation function not found");
  const source = html.slice(start, end);
  assert.match(source, /name==="weight"\)calcWeight\(\)/);
  assert.match(source, /name==="converter"\)calc\(\)/);
  assert.match(source, /name==="trade"\)pl\(\)/);
});


test("calculator inputs explain exactly what users should enter in each language", () => {
  for (const [id, key] of [
    ["amount", "amountPlaceholder"],
    ["manualRate", "manualRatePlaceholder"],
    ["weightManualRate", "weightOwnRatePlaceholder"],
    ["buyRate", "tradeBuyPlaceholder"],
    ["sellRate", "tradeSellPlaceholder"],
    ["tradeAmount", "tradeAmountPlaceholder"],
    ["currencySearch", "currencySearchPlaceholder"]
  ]) {
    assert.match(html, new RegExp('id="' + id + '"[^>]*data-i18n-placeholder="' + key + '"'));
  }
  assert.equal(I18N.my.amountINRPrompt, "ရူပီးငွေပမာဏ ထည့်ပါ");
  assert.equal(I18N.my.amountMMKPrompt, "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");
  assert.equal(I18N.my.manualRatePlaceholder, "ယနေ့ပေါက်ဈေးထည့်ပါ");
  assert.equal(I18N.my.manualRate, "ယနေ့ပေါက်ဈေး");
  assert.match(currencyFeatureSource, /applyCurrencyAmountPrompt/);
  assert.doesNotMatch(html, /reverseRateLabel/);
  assert.match(weightFeatureSource, /function updateUnitCopy\(\)/);
  assert.ok(html.includes('id="weightUnit"'));
  assert.equal(I18N.my.tradeAmountPlaceholder, "ဝယ်ရောင်းမယ့် အရေအတွက်");
});


test("currency amount prompt follows the selected source currency", () => {
  const nodes = {
    from: { value: "INR" },
    amountLabel: { textContent: "" },
    amount: { placeholder: "" }
  };
  const update = () => applyCurrencyAmountPrompt((id) => nodes[id], key => I18N.my[key]);
  update();
  assert.equal(nodes.amountLabel.textContent, "ရူပီးငွေပမာဏ ထည့်ပါ");
  assert.equal(nodes.amount.placeholder, "ရူပီးငွေပမာဏ ထည့်ပါ");
  nodes.from.value = "MMK";
  update();
  assert.equal(nodes.amountLabel.textContent, "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");
  assert.equal(nodes.amount.placeholder, "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");
  nodes.from.value = "USD";
  update();
  assert.equal(nodes.amountLabel.textContent, I18N.my.amount);
  assert.equal(nodes.amount.placeholder, I18N.my.amountPlaceholder);
});

test("currency pair stays side-by-side and uses a clear two-way horizontal swap icon", () => {
  const pair = html.match(/<div class="currency-pair">([\s\S]*?)<\/div><label(?: id="amountLabel")? for="amount"/);
  assert.ok(pair, "Currency pair control not found");
  assert.match(pair[1], /id="fromPicker"/);
  assert.match(pair[1], /id="toPicker"/);
  assert.match(pair[1], /class="swap-button"[^>]*id="swapCurrencies"/);
  assert.match(pair[1], /<svg class="swap-icon"[^>]*viewBox="0 0 24 24"/);
  assert.match(pair[1], /M4 8h15m-4-4 4 4-4 4M20 16H5m4 4-4-4 4-4/);
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(styles, /\.currency-pair\{display:grid;grid-template-columns:minmax\(0,1fr\) 46px minmax\(0,1fr\);grid-template-rows:auto/);
  assert.match(styles, /\.swap-icon\{[^}]*stroke:currentColor/);
});


test("Myanmar currency names are spelled out in the picker, weight labels and totals", () => {
  assert.match(currencyFeatureSource, /language === "my" && code === "MMK"/);
  assert.match(currencyFeatureSource, /language === "my" && code === "INR"/);
  assert.equal(I18N.my.currencyMMKOption, "🇲🇲 မြန်မာကျပ် (MMK)");
  assert.equal(I18N.my.currencyINROption, "🇮🇳 အိန္ဒိယရူပီး (INR)");
  assert.equal(I18N.my.currencyMMKLabel, "🇲🇲 မြန်မာကျပ် · MMK");
  assert.equal(I18N.my.currencyINRLabel, "🇮🇳 အိန္ဒိယရူပီး · INR");
  assert.match(weightFeatureSource, /language === "my" \? " မြန်မာကျပ် \(MMK\)" : " MMK"/);
  assert.match(weightFeatureSource, /language === "my" \? " အိန္ဒိယရူပီး \(INR\)" : " INR"/);
});

test("responsive styles follow reflow and preserve text sizing", () => {
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(styles, /font-size:100%/);
  assert.match(styles, /container-type:inline-size/);
  assert.match(styles, /@container card/);
  assert.match(styles, /grid-template-columns:repeat\(auto-fit,minmax/);
  assert.match(styles, /max-height: min\(84dvh, 48rem\)/);
  assert.match(styles, /overscroll-behavior-x:contain/);
  assert.doesNotMatch(styles, /@media\(max-width:360px\)[\s\S]*?font-size:\s*\d+px/);
  const fontSizes = [...styles.matchAll(/font-size\s*:\s*([^;}]+)/g)].map((match) => match[1]);
  assert.ok(fontSizes.every((value) => !value.includes("px")), "Typography should use scalable units, not fixed px sizes.");
});
test("Myanmar copy uses short everyday wording and preserves thousand pronunciation", () => {
  const dictionary = I18N;
  assert.equal(dictionary.my.weightCalc, "အလေးချိန်နဲ့ ဈေးတွက်ရန်");
  assert.equal(dictionary.my.homeConverterSub, "ယနေ့ပေါက်ဈေးနှင့်တွက်ကြည့်ရန်");
  assert.equal(dictionary.my.homeWeightSub, "ဥပမာ-ကီလိုဘယ်လောက်မှာ ဘယ်လောက်ရှိသလဲ");
  assert.equal(dictionary.my.converterIntro, "သင်တွက်ချင်သည့် ငွေပမာဏကို ပထမအကွက်တွင်ထည့်ပါ။ ငွေပမာဏထည့်လိုက်တာနဲ့ ရလဒ်ကို အလိုအလျောက်တွက်ပေးပါမယ်။");
  assert.equal(dictionary.my.rateEnterAmount, "တွက်ဖို့ ငွေပမာဏ ထည့်ပါ။");
  assert.equal(I18N.my.weightUnitName_viss, "ပိဿာ");
  assert.equal(formatAmountWords(2000, "INR", "my"), "တူး သောင်ဇန် ရူပီး");
});

test("weight calculator uses kilogram pricing, an inline flag selector and side-by-side totals", () => {
  const dictionary = I18N;
  assert.match(html, /id="weightUnitPrice"[\s\S]*?id="weightCurrency"/);
  assert.ok(html.includes('id="weightUnit"'));
  assert.match(html, /weight-totals/);
  assert.match(weightFeatureSource, /calculateWeightTotal\(price, kilograms\)/);
  assert.equal(calculateWeightTotal(1000, 2), 2000);
  assert.equal(calculateWeightTotal(0, 10), 0);
  assert.equal(calculateWeightTotal("", 10), null);
  assert.equal(calculateWeightTotal(100, ""), null);
  assert.equal(calculateWeightTotal(-1, 2), null);
  assert.equal(calculateWeightTotal(1e308, 1e308), null);
  assert.equal(formatNumber(1.123456789, "en"), Number(1.123456789).toLocaleString("en-IN", { maximumFractionDigits: 7 }));
  assert.equal(formatNumber(1234567, "hi"), "12,34,567");
  assert.equal(formatNumber(1234567, "my"), Number(1234567).toLocaleString("my-MM", { maximumFractionDigits: 7 }));
  assert.equal(dictionary.my.unitPriceInput, "၁ ကီလိုရောင်းဈေး");
  assert.equal(dictionary.my.weightOwnRateLabel, "၁ INR အတွက် MMK ဘယ်လောက်ရှိလဲ");
  const weightStart = html.indexOf('<section class="screen" id="screen-weight">');
  const weightEnd = html.indexOf('<section class="screen" id="screen-trade">', weightStart);
  const weightMarkup = html.slice(weightStart, weightEnd);
  assert.doesNotMatch(weightMarkup, /၁ ဂရမ်|ဂရမ်ဖြင့်|ပေါက်ဈေးမပြောင်းပါ/);
  assert.equal(dictionary.my.weightUnitName_g, "ဂရမ် (g)");
  assert.equal(dictionary.my.weightPriceLabel, "၁ {unit} ရောင်းဈေး");
  assert.equal(dictionary.my.weightAmountLabel, "သင်ချိန်ထားသော {unit} အရေအတွက်");
  assert.ok(weightFeatureSource.includes('unit: tr("weightUnitName_" + $("weightUnit").value)'));
});

test("every visible form control has a persistent accessible name", () => {
  const labels = new Set([...html.matchAll(/<label\\b[^>]*\\bfor="([^"]+)"/gi)].map(match => match[1]));
  const controls = [...html.matchAll(/<(input|select|textarea)\\b[^>]*>/gi)].map(match => match[0]);
  const missing = controls.filter(tag => {
    if (/\\baria-hidden="true"/i.test(tag) || /\\btabindex="-1"/i.test(tag)) return false;
    const id = tag.match(/\\bid="([^"]+)"/i)?.[1];
    return !(id && labels.has(id)) && !/\\baria-label="[^"]+"/i.test(tag) && !/\\baria-labelledby="[^"]+"/i.test(tag);
  });
  assert.deepEqual(missing, [], "Visible form controls need an associated label or accessible name");
  assert.match(html, /id="currencySearch"[^>]*aria-label="Search by currency name or code"[^>]*data-i18n-aria="currencySearchPlaceholder"/);
});

test("important calculator outputs expose polite status announcements", () => {
  for (const id of ["converted", "weightINR", "weightMMK", "plAmount", "ageOutput", "calendarDifferenceOutput"]) {
    const element = html.match(new RegExp('<[^>]+\\bid="' + id + '"[^>]*>'));
    assert.ok(element, "Missing result element: " + id);
    assert.match(element[0], /aria-live="polite"/, id + " should announce updated results");
  }
});


test("Myanmar language mode provides script-aware line spacing without shrinking text", () => {
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /document\.documentElement\.lang=language/);
  assert.match(styles, /html\[lang="my"\] body\{line-height:1\.75\}/);
  assert.match(styles, /html\[lang="my"\] :is\(label,\.muted,small,\.status,\.foot,\.home-action small,\.amount-words,\.source-rate,\.compare-note,\.weight-intro\)\{line-height:1\.75\}/);
  assert.match(styles, /html\[lang="my"\] :is\(button,\.btn,input,select,\.currency-trigger\)\{line-height:1\.55\}/);
  assert.match(styles, /html\[lang="my"\] \.home-action\{min-height:98px\}/);
});


test("Myanmar date and calculation copy has room to wrap on narrow screens", () => {
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(styles, /html\[lang="my"\] :is\(\.datetime-label,\.datetime-zone-label,\.datetime-date,\.datetime-zone,\.calendar-weekday,\.calendar-note,\.calendar-month-controls strong,\.calendar-difference h3,\.calculation-explanation summary,\.calculation-explanation p,\.weight-total-row small\)\{line-height:1\.75\}/);
  assert.match(styles, /html\[lang="my"\] \.calendar-weekday\{display:grid;place-items:center;min-height:44px;padding:6px 2px;overflow-wrap:anywhere\}/);
  assert.match(styles, /html\[lang="my"\] \.calendar-month-button\{min-height:44px;padding-block:10px;line-height:1\.55\}/);
  assert.doesNotMatch(styles, /html\[lang="en"\]|html\[lang="hi"\]/);
});

test("stylesheet blocks and comments remain structurally valid", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const lines = css.split("\n");
  let depth = 0;
  let inComment = false;
  let quote = null;
  let escaped = false;
  for (const [index, line] of lines.entries()) {
    assert.ok(!(depth === 0 && /^\s+[a-z-]+\s*:\s*[^;]+;\s*$/.test(line)),
      "CSS declaration outside a rule at line " + (index + 1) + ": " + line);
    for (let cursor = 0; cursor < line.length; cursor++) {
      const char = line[cursor];
      const next = line[cursor + 1];
      if (inComment) {
        if (char === "*" && next === "/") { inComment = false; cursor++; }
        continue;
      }
      if (quote) {
        if (escaped) { escaped = false; continue; }
        if (char === "\\\\") { escaped = true; continue; }
        if (char === quote) quote = null;
        continue;
      }
      if (char === "/" && next === "*") { inComment = true; cursor++; continue; }
      assert.ok(!(char === "*" && next === "/"), "orphan CSS comment terminator at line " + (index + 1));
      if (char === '"' || char === "'") { quote = char; continue; }
      if (char === "{") depth++;
      if (char === "}") {
        depth--;
        assert.ok(depth >= 0, "unmatched CSS closing brace at line " + (index + 1));
      }
    }
  }
  assert.equal(inComment, false, "CSS contains an unclosed comment");
  assert.equal(depth, 0, "CSS blocks must be balanced");
});


test("production site staging includes only runtime files and stamps the verified commit", () => {
  const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
  const destination = mkdtempSync(join(tmpdir(), "orbit-pages-site-"));
  const buildId = "0123456789abcdef0123456789abcdef01234567";
  try {
    execFileSync("bash", [join(repositoryRoot, "scripts", "build-site.sh"), destination], {
      cwd: repositoryRoot,
      env: { ...process.env, ORBIT_BUILD_ID: buildId },
      stdio: "pipe"
    });
    for (const path of [
      "index.html", "styles.css", "manifest.webmanifest", "sw.js", ".nojekyll",
      "icons/icon.svg", "src/onboarding.js", "src/app.js", "src/platform/browser/service-worker.mjs",
      "src/features/currency/calculation.mjs", "src/features/currency/ui.mjs", "src/features/weight/calculation.mjs",
      "src/features/trade/calculation.mjs", "src/features/age/calculation.mjs",
      "src/features/calendar/date-math.mjs", "src/features/calendar/ui.mjs", "src/features/age/ui.mjs", "src/features/datetime/ui.mjs", "src/features/trade/ui.mjs", "src/features/weight/ui.mjs", "src/features/history/ui.mjs", "src/core/local-date.mjs", "src/core/format.mjs", "src/core/storage.mjs", "src/i18n/catalog.mjs"
    ]) {
      assert.ok(existsSync(join(destination, path)), "missing production site path: " + path);
    }
    for (const path of [
      "README.md", "SECURITY.md", "capacitor.config.ts", "package.json",
      "docs", "tests", "tools", "previews"
    ]) {
      assert.equal(existsSync(join(destination, path)), false, "development-only path staged: " + path);
    }
    const stagedWorker = readFileSync(join(destination, "sw.js"), "utf8");
    assert.ok(stagedWorker.includes(buildId), "service worker must contain the verified build SHA");
    assert.ok(!stagedWorker.includes("__ORBIT_BUILD_ID__"), "service worker build placeholder must be replaced");
  } finally {
    rmSync(destination, { recursive: true, force: true });
  }
});


test("core calculators expose a concise worked calculation in the primary result flow", () => {
  for (const id of ["currencyCalculationSummary", "weightCalculationSummary", "tradeCalculationSummary"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(currencyFeatureSource, /currencyFormulaNormal/);
  assert.match(currencyFeatureSource, /currencyFormulaReverse/);
  assert.match(tradeFeatureSource, /tradeFormulaText/);
  assert.match(tradeFeatureSource, /formula\.hidden = false/);
  assert.match(tradeFeatureSource, /formula\.hidden = true/);
});




test("all translations preserve English interpolation placeholders", () => {
  const placeholders = (value) => [...value.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort();
  for (const language of ["my", "hi"]) {
    for (const [key, english] of Object.entries(I18N.en)) {
      assert.deepEqual(
        placeholders(I18N[language][key]),
        placeholders(english),
        language + "." + key + " must preserve every interpolation placeholder"
      );
    }
  }
});

test("Hindi localization covers every catalog key and all language entry points", () => {
  assert.deepEqual(Object.keys(I18N.en).sort(), Object.keys(I18N.hi).sort(), "Hindi catalog must translate every English key");
  assert.match(markup, /data-language="hi"/);
  assert.ok(markup.includes('<option value="hi">हिन्दी</option>'));
  assert.match(onboardingRuntime, /"hi"/);
  assert.match(appRuntime, /"hi"/);
  assert.equal(I18N.hi.navHome, "होम");
  assert.equal(I18N.hi.calendarDays, "{days} दिन");
  assert.match(historyFeatureSource, /getLanguage\(\) === "hi" \? "hi-IN"/);
  assert.match(calendarFeature, /getLanguage\(\) === "hi" \? "hi-IN"/);
});


test("Home tool cards hide decorative emoji from assistive technology while retaining text names", () => {
  const homeStart = markup.indexOf('<section class="screen active" id="screen-home">');
  const homeEnd = markup.indexOf('</section><div class="grid">', homeStart);
  assert.ok(homeStart >= 0 && homeEnd > homeStart, "Home screen boundaries must exist");
  const home = markup.slice(homeStart, homeEnd);
  const cards = [...home.matchAll(/<button class="home-action"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.equal(cards.length, 8, "Home should expose all eight tools");
  for (const [index, card] of cards.entries()) {
    assert.match(card[1], /<span aria-hidden="true">[\s\S]*?<\/span>/, "Tool " + (index + 1) + " decorative icon must be hidden");
    assert.match(card[1], /<strong[\s\S]*?<\/strong>/, "Tool " + (index + 1) + " must retain a visible text title");
    assert.match(card[1], /<small[\s\S]*?<\/small>/, "Tool " + (index + 1) + " must retain its supporting description");
  }
});

test("bottom navigation hides decorative icons while retaining accessible text labels", () => {
  const nav = html.match(/<nav class="app-nav" id="appNav">([\s\S]*?)<\/nav>/);
  assert.ok(nav, "Bottom navigation landmark must exist");
  const buttons = [...nav[1].matchAll(/<button class="nav-item[^"]*"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.equal(buttons.length, 5, "Bottom navigation should expose five destinations");
  for (const [index, button] of buttons.entries()) {
    assert.match(button[1], /<span class="nav-icon" aria-hidden="true">[\s\S]*?<\/span>/, "Navigation icon " + (index + 1) + " must be decorative");
    assert.match(button[1], /<span id="nav[A-Za-z]+" data-i18n="nav[A-Za-z]+">[\s\S]*?<\/span>/, "Navigation item " + (index + 1) + " must retain its translated text name");
  }
});
