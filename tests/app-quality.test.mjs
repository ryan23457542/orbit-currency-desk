import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const expectedScreens = [
  "screen-home", "screen-converter", "screen-weight", "screen-trade",
  "screen-age", "screen-datetime", "screen-calendar", "screen-market", "screen-history", "screen-settings"
];

test("all primary screens exist exactly once and are top-level siblings", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML contains duplicate IDs");
  for (const id of expectedScreens) {
    assert.equal(ids.filter((value) => value === id).length, 1, "Missing or duplicated screen: " + id);
  }

  const stack = [];
  const screenParents = new Map();
  for (const match of html.matchAll(/<\/?section\b[^>]*>/gi)) {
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
  const targets = [...html.matchAll(/data-go="([^"]+)"/g)].map((m) => m[1]);
  for (const target of targets) assert.ok(html.includes('id="screen-' + target + '"'), "Missing screen for nav target: " + target);
});

test("all inline JavaScript parses without syntax errors", () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(scripts.length, "No inline scripts found");
  for (const [index, script] of scripts.entries()) assert.doesNotThrow(() => new Function(script), "Inline script " + index + " has a syntax error");
});

test("service worker parses without syntax errors", () => {
  assert.doesNotThrow(() => new Function(serviceWorker));
});

test("manual conversion multiplies forward and divides in reverse", () => {
  const start = html.indexOf("function convertByManualRate(");
  const end = html.indexOf("\nfunction calc()", start);
  assert.ok(start >= 0 && end > start, "Manual conversion helper not found");
  const convert = new Function(html.slice(start, end) + "; return convertByManualRate;")();
  assert.equal(convert(100, "INR", "MMK", "INR", "MMK", 55), 5500);
  assert.equal(convert(5500, "MMK", "INR", "INR", "MMK", 55), 100);
  assert.equal(convert(100, "USD", "MMK", "INR", "MMK", 55), null);
  assert.equal(convert(100, "INR", "MMK", "INR", "MMK", 0), null);
});

test("profit and loss uses quote-currency spread and rejects blank quantity", () => {
  const start = html.indexOf("function calculateProfitLoss(");
  const end = html.indexOf("\nfunction pl()", start);
  assert.ok(start >= 0 && end > start, "Profit/loss helper not found");
  const calculate = new Function(html.slice(start, end) + "; return calculateProfitLoss;")();
  assert.deepEqual(calculate(55, 56, 100), { profit: 100, percent: 100 / 55, spread: 1 });
  const loss = calculate(56, 55, 100);
  assert.equal(loss.profit, -100);
  assert.equal(loss.spread, -1);
  assert.ok(Math.abs(loss.percent - (-100 / 56)) < 1e-12);
  assert.equal(calculate(55, 56, ""), null);
  const reversed = calculate(1 / 56, 1 / 55, 100);
  assert.ok(Math.abs(reversed.profit - (100 / 3080)) < 1e-12);
  assert.ok(Math.abs(reversed.percent - (100 / 55)) < 1e-12);
});

test("Myanmar number words are not shown in other language modes", () => {
  const start = html.indexOf("function mmkWords(");
  const end = html.indexOf("function getEffectivePairRate()", start);
  assert.ok(start >= 0 && end > start, "MMK number-word helper not found");
  const words = new Function("language", "myanmarNumberWords", html.slice(start, end) + "; return mmkWords;");
  const myanmarWords = (value) => String(value) + "မြန်မာ";
  assert.equal(words("my", myanmarWords)(1000, "MMK"), "1000မြန်မာကျပ်");
  assert.equal(words("en", myanmarWords)(1000, "MMK"), "");
});

test("every visible translation key exists in English and Myanmar", () => {
  const start = html.indexOf("const I18N=") + 11;
  const end = html.indexOf(";\nconst $=", start);
  assert.ok(start >= 11 && end > start, "Translation dictionary not found");
  const dictionary = JSON.parse(html.slice(start, end));
  const keys = [
    ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-i18n-placeholder="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-i18n-aria="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\btr\("([^"]+)"\)/g)].map((m) => m[1])
  ];
  for (const language of ["en", "my"]) {
    for (const key of keys) assert.ok(dictionary[language]?.[key], "Missing " + language + " translation: " + key);
  }
});

test("onboarding uses one delegated handler without forcing a screen visible", () => {
  assert.equal([...html.matchAll(/data-language="/g)].length, 2);
  assert.doesNotMatch(html, /onclick="orbitPickLanguage/);
  assert.doesNotMatch(html, /screen-home[^>]*style=/);
});

test("language shortcut is wired and the PWA caches its stylesheet", () => {
  assert.match(html, /\$\("languageToggle"\)\.onclick=/);
  assert.match(html, /href="\.\/*styles\.css"/);
  assert.match(serviceWorker, /"\.\/styles\.css"/);
  assert.doesNotMatch(html, /<style>/i, "The old conflicting inline style stack remains");
  assert.doesNotMatch(html, /\sstyle="/i, "Inline layout styles should stay in the shared stylesheet");
  const markup = html.slice(0, html.indexOf("<script>"));
  assert.doesNotMatch(markup, /\\n/, "Markup should not contain escaped newline text");
});


test("saved history ignores malformed, incomplete and non-positive records", () => {
  const start = html.indexOf("const read=()=>");
  const end = html.indexOf(",write=", start);
  assert.ok(start >= 0 && end > start, "History reader not found");
  const source = html.slice(start, end) + "; return read;";
  const entries = [
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: 55, source: "Manual" },
    { date: "not-a-date", from: "INR", to: "MMK", rate: 55 },
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: 0 },
    { date: "2026-12-29T10:00:00.000Z", from: "INR", to: "MMK", rate: " " },
    { date: "2026-12-29T10:00:00.000Z", from: 12, to: "MMK", rate: 55 },
    ["unexpected", "array"]
  ];
  const read = new Function("localStorage", source)({
    getItem: () => JSON.stringify(entries)
  });
  assert.deepEqual(read(), [entries[0]]);
  assert.deepEqual(new Function("localStorage", source)({ getItem: () => "{" })(), []);
});

test("CSV history export escapes formulas and preserves CSV quoting", () => {
  const start = html.indexOf("function csvSafeCell(value)");
  const end = html.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start, "CSV cell helper not found");
  const csvSafeCell = new Function(html.slice(start, end) + "; return csvSafeCell;")();
  assert.equal(csvSafeCell("=1+1"), "\"'=1+1\"");
  assert.equal(csvSafeCell("  @SUM(A1:A2)"), "\"'  @SUM(A1:A2)\"");
  assert.equal(csvSafeCell("hello, \"ORBIT\""), "\"hello, \"\"ORBIT\"\"\"");
  assert.equal(csvSafeCell("INR"), "\"INR\"");
});

test("history delete and clear retain visible records when storage writes fail", () => {
  const start = html.indexOf('$("history").onclick=');
  const end = html.indexOf("\nfunction csvSafeCell", start);
  assert.ok(start >= 0 && end > start, "History action handlers not found");
  const handlers = html.slice(start, end);
  assert.match(handlers, /if\(!write\(history\)\)/);
  assert.match(handlers, /if\(!write\(\[\]\)\)/);
  assert.match(handlers, /historyStatus/);
  assert.match(handlers, /historyStorageError/);
});

test("saved history is rendered with text nodes, not persisted HTML", () => {
  const start = html.indexOf("function render(){");
  const end = html.indexOf("\n\nlet pickerTarget", start);
  assert.ok(start >= 0 && end > start, "History renderer not found");
  const renderer = html.slice(start, end);
  assert.match(renderer, /createElement\("td"\)/);
  assert.match(renderer, /textContent\s*=/);
  assert.doesNotMatch(renderer, /\.innerHTML\s*=/);
});


test("age calculator uses the device-local date for its initial date and reset", () => {
  const start = html.indexOf("function localDateInputValue()");
  const end = html.indexOf("\nfunction calculateAgeParts", start);
  assert.ok(start >= 0 && end > start, "Local date helper not found");
  const FixedLocalDate = class {
    getFullYear() { return 2026; }
    getMonth() { return 11; }
    getDate() { return 29; }
  };
  const localDate = new Function("Date", html.slice(start, end) + "; return localDateInputValue;")(FixedLocalDate);
  assert.equal(localDate(), "2026-12-29");

  const ageStart = html.indexOf("function calculateAgeParts");
  const ageEnd = html.indexOf("\nfunction parseCalendarDate", ageStart);
  assert.ok(ageStart >= 0 && ageEnd > ageStart, "Age calculator block not found");
  const ageSource = html.slice(ageStart, ageEnd);
  assert.equal((ageSource.split('$("ageAsOf").value=localDateInputValue()').length - 1), 3,
    "Initial date, Today action and reset should all use the device-local date");
  assert.doesNotMatch(ageSource, /toISOString\(\)/, "Age defaults must not use the UTC date");
});

test("age calculator handles month boundaries and rejects future birth dates", () => {
  const start = html.indexOf("function calculateAgeParts");
  const end = html.indexOf("\nfunction refreshAge", start);
  assert.ok(start >= 0 && end > start, "Age calculation helper not found");
  const calculate = new Function(html.slice(start, end) + "; return calculateAgeParts;")();
  assert.deepEqual(calculate("2000-01-31", "2000-03-01"), { years: 0, months: 1, days: 1 });
  assert.deepEqual(calculate("2024-02-28", "2024-03-01"), { years: 0, months: 0, days: 2 });
  assert.deepEqual(calculate("2024-02-29", "2025-02-28"), { years: 1, months: 0, days: 0 });
  assert.deepEqual(calculate("2024-02-29", "2025-03-01"), { years: 1, months: 0, days: 1 });
  assert.equal(calculate("2026-12-30", "2026-12-29"), null);
  assert.equal(calculate("", "2026-12-29"), null);
});

test("calendar date difference counts date-only days in either direction and validates leap dates",()=>{
 const start=html.indexOf("function parseCalendarDate(");
 const end=html.indexOf("\nlet calendarViewDate",start);
 assert.ok(start>=0&&end>start,"Calendar date helpers not found");
 const helpers=new Function(html.slice(start,end)+";return {parseCalendarDate,calculateDateDifferenceDays};")();
 assert.equal(helpers.calculateDateDifferenceDays("2024-02-28","2024-03-01"),2);
 assert.equal(helpers.calculateDateDifferenceDays("2024-03-01","2024-02-28"),2);
 assert.equal(helpers.calculateDateDifferenceDays("2024-02-29","2024-03-01"),1);
 assert.equal(helpers.calculateDateDifferenceDays("2023-02-29","2023-03-01"),null);
 assert.equal(helpers.calculateDateDifferenceDays("","2024-03-01"),null);
});
test("calendar screen, month navigation, and offline date tool are present",()=>{
 assert.match(html,/id="screen-calendar"/);
 assert.match(html,/id="calendarPrev"/);
 assert.match(html,/id="calendarNext"/);
 assert.match(html,/class="calendar-table" role="table" aria-labelledby="calendarTitle"/);
 assert.match(html,/id="calendarTitle"/);
 assert.match(html,/role="rowgroup"/);
 assert.match(html,/setAttribute\("role","columnheader"\)/);
 assert.match(html,/setAttribute\("role","row"\)/);
 assert.match(html,/setAttribute\("role","cell"\)/);
 assert.doesNotMatch(html,/id="calendarDays" role="grid"/);
 assert.match(html,/function renderCalendar\(\)/);
 assert.match(html,/function refreshCalendarDifference\(\)/);
 assert.match(html,/data-go="calendar"/);
 assert.match(html,/character-screen-adapter\.js/);
 assert.match(html,/characterBrowserAdapter\.resolve\(screen\)/);
 assert.doesNotMatch(html,/const characterConfig=\{\s*home:/);
});
test("local history and weight settings tolerate unavailable storage", () => {
  assert.match(html, /const read=\(\)=>\{try\{const value=JSON\.parse\(localStorage\.getItem\("orbit-rates"\)/);
  assert.match(html, /function saveWeightSettings\(\)\{try\{localStorage\.setItem/);
  assert.match(html, /write=x=>\{try\{localStorage\.setItem\("orbit-rates"/);
});

test("service worker only removes ORBIT caches and scopes cached requests", () => {
  assert.match(serviceWorker, /key\.startsWith\("orbit-currency-desk-"\)/);
  assert.match(serviceWorker, /url\.origin!==APP_SCOPE\.origin\|\|!url\.pathname\.startsWith\(APP_SCOPE\.pathname\)/);
  assert.match(serviceWorker, /request\.mode==="navigate"/);
  assert.match(serviceWorker, /__ORBIT_BUILD_ID__/);
  assert.ok(serviceWorker.includes('orbit-currency-desk-"+BUILD_ID'));
  assert.ok(serviceWorker.includes('fetch(request,{cache:"no-store"})'));
});



test("CSV export neutralizes spreadsheet formulas in untrusted text cells", () => {
  const start = html.indexOf("function csvSafeCell(");
  const end = html.indexOf("\n$(\"exportCsv\").onclick=", start);
  assert.ok(start >= 0 && end > start, "CSV safety helper not found");
  const safeCell = new Function(html.slice(start, end) + "; return csvSafeCell;")();
  assert.equal(safeCell("=1+1"), "\"'=1+1\"");
  assert.equal(safeCell("  +SUM(A1:A2)"), "\"'  +SUM(A1:A2)\"");
  assert.equal(safeCell("@HYPERLINK(\"https://example.com\")"), "\"'@HYPERLINK(\"\"https://example.com\"\")\"");
  assert.equal(safeCell("INR"), "\"INR\"");
  assert.equal(safeCell(-55), "\"-55\"");
});

test("CSV export delays object URL revocation after triggering download", () => {
  assert.match(html, /setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),1000\)/);
});


test("currency picker exposes dialog state and restores keyboard focus", () => {
  assert.match(html, /id="currencyPicker" aria-hidden="true" role="dialog" aria-modal="true"/);
  assert.match(html, /id="fromPicker" aria-haspopup="dialog" aria-expanded="false"/);
  assert.match(html, /id="toPicker" aria-haspopup="dialog" aria-expanded="false"/);
  assert.match(html, /pickerReturnFocus=\$\(side\+"Picker"\)/);
  assert.match(html, /pickerReturnFocus\.focus\(\)/);
  assert.match(html, /if\(e\.key==="Escape"\).*?closeCurrencyPicker\(\)/s);
  assert.match(html, /if\(e\.shiftKey&&document\.activeElement===first\)/);
  assert.match(html, /else if\(!e\.shiftKey&&document\.activeElement===last\)/);
});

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
  assert.match(html, /navigator\.serviceWorker\.register\("\.\/sw\.js",\{updateViaCache:"none"\}\)/);
  assert.match(html, /window\.setInterval\(\(\)=>\{/);
  assert.match(html, /checkForUpdate\(\)/);
  assert.match(html, /document\.addEventListener\("visibilitychange"/);
  assert.match(html, /navigator\.serviceWorker\.addEventListener\("controllerchange"/);
  assert.match(html, /window\.location\.reload\(\)/);
});


test("calculator inputs start blank and do not restore previous amounts", () => {
  assert.match(html, /id="amount" type="number" min="0" step="any" placeholder="Amount to convert" data-i18n-placeholder="amountPlaceholder"/);
  assert.match(html, /id="tradeAmount" type="number" min="0" step="any" placeholder=/);
  assert.doesNotMatch(html, /id="amount"[^>]*value=/);
  assert.doesNotMatch(html, /id="tradeAmount"[^>]*value=/);
  assert.match(html, /function loadWeightSettings\(\)[\s\S]*?weightUnitPrice[\s\S]*?weightGrams/);
  const loadStart = html.indexOf("function loadWeightSettings()");
  const loadEnd = html.indexOf("\nfunction saveWeightSettings()", loadStart);
  assert.ok(loadStart >= 0 && loadEnd > loadStart, "Weight settings loader not found");
  assert.match(html.slice(loadStart, loadEnd), /saved\.rate/);
  assert.doesNotMatch(html.slice(loadStart, loadEnd), /saved\.(?:price|grams)/);
  assert.match(html, /function saveWeightSettings\(\)\{try\{localStorage\.setItem\(WEIGHT_SETTINGS_KEY/);
});

test("weight calculator restores only its saved quote currency and manual rate", () => {
  const start = html.indexOf("function loadWeightSettings()");
  const end = html.indexOf("\nfunction saveWeightSettings()", start);
  assert.ok(start >= 0 && end > start, "Weight settings loader not found");
  const loader = html.slice(start, end);
  assert.ok(loader.includes('saved.currency==="INR"||saved.currency==="MMK"?saved.currency:"MMK"'));
  assert.ok(loader.includes('saved.rate'));
  assert.ok(loader.includes('$("weightUnitPrice").value=""'));
  assert.ok(loader.includes('$("weightGrams").value=""'));
});
test("calculator fields recalculate on every input edit", () => {
  assert.match(html, /\["amount","manualRate"\]\.forEach\(id=>\$\(id\)\.addEventListener\("input"/);
  assert.match(html, /\["weightUnitPrice","weightGrams","weightManualRate"\]\.forEach\(id=>\$\(id\)\.addEventListener\("input",\(\)=>\{saveWeightSettings\(\);calcWeight\(\)\}\)\)/);
  assert.match(html, /\["buyRate","sellRate","tradeAmount"\]\.forEach\(id=>\$\(id\)\.addEventListener\("input",pl\)\)/);
});

test("calculator event ownership prevents unrelated tools from recalculating weight", () => {
  const currencyListener = html.match(/\["amount","manualRate"\]\.forEach\(id=>\$\(id\)\.addEventListener\("input",([^)]*(?:\)[^;]*)?)\);/);
  assert.ok(currencyListener, "Currency input listener not found");
  assert.doesNotMatch(currencyListener[0], /calcWeight/);
  const pairStart = html.indexOf("function handlePairChange()");
  const pairEnd = html.indexOf('\n["amount","manualRate"]', pairStart);
  assert.ok(pairStart >= 0 && pairEnd > pairStart, "Pair handler not found");
  assert.doesNotMatch(html.slice(pairStart, pairEnd), /calcWeight/);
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
  assert.match(html, /"amountINRPrompt":"ရူပီးငွေပမာဏ ထည့်ပါ"/);
  assert.match(html, /"amountMMKPrompt":"မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ"/);
  assert.match(html, /"manualRatePlaceholder":"ယနေ့ပေါက်ဈေးထည့်ပါ"/);
  assert.match(html, /"manualRate":"ယနေ့ပေါက်ဈေး"/);
  assert.match(html, /function updateAmountPrompt\(\)/);
  assert.match(html, /updateAmountPrompt\(\)/);
  assert.doesNotMatch(html, /reverseRateLabel/);
  assert.match(html, /function updateWeightUnitCopy\(\)/);
  assert.ok(html.includes('id="weightUnit"'));
  assert.match(html, /"tradeAmountPlaceholder":"ဝယ်ရောင်းမယ့် အရေအတွက်"/);
});



test("currency amount prompt follows the selected source currency", () => {
  const dictionaryStart = html.indexOf("const I18N=") + 11;
  const dictionaryEnd = html.indexOf(";\nconst $=", dictionaryStart);
  const dictionary = JSON.parse(html.slice(dictionaryStart, dictionaryEnd));
  const start = html.indexOf("function updateAmountPrompt()");
  const end = html.indexOf("\nfunction applyLanguage()", start);
  assert.ok(start >= 0 && end > start, "Contextual amount prompt helper not found");
  const nodes = {
    from: { value: "INR" },
    amountLabel: { textContent: "" },
    amount: { placeholder: "" }
  };
  const update = new Function("$", "tr", html.slice(start, end) + "; return updateAmountPrompt;")(
    (id) => nodes[id],
    (key) => dictionary.my[key]
  );

  update();
  assert.equal(nodes.amountLabel.textContent, "ရူပီးငွေပမာဏ ထည့်ပါ");
  assert.equal(nodes.amount.placeholder, "ရူပီးငွေပမာဏ ထည့်ပါ");

  nodes.from.value = "MMK";
  update();
  assert.equal(nodes.amountLabel.textContent, "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");
  assert.equal(nodes.amount.placeholder, "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");

  nodes.from.value = "USD";
  update();
  assert.equal(nodes.amountLabel.textContent, dictionary.my.amount);
  assert.equal(nodes.amount.placeholder, dictionary.my.amountPlaceholder);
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
  assert.match(html, /if\(language==="my"&&code==="MMK"\)return "မြန်မာကျပ်"/);
  assert.match(html, /if\(language==="my"&&code==="INR"\)return "အိန္ဒိယရူပီး"/);
  assert.match(html, /"currencyMMKOption":"🇲🇲 မြန်မာကျပ် \(MMK\)"/);
  assert.match(html, /"currencyINROption":"🇮🇳 အိန္ဒိယရူပီး \(INR\)"/);
  assert.match(html, /"currencyMMKLabel":"🇲🇲 မြန်မာကျပ် · MMK"/);
  assert.match(html, /"currencyINRLabel":"🇮🇳 အိန္ဒိယရူပီး · INR"/);
  assert.match(html, /language==="my"\?" မြန်မာကျပ် \(MMK\)":" MMK"/);
  assert.match(html, /language==="my"\?" အိန္ဒိယရူပီး \(INR\)":" INR"/);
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
  const start = html.indexOf("const I18N=") + 11;
  const end = html.indexOf(";\nconst $=", start);
  const dictionary = JSON.parse(html.slice(start, end));
  assert.equal(dictionary.my.weightCalc, "အလေးချိန်နဲ့ ဈေးတွက်ရန်");
  assert.equal(dictionary.my.homeConverterSub, "ယနေ့ပေါက်ဈေးနှင့်တွက်ကြည့်ရန်");
  assert.equal(dictionary.my.homeWeightSub, "ဥပမာ-ကီလိုဘယ်လောက်မှာ ဘယ်လောက်ရှိသလဲ");
  assert.equal(dictionary.my.converterIntro, "သင်တွက်ချင်သည့် ငွေပမာဏကို ပထမအကွက်တွင်ထည့်ပါ။ ငွေပမာဏထည့်လိုက်တာနဲ့ ရလဒ်ကို အလိုအလျောက်တွက်ပေးပါမယ်။");
  assert.equal(dictionary.my.rateEnterAmount, "တွက်ဖို့ ငွေပမာဏ ထည့်ပါ။");
  assert.match(html, /thousand:"သောင်ဇန်"/);
  assert.doesNotMatch(html, /thousand:"သောင်ဇန့်"/);
});

test("weight calculator uses kilogram pricing, an inline flag selector and side-by-side totals", () => {
  const dictionaryStart = html.indexOf("const I18N=") + 11;
  const dictionaryEnd = html.indexOf(";\nconst $=", dictionaryStart);
  const dictionary = JSON.parse(html.slice(dictionaryStart, dictionaryEnd));
  assert.match(html, /id="weightUnitPrice"[\s\S]*?id="weightCurrency"/);
  assert.ok(html.includes('id="weightUnit"'));
  assert.match(html, /weight-totals/);
  assert.match(html, /const total=price\*kilograms/);
  assert.match(html, /"unitPriceInput":"၁ ကီလိုရောင်းဈေး"/);
  assert.match(html, /"weightOwnRateLabel":"၁ INR အတွက် MMK ဘယ်လောက်ရှိလဲ"/);
  const weightStart = html.indexOf('<section class="screen" id="screen-weight">');
  const weightEnd = html.indexOf('<section class="screen" id="screen-trade">', weightStart);
  const weightMarkup = html.slice(weightStart, weightEnd);
  assert.doesNotMatch(weightMarkup, /၁ ဂရမ်|ဂရမ်ဖြင့်|ပေါက်ဈေးမပြောင်းပါ/);
  assert.ok(html.includes('"weightUnitName_g":"ဂရမ် (g)"'));
  assert.ok(html.includes('"weightPriceLabel":"၁ {unit} ရောင်းဈေး"'));
  assert.ok(html.includes('"weightAmountLabel":"သင်ချိန်ထားသော {unit} အရေအတွက်"'));
  assert.ok(html.includes('unit:$("weightUnit").value'));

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

test("optional artwork failures do not block service-worker installation", async () => {
  const listeners = new Map();
  let skippedWaiting = false;
  const cached = [];
  const cache = {
    async addAll(paths) { cached.push(...paths); },
    async add(path) {
      if (path.includes("help-full.svg")) throw new Error("simulated optional asset failure");
      cached.push(path);
    }
  };
  const sandbox = {
    URL,
    Promise,
    self: {
      registration: { scope: "https://orbit.example/" },
      addEventListener(name, handler) { listeners.set(name, handler); },
      skipWaiting() { skippedWaiting = true; return Promise.resolve(); }
    },
    caches: { open: async () => cache }
  };
  vm.runInNewContext(serviceWorker, sandbox);
  let installPromise;
  listeners.get("install")({ waitUntil(promise) { installPromise = promise; } });
  await installPromise;
  assert.ok(skippedWaiting, "service worker should activate despite an optional artwork failure");
  assert.ok(cached.includes("./index.html"), "core app shell should be cached");
  assert.ok(!cached.includes("./assets/characters/help-full.svg"), "failed optional asset should be skipped");
});


test("mobile companion placement uses bounded layout work and never roams", () => {
  const spotFinder = html.match(/function findCompanionSpot\(\)\{[\s\S]*?\n\}/)?.[0] || "";
  assert.ok(spotFinder, "companion placement finder should exist");
  const obstacleMeasurement = html.match(/function companionObstacleRects\(node\)\{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(obstacleMeasurement, /node\.getBoundingClientRect\(\)/);
  assert.doesNotMatch(obstacleMeasurement, /range\.selectNodeContents\(node\)/,
    "companion collision checks must protect the full label box, not only its text glyphs");
  assert.match(html, /flatMap\(companionObstacleRects\)/);
  assert.match(spotFinder, /y\+=24/);
  assert.doesNotMatch(spotFinder, /y\+=8|x\+=8|candidates\.sort/);
  const roam = html.match(/function scheduleCompanionRoam\(\)\{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(roam, /stays anchored/);
  assert.doesNotMatch(roam, /findCompanionSpot\(\)/);
});

test("character gallery uses only static character artwork and companion entrance remains one-shot", () => {
 const styles=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 assert.match(html,/class="character-gallery"/);
 assert.equal(html.includes("assets/mascots/"),false);
 assert.doesNotMatch(styles,/mascot|guide-mascot|home-mascot/);
 assert.match(styles,/\.virtual-companion-trigger img\.companion-enter/);
 assert.match(styles,/@keyframes companion-enter-once/);
 assert.match(html,/companionAvatar\.dataset\.enterPending="true"/);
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
      "assets", "icons/icon.svg", "previews/pr-66/index.html"
    ]) {
      assert.ok(existsSync(join(destination, path)), "missing production site path: " + path);
    }
    for (const path of [
      "README.md", "SECURITY.md", "capacitor.config.ts", "package.json",
      "docs", "tests", "tools"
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
  assert.match(html, /currencyFormulaNormal/);
  assert.match(html, /currencyFormulaReverse/);
  assert.match(html, /tradeFormulaText/);
  assert.match(html, /formula\.hidden=false/);
  assert.match(html, /formula\.hidden=true/);
});


test("companion runtime derives identity and artwork from registered character profiles", () => {
  const start = html.indexOf("function companionReact(");
  const end = html.indexOf("\n}", start);
  assert.ok(start >= 0 && end > start, "companion runtime should exist");
  const runtime = html.slice(start, end);
  assert.match(runtime, /config\.profile\.speaker/);
  assert.match(runtime, /activeProfile\.name/);
  assert.match(runtime, /activeProfile\.assetPath/);
  assert.doesNotMatch(runtime, /const names=\{/);
  assert.doesNotMatch(runtime, /assets\/characters\/(?:Milo|Nora|Orbi|Tiko)\//);
});

test("companion interaction copy avoids surveillance and false claims of internal cognition", () => {
  const start = html.indexOf("const companionInteractionCopy=");
  const end = html.indexOf("\n};", start);
  assert.ok(start >= 0 && end > start, "companion interaction copy should exist");
  const copy = html.slice(start, end);
  assert.doesNotMatch(copy, /\bwatch(?:ing)?\b|\bmonitor(?:ing)?\b|စောင့်ကြည့်|လိုက်ကြည့်|တွက်ကြည့်နေပါတယ်/i);
  assert.match(copy, /Take your time\. I can help with this step\./);
  assert.match(copy, /ကိန်းဂဏန်းတွေကို တစ်ဆင့်ချင်း စစ်ကြည့်ရအောင်။/);
});
