import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 600, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 }
];
const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "my", name: "Myanmar" },
  { code: "hi", name: "Hindi" },
];
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  await browser?.close();
});

async function startApp(viewport, language, deviceScaleFactor = 1, timezoneId) {
  const context = await browser.newContext({ viewport, deviceScaleFactor, ...(timezoneId ? { timezoneId } : {}) });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator(`[data-language="${language}"]`).click();
  await page.locator("#appShell.ready").waitFor();
  return { context, page, pageErrors };
}

async function layoutMetrics(page) {
  return page.evaluate(() => {
    const navRect = document.querySelector("#appNav").getBoundingClientRect();
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      navLeft: navRect.left,
      navRight: navRect.right,
      activeScreenCount: document.querySelectorAll(".screen.active").length,
      overflowingElements: [...document.querySelectorAll("body *")].map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, className: typeof el.className === "string" ? el.className : "", text: (el.textContent || "").trim().slice(0, 50), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
      }).filter(item => item.width > 0 && (item.left < -1 || item.right > window.innerWidth + 1)).slice(0, 12)
    };
  });
}

test("reflows without page-level horizontal scrolling at supported viewport sizes and languages", async t => {
  for (const viewport of VIEWPORTS) {
    for (const language of LANGUAGES) {
      await t.test(`${viewport.width}x${viewport.height} · ${language.name}`, async () => {
        const { context, page, pageErrors } = await startApp(viewport, language.code);
        try {
          const metrics = await layoutMetrics(page);
          assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1,
            `document overflows horizontally: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.bodyWidth <= metrics.viewportWidth + 1,
            `body overflows horizontally: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= metrics.viewportWidth + 1,
            `bottom navigation is outside the viewport: ${JSON.stringify(metrics)}`);
          assert.equal(metrics.activeScreenCount, 1);
          assert.deepEqual(pageErrors, []);
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("home tool layout uses compact multi-column cards on phone and tablet widths", async () => {
  for (const width of [360, 390, 430, 600]) {
    const { context, page } = await startApp({ width, height: 844 }, "my");
    try {
      const moneyGroup = page.locator(".home-tool-group").filter({ has: page.locator("[data-go='converter']") });
      const columns = await moneyGroup.locator(".home-actions").evaluate(element =>
        getComputedStyle(element).gridTemplateColumns.split(" ").filter(Boolean).length
      );
      assert.ok(columns >= 2, `home tools should show at least two columns at ${width}px; got ${columns}`);
      assert.equal(await page.locator(".home-action").count(), 8);
      assert.equal(await page.locator(".home-tool-group").count(), 4);
      assert.deepEqual(await page.locator(".home-tool-group").evaluateAll(groups => groups.map(group => group.dataset.toolGroup)), ["money", "personal", "time", "support"]);
      assert.equal(await moneyGroup.locator(".home-action").count(), 3);
      const personalGroup = page.locator(".home-tool-group").filter({ has: page.locator("[data-go='age']") });
      assert.equal(await personalGroup.locator(".home-action").count(), 2);
    } finally {
      await context.close();
    }
  }
});

test("keeps the interface usable when text is enlarged to 200% at 320 CSS pixels", async t => {
  for (const scale of [2]) {
    for (const language of LANGUAGES) {
      await t.test(`${scale * 100}% text · ${language.name}`, async () => {
        const { context, page } = await startApp({ width: 320, height: 640 }, language.code);
        try {
          await page.addStyleTag({ content: `html { font-size: ${scale * 100}% !important; }` });
          const metrics = await layoutMetrics(page);
          assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1,
            `text enlargement caused horizontal overflow: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= metrics.viewportWidth + 1,
            `bottom navigation moved outside the viewport: ${JSON.stringify(metrics)}`);
          const converterAction = await page.locator("#homeConverter").boundingBox();
          assert.ok(converterAction && converterAction.width > 0,
            "home converter action is not visible after text enlargement");
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("preserves 320 CSS-pixel reflow across high-density rendering", async t => {
  for (const dpr of [1, 2, 3, 4]) {
    for (const language of LANGUAGES) {
      await t.test(`DPR ${dpr} · ${language.name}`, async () => {
        const { context, page } = await startApp({ width: 320, height: 640 }, language.code, dpr);
        try {
          const metrics = await layoutMetrics(page);
          assert.equal(await page.evaluate(() => window.devicePixelRatio), dpr);
          assert.equal(metrics.viewportWidth, 320);
          assert.ok(metrics.documentWidth <= 321,
            `320 CSS-pixel reflow failed at DPR ${dpr}: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= 321,
            `bottom navigation is outside the CSS viewport: ${JSON.stringify(metrics)}`);
        } finally {
          await context.close();
        }
      });
    }
  }
});



test("explains currency results from the active manual rate in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="converter"]').first().click();
        await page.locator("#amount").fill("100");
        await page.locator("#manualRate").fill("55");
        await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
        const explanation = page.locator("#currencyExplanation");
        assert.equal(await explanation.isVisible(), true);
        assert.equal(await explanation.locator("summary").isVisible(), true);
        await explanation.locator("summary").click();
        const normalText = await page.locator("#currencyExplanationText").textContent();
        assert.match(normalText, /100/);
        assert.match(normalText, /55/);
        assert.match(normalText, /5,500/);
        await page.locator("#swapCurrencies").click();
        await page.locator("#amount").fill("5500");
        await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("100"));
        const reverseText = await page.locator("#currencyExplanationText").textContent();
        assert.match(reverseText, /÷/);
        assert.match(reverseText, /5,500/);
        assert.match(reverseText, /100/);
        await page.locator("#manualRate").fill("0");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when the rate is invalid");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when inputs become invalid");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("explains weight totals and INR / MMK conversion from active inputs in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="weight"]').first().click();
        const explanation = page.locator("#weightExplanation");
        await page.locator("#weightUnit").selectOption("kg");
        await page.locator("#weightCurrency").selectOption("INR");
        await page.locator("#weightUnitPrice").fill("100");
        await page.locator("#weightGrams").fill("2.5");
        await page.waitForFunction(() => document.querySelector("#weightINR").textContent.includes("250") || document.querySelector("#weightMMK").textContent.includes("250"));
        assert.equal(await explanation.isVisible(), true);
        await explanation.locator("summary").click();
        const baseText = await page.locator("#weightExplanationText").textContent();
        assert.match(baseText, /100/);
        assert.match(baseText, /2.5/);
        assert.match(baseText, /250/);
        assert.match(baseText, /INR|MMK/);
        await page.locator("#weightManualRate").fill("55");
        await page.waitForFunction(() => document.querySelector("#weightMMK").textContent.includes("13,750"));
        const convertedText = await page.locator("#weightExplanationText").textContent();
        assert.match(convertedText, /55/);
        assert.match(convertedText, /13,750/);
        assert.match(convertedText, /250/);
        await page.locator("#weightUnitPrice").fill("");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when the price is incomplete");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when inputs are incomplete");
        await page.locator("#weightUnitPrice").fill("100");
        await page.locator("#weightGrams").fill("2.5");
        await page.waitForFunction(() => document.querySelector("#weightExplanation").hidden === false);
        await page.locator("#weightReset").click();
        assert.equal(await explanation.isVisible(), false, "reset must hide the old explanation");
        assert.equal(await explanation.evaluate(node => node.open), false);
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("explains profit and loss from active buy, sell and quantity inputs in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="trade"]').first().click();
        const explanation = page.locator("#tradeExplanation");
        await page.locator("#buyRate").fill("100");
        await page.locator("#sellRate").fill("120");
        await page.locator("#tradeAmount").fill("3");
        await page.waitForFunction(() => document.querySelector("#plAmount").textContent.includes("60"));
        assert.equal(await explanation.isVisible(), true);
        await explanation.locator("summary").click();
        let detail = await page.locator("#tradeExplanationText").textContent();
        assert.match(detail, /120/);
        assert.match(detail, /100/);
        assert.match(detail, /3/);
        assert.match(detail, /60/);
        assert.match(detail, /20/);
        await page.locator("#sellRate").fill("90");
        await page.waitForFunction(() => document.querySelector("#plAmount").textContent.includes("-30"));
        detail = await page.locator("#tradeExplanationText").textContent();
        assert.match(detail, /-30/);
        assert.match(detail, /-10/);
        await page.locator("#sellRate").fill("");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when trade inputs are incomplete");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when trade inputs are incomplete");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("age calculator handles calendar dates in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="age"]').click();
        await page.locator("#screen-age.active").waitFor();
        await page.locator("#ageBirth").fill("2000-01-15");
        await page.locator("#ageAsOf").fill("2024-03-20");
        await page.waitForFunction(() => document.querySelector("#ageOutput").textContent.includes("24"));
        const result = await page.locator("#ageOutput").textContent();
        assert.match(result, /24/);
        assert.match(result, /2/);
        assert.match(result, /5/);
        await page.locator("#ageBirth").fill("2030-01-01");
        assert.equal(await page.locator("#ageOutput").textContent(), "—");
        assert.notEqual(await page.locator("#ageStatus").textContent(), "");
        await page.locator("#ageReset").click();
        assert.equal(await page.locator("#ageBirth").inputValue(), "");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("calendar month and date difference work in all supported languages",async t=>{
 for(const language of LANGUAGES){
  await t.test(language.name,async()=>{
   const {context,page,pageErrors}=await startApp({width:390,height:844},language.code);
   try{
    await page.locator('[data-go="calendar"]').click();
    await page.locator("#screen-calendar.active").waitFor();
    assert.equal(await page.locator("#calendarDays .calendar-day").count(),42);
    const calendarTable=page.locator(".calendar-table");
    assert.equal(await calendarTable.getAttribute("role"),"table");
    assert.equal(await calendarTable.getAttribute("aria-labelledby"),"calendarTitle");
    assert.equal(await page.locator("#calendarWeekdays [role=columnheader]").count(),7);
    assert.equal(await page.locator("#calendarDays > [role=row]").count(),6);
    assert.equal(await page.locator("#calendarDays [role=cell]").count(),42);
    for(const row of await page.locator("#calendarDays > [role=row]").all()){
     assert.equal(await row.locator('[role="cell"]').count(),7);
    }
    const before=await page.locator("#calendarMonthTitle").textContent();
    await page.locator("#calendarNext").click();
    const after=await page.locator("#calendarMonthTitle").textContent();
    assert.notEqual(after,before);
    await page.locator("#calendarFrom").fill("2024-02-28");
    await page.locator("#calendarTo").fill("2024-03-01");
    const result=await page.locator("#calendarDifferenceOutput").textContent();
    assert.match(result,/2|၂|२/);
    await page.locator("#calendarFrom").fill("");
    assert.notEqual(await page.locator("#calendarDifferenceStatus").textContent(),"");
    assert.deepEqual(pageErrors,[]);
   }finally{await context.close()}
  });
 }
});
test("local date and time utility displays the device clock in all languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="datetime"]').click();
        await page.locator("#screen-datetime.active").waitFor();
        await page.waitForFunction(() => /^\d{2}:\d{2}:\d{2}$/.test(document.querySelector("#localClock").textContent.trim()));
        assert.notEqual((await page.locator("#localDate").textContent()).trim(), "—");
        assert.notEqual((await page.locator("#localTimeZone").textContent()).trim(), "—");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("currency picker exposes a modal dialog, traps keyboard focus, and restores focus on close", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    const trigger = page.locator("#fromPicker");
    const dialog = page.locator("#currencyPicker");
    await trigger.focus();
    await trigger.click();
    await dialog.waitFor({ state: "visible" });
    assert.equal(await dialog.getAttribute("role"), "dialog");
    assert.equal(await dialog.getAttribute("aria-modal"), "true");
    assert.equal(await dialog.getAttribute("aria-hidden"), "false");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "currencySearch");

    // Shift+Tab moves from search to close, then wraps to the last currency option.
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "closePicker");
    await page.keyboard.press("Shift+Tab");
    assert.ok(await page.evaluate(() => document.querySelector("#currencyPicker").contains(document.activeElement)),
      "focus should remain inside the dialog when moving backwards from its first control");

    // Tab from the final option wraps back to the close control.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "closePicker");

    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await dialog.getAttribute("aria-hidden"), "true");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "fromPicker");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("keeps the installed PWA usable after the browser goes offline", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await page.locator('[data-language="en"]').click();
    await page.locator("#appShell.ready").waitFor();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (!registration.active) throw new Error("service worker is not active");
      const cacheName = (await caches.keys()).find(name => name.startsWith("orbit-currency-desk-"));
      if (!cacheName) throw new Error("ORBIT app-shell cache was not created");
      const cache = await caches.open(cacheName);
      const required = ["./", "./index.html", "./styles.css", "./manifest.webmanifest"];
      const missing = [];
      for (const path of required) {
        if (!await cache.match(new URL(path, registration.scope).href)) missing.push(path);
      }
      if (missing.length) throw new Error("missing app-shell cache entries: " + missing.join(", "));
    });

    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#appShell.ready").waitFor();
    assert.equal(await page.locator("#onboarding").evaluate(element => getComputedStyle(element).display), "none",
      "saved language selection should survive an offline reload");

    await page.locator('#appNav [data-go="converter"]').click();
    await page.locator("#amount").fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    assert.match(await page.locator("#converted").textContent(), /5,500\s+MMK/,
      "currency calculation should remain functional offline");

    await page.locator('#appNav [data-go="home"]').click();
    await page.locator('#screen-home [data-go="age"]').click();
    await page.locator("#ageBirth").fill("2000-01-01");
    await page.locator("#ageAsOf").fill("2020-01-01");
    assert.match(await page.locator("#ageOutput").textContent(), /20/);

    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("keeps saved history visible and reports storage failures for delete and clear", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const sample = {
      date: "2026-12-29T06:00:00.000Z",
      from: "USD",
      to: "MMK",
      rate: 4500,
      source: "Manual"
    };
    await page.evaluate(value => localStorage.setItem("orbit-rates", JSON.stringify([value])), sample);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#appShell.ready").waitFor();
    await page.locator('#appNav [data-go="history"]').click();
    await page.locator("#history [data-del]").waitFor();
    assert.equal(await page.locator("#history tr").count(), 1);

    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "orbit-rates") throw new DOMException("Storage is full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await page.locator("#history [data-del]").click();
    assert.equal(await page.locator("#history tr").count(), 1,
      "failed deletion must not remove the visible saved record");
    assert.notEqual((await page.locator("#historyStatus").textContent()).trim(), "",
      "failed deletion must announce the storage error");

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#clearHistory").click();
    assert.equal(await page.locator("#history tr").count(), 1,
      "failed clear must preserve the visible saved record");
    assert.notEqual((await page.locator("#historyStatus").textContent()).trim(), "",
      "failed clear must announce the storage error");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("deleting a filtered history row removes the matching original record only", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const records = [
      { date: "2026-12-27T10:00:00.000Z", from: "USD", to: "MMK", rate: 55, source: "Manual" },
      { date: "2026-12-28T10:00:00.000Z", from: "INR", to: "MMK", rate: 56, source: "Manual" },
      { date: "2026-12-29T10:00:00.000Z", from: "EUR", to: "MMK", rate: 57, source: "Manual" }
    ];
    await page.evaluate(records => localStorage.setItem("orbit-rates", JSON.stringify(records)), records);
    await page.locator('#appNav [data-go="history"]').click();
    await page.locator("#historySearch").fill("INR");
    assert.equal(await page.locator("#history tr").count(), 1);
    assert.match(await page.locator("#history tr").textContent(), /INR/);
    await page.locator("#history [data-del]").click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("orbit-rates")));
    assert.deepEqual(saved.map(item => item.from), ["USD", "EUR"]);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("age, calendar and local clock follow the device timezone", async t => {
  for (const timezoneId of ["Asia/Kolkata", "America/Los_Angeles", "Pacific/Kiritimati"]) {
    await t.test(timezoneId, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en", 1, timezoneId);
      try {
        const expected = await page.evaluate(() => {
          const now = new Date();
          const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
          return {
            date,
            day: String(now.getDate()),
            formattedDate: new Intl.DateTimeFormat("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(now),
            timezone: new Intl.DateTimeFormat("en-IN", { timeZoneName: "long" }).formatToParts(now).find(part => part.type === "timeZoneName")?.value
          };
        });
        assert.equal(await page.locator("#ageAsOf").inputValue(), expected.date);
        await page.locator('[data-go="calendar"]').first().click();
        await page.locator("#screen-calendar.active").waitFor();
        assert.equal(await page.locator('#calendarDays [aria-current="date"]').textContent(), expected.day);
        await page.locator('#appNav [data-go="home"]').click();
        await page.locator("#screen-home.active").waitFor();
        await page.locator('#screen-home [data-go="datetime"]').click();
        await page.locator("#screen-datetime.active").waitFor();
        assert.equal(await page.locator("#localDate").textContent(), expected.formattedDate);
        assert.equal(await page.locator("#localTimeZone").textContent(), expected.timezone);
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("screen navigation moves keyboard focus to the destination heading", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#screen-home [data-go="converter"]').click();
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#screen-converter h2")), true,
      "opening a tool should move focus to its heading");
    assert.equal(await page.locator("#screen-converter h2").getAttribute("tabindex"), "-1");

    await page.locator('#appNav [data-go="settings"]').click();
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#screen-settings h2")), true,
      "bottom navigation should move focus to the destination heading");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});



test("calendar feature renders months and calculates date-only differences", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('[data-go="calendar"]').first().click();
    const title = page.locator("#calendarMonthTitle");
    const initialMonth = await title.textContent();
    await page.locator("#calendarFrom").fill("2024-02-28");
    await page.locator("#calendarTo").fill("2024-03-01");
    await page.waitForFunction(() => document.querySelector("#calendarDifferenceOutput").textContent.includes("2"));
    assert.match(await page.locator("#calendarDifferenceOutput").textContent(), /2/);

    await page.locator("#calendarFrom").fill("2024-03-01");
    await page.locator("#calendarTo").fill("2024-02-28");
    await page.waitForFunction(() => document.querySelector("#calendarDifferenceOutput").textContent.includes("2"));

    await page.locator("#calendarNext").click();
    const nextMonth = await title.textContent();
    assert.notEqual(nextMonth, initialMonth);
    await page.locator("#calendarPrev").click();
    assert.equal(await title.textContent(), initialMonth);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("date and time feature updates local clock, date and timezone", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('[data-go="datetime"]').first().click();
    await page.waitForFunction(() =>
      document.querySelector("#localClock").textContent.trim() !== "" &&
      document.querySelector("#localDate").textContent.trim() !== ""
    );
    assert.notEqual((await page.locator("#localTimeZone").textContent()).trim(), "");
    assert.notEqual((await page.locator("#localClock").textContent()).trim(), "—");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("keeps every primary tool screen within a narrow viewport at 200% text size", async t => {
  const screens = ["converter", "weight", "trade", "age", "datetime", "calendar", "market", "history", "settings"];
  for (const language of LANGUAGES) {
    for (const screen of screens) {
      await t.test(`${language.name} · ${screen}`, async () => {
        const { context, page, pageErrors } = await startApp({ width: 320, height: 640 }, language.code);
        try {
          await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
          const navigation = ["trade", "age", "datetime", "calendar", "market"].includes(screen)
            ? `#screen-home [data-go="${screen}"]`
            : `#appNav [data-go="${screen}"]`;
          await page.locator(navigation).click();
          await page.locator(`#screen-${screen}.active`).waitFor();
          const metrics = await page.evaluate(() => {
            const controls = [...document.querySelectorAll(
              ".screen.active button, .screen.active input, .screen.active select, .screen.active textarea, #appNav button"
            )].filter(element => {
              const style = getComputedStyle(element);
              return style.display !== "none" && style.visibility !== "hidden" &&
                element.getAttribute("aria-hidden") !== "true" &&
                element.getAttribute("tabindex") !== "-1";
            }).map(element => {
              const rect = element.getBoundingClientRect();
              return {
                id: element.id || element.getAttribute("aria-label") || element.textContent.trim().slice(0, 32),
                left: Math.round(rect.left),
                right: Math.round(rect.right),
                width: Math.round(rect.width)
              };
            });
            return {
              viewportWidth: window.innerWidth,
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: document.body.scrollWidth,
              controls
            };
          });
          assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1,
            `page overflows at 320 CSS px: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.bodyWidth <= metrics.viewportWidth + 1,
            `body overflows at 320 CSS px: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.controls.every(control =>
            control.width > 0 && control.left >= -1 && control.right <= metrics.viewportWidth + 1
          ), `a visible control is clipped or unreachable: ${JSON.stringify(metrics.controls)}`);
          assert.deepEqual(pageErrors, []);
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("worked calculation disclosure is keyboard operable with a visible focus indicator in all languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('#screen-home [data-go="converter"]').click();
        await page.locator("#amount").fill("100");
        await page.locator("#manualRate").fill("55");
        await page.locator("#currencyExplanation").waitFor({ state: "visible" });

        // Filling the rate leaves focus on that input; the next Tab reaches the summary.
        assert.equal(await page.evaluate(() => document.activeElement.id), "manualRate");
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.activeElement.id), "currencyExplanationTitle");

        const focusStyle = await page.locator("#currencyExplanationTitle").evaluate(element => {
          const style = getComputedStyle(element);
          return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
        });
        assert.equal(focusStyle.outlineStyle, "solid");
        assert.ok(parseFloat(focusStyle.outlineWidth) >= 2,
          "keyboard focus must remain clearly visible on the explanation control");

        await page.keyboard.press("Enter");
        assert.equal(await page.locator("#currencyExplanation").evaluate(element => element.open), true,
          "Enter should expand the worked explanation");
        await page.keyboard.press("Space");
        assert.equal(await page.locator("#currencyExplanation").evaluate(element => element.open), false,
          "Space should collapse the worked explanation");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("reduced-motion preference suppresses non-essential interface motion", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
    const motion = await page.locator(".home-action").first().evaluate(element => {
      const style = getComputedStyle(element);
      return {
        transitionDuration: style.transitionDuration.split(",").map(value => parseFloat(value) || 0),
        scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior
      };
    });
    assert.ok(motion.transitionDuration.every(seconds => seconds <= 0.01),
      "decorative transitions should be disabled or reduced to an imperceptible duration");
    assert.equal(motion.scrollBehavior, "auto");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("production navigation remains keyboard operable and moves focus to the selected screen", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const converterNav = page.locator('#appNav [data-go="converter"]');
    await converterNav.focus();
    await page.keyboard.press("Enter");
    await page.locator("#screen-converter.active").waitFor();
    assert.equal(await page.locator("#navConverter").evaluate(element => element.parentElement.getAttribute("aria-current")), "page");
    assert.equal(await page.evaluate(() => document.activeElement?.closest(".screen")?.id), "screen-converter",
      "Keyboard navigation should move focus into the selected screen");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("currency picker traps keyboard focus, closes on Escape, and restores its opener", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.locator("#screen-converter.active").waitFor();
    const opener = page.locator("#fromPicker");
    const dialog = page.locator("#currencyPicker");
    await opener.focus();
    await page.keyboard.press("Enter");
    await page.locator("#currencySearch").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.id), "currencySearch");
    assert.equal(await dialog.getAttribute("aria-hidden"), "false");
    assert.equal(await opener.getAttribute("aria-expanded"), "true");

    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "closePicker");
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.currency), "KWD",
      "Shift+Tab from the first dialog control should wrap to the last currency option");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "closePicker",
      "Tab from the last dialog control should wrap to the first dialog control");

    await page.keyboard.press("Escape");
    assert.equal(await dialog.getAttribute("aria-hidden"), "true");
    assert.equal(await opener.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "fromPicker",
      "Closing the dialog should restore focus to the control that opened it");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});
