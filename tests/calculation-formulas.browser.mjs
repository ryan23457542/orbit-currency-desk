import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const LANGUAGES = ["en", "my", "hi"];
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  await browser?.close();
});

async function startApp(language) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator(`[data-language="${language}"]`).click();
  await page.locator("#appShell.ready").waitFor();
  return { context, page, pageErrors };
}

async function capture(page, name, targetSelector) {
  await mkdir("artifacts/calculation-formulas", { recursive: true });
  const resultPanel = page.locator(targetSelector).locator("xpath=..");
  await resultPanel.scrollIntoViewIfNeeded();
  await resultPanel.screenshot({ path: `artifacts/calculation-formulas/${name}.png` });
}

async function assertNoHorizontalOverflow(page) {
  const metrics = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth
  }));
  assert.ok(metrics.document <= metrics.viewport + 1 && metrics.body <= metrics.viewport + 1,
    `calculation summary overflowed the phone viewport: ${JSON.stringify(metrics)}`);
}

for (const language of LANGUAGES) {
  test(`currency worked calculation is correct, reversible and cleared when input becomes incomplete · ${language}`, async () => {
    const { context, page, pageErrors } = await startApp(language);
    try {
      await page.locator('#appNav [data-go="converter"]').click();
      await page.locator("#amount").fill("100");
      await page.locator("#manualRate").fill("55");
      const formula = page.locator("#currencyCalculationSummary");
      await formula.waitFor({ state: "visible" });
      assert.match(await formula.textContent(), /100\s*INR\s*×\s*55\s*=\s*5,?500\s*MMK/);
      assert.match(await page.locator("#converted").textContent(), /5,?500\s*MMK/);
      await capture(page, `${language}-currency-forward`, "#currencyCalculationSummary");

      await page.locator("#swapCurrencies").click();
      await page.locator("#amount").fill("5500");
      await formula.waitFor({ state: "visible" });
      assert.match(await formula.textContent(), /5,?500\s*MMK\s*÷\s*55\s*=\s*100\s*INR/);
      assert.match(await page.locator("#converted").textContent(), /100\s*INR/);
      await capture(page, `${language}-currency-reverse`, "#currencyCalculationSummary");

      await page.locator("#amount").fill("");
      await formula.waitFor({ state: "hidden" });
      assert.equal((await formula.textContent()).trim(), "");
      assert.equal((await page.locator("#converted").textContent()).trim(), "—");
      await assertNoHorizontalOverflow(page);
      assert.deepEqual(pageErrors, []);
    } finally {
      await context.close();
    }
  });

  test(`weight worked calculation uses selected unit and valid FX rate, then clears stale text · ${language}`, async () => {
    const { context, page, pageErrors } = await startApp(language);
    try {
      await page.locator('#appNav [data-go="weight"]').click();
      await page.locator("#weightUnit").selectOption("kg");
      await page.locator("#weightCurrency").selectOption("INR");
      await page.locator("#weightManualRate").fill("55");
      await page.locator("#weightUnitPrice").fill("100");
      await page.locator("#weightGrams").fill("2");
      const formula = page.locator("#weightCalculationSummary");
      await formula.waitFor({ state: "visible" });
      const summary = await formula.textContent();
      assert.match(summary, /100\s*INR/);
      assert.match(summary, /kilogram|ကီလိုဂရမ်|किलोग्राम/);
      assert.match(summary, /\(kg\)/);
      assert.match(summary, /2/);
      assert.match(summary, /200\s*(?:INR|အိန္ဒိယရူပီး)/);
      assert.match(summary, /55\s*MMK/);
      assert.match(summary, /11,?000\s*(?:မြန်မာကျပ်\s*)?(?:\(\s*MMK\s*\)|MMK)/);
      assert.match(await page.locator("#weightINR").textContent(), /200\s*(?:INR|အိန္ဒိယရူပီး)/);
      assert.match(await page.locator("#weightMMK").textContent(), /11,?000\s*(?:မြန်မာကျပ်\s*)?(?:\(\s*MMK\s*\)|MMK)/);
      await capture(page, `${language}-weight-valid`, "#weightCalculationSummary");

      await page.locator("#weightUnit").selectOption("g");
      const gramsSummary = await formula.textContent();
      assert.match(gramsSummary, /gram|ဂရမ်|ग्राम/);
      assert.match(gramsSummary, /\(g\)/);
      assert.match(gramsSummary, /2/);
      assert.match(gramsSummary, /200\s*(?:INR|အိန္ဒိယရူပီး)/);

      await page.locator("#weightGrams").fill("");
      await formula.waitFor({ state: "hidden" });
      assert.equal((await formula.textContent()).trim(), "");
      assert.equal((await page.locator("#weightINR").textContent()).trim(), "—");
      await assertNoHorizontalOverflow(page);
      assert.deepEqual(pageErrors, []);
    } finally {
      await context.close();
    }
  });

  test(`trade formula represents profit, loss and break-even, and clears on incomplete input · ${language}`, async () => {
    const { context, page, pageErrors } = await startApp(language);
    try {
      await page.locator('[data-go="trade"]').first().click();
      await page.locator("#buyRate").fill("100");
      await page.locator("#sellRate").fill("120");
      await page.locator("#tradeAmount").fill("3");
      const formula = page.locator("#tradeCalculationSummary");
      await formula.waitFor({ state: "visible" });
      assert.match(await formula.textContent(), /120\s*−\s*100/);
      assert.match(await formula.textContent(), /3/);
      assert.match(await formula.textContent(), /\+?60\s*MMK/);
      assert.match(await page.locator("#plAmount").textContent(), /\+60\s*MMK/);
      await capture(page, `${language}-trade-profit`, "#tradeCalculationSummary");

      await page.locator("#sellRate").fill("80");
      assert.match(await formula.textContent(), /80\s*−\s*100/);
      assert.match(await formula.textContent(), /-60\s*MMK/);
      assert.match(await page.locator("#plAmount").textContent(), /-60\s*MMK/);

      await page.locator("#sellRate").fill("100");
      assert.match(await formula.textContent(), /100\s*−\s*100/);
      assert.match(await formula.textContent(), /0\s*MMK/);
      assert.match(await page.locator("#plAmount").textContent(), /0\s*MMK/);

      await page.locator("#tradeAmount").fill("");
      await formula.waitFor({ state: "hidden" });
      assert.equal((await formula.textContent()).trim(), "");
      assert.equal((await page.locator("#plAmount").textContent()).trim(), "—");
      await assertNoHorizontalOverflow(page);
      assert.deepEqual(pageErrors, []);
    } finally {
      await context.close();
    }
  });
}

for (const language of LANGUAGES) {
  test(`age, calendar and local date/time render in the selected language · ${language}`, async () => {
    const { context, page, pageErrors } = await startApp(language);
    try {
      await page.locator('[data-go="age"]').first().click();
      await page.locator("#ageBirth").fill("2000-01-01");
      await page.locator("#ageAsOf").fill("2001-02-03");
      const age = await page.locator("#ageOutput").textContent();
      if (language === "hi") {
        assert.match(age, /1\s*वर्ष/);
        assert.match(age, /1\s*महीने/);
        assert.match(age, /2\s*दिन/);
      } else if (language === "my") {
        assert.match(age, /1\s*နှစ်/);
        assert.match(age, /1\s*လ/);
        assert.match(age, /2\s*ရက်/);
      } else {
        assert.match(age, /1\s*years/);
        assert.match(age, /1\s*months/);
        assert.match(age, /2\s*days/);
      }

      await page.locator('#appNav [data-go="home"]').click();
      await page.locator('[data-go="calendar"]').first().click();
      await page.locator("#calendarFrom").fill("2027-01-01");
      await page.locator("#calendarTo").fill("2027-01-11");
      const difference = await page.locator("#calendarDifferenceOutput").textContent();
      const expectedTen = await page.evaluate(selectedLanguage => {
        const locale = selectedLanguage === "my" ? "my-MM" : selectedLanguage === "hi" ? "hi-IN" : "en-IN";
        return new Intl.NumberFormat(locale).format(10);
      }, language);
      assert.ok(difference.includes(expectedTen), "calendar difference should use locale-aware digits");
      assert.ok(difference.includes(language === "hi" ? "दिन" : language === "my" ? "ရက်" : "days"),
        "calendar difference should use the selected language");

      await page.locator('#appNav [data-go="home"]').click();
      await page.locator('[data-go="datetime"]').first().click();
      const dateTime = await page.locator("#localDate").textContent();
      assert.ok(dateTime.trim().length > 0 && dateTime.trim() !== "—");
      if (language === "hi") {
        assert.match(dateTime, /[\u0900-\u097F]/, "Hindi date should render Devanagari text");
      } else if (language === "my") {
        assert.match(dateTime, /[\u1000-\u109F]/, "Myanmar date should render Myanmar script");
      } else {
        assert.match(dateTime, /[A-Za-z]/, "English date should render Latin text");
      }
      assert.ok((await page.locator("#localClock").textContent()).trim().length > 0);
      assert.ok((await page.locator("#localTimeZone").textContent()).trim().length > 0);
      assert.deepEqual(pageErrors, []);
    } finally {
      await context.close();
    }
  });
}
