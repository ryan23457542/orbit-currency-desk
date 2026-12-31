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
  // The app shell becomes ready before the two-frame companion placement pass.
  // Wait for its measured position so geometry checks and screenshots never
  // capture the unsafe CSS fallback corner during the initial transition.
  await page.locator('#virtualCompanionTrigger[data-position-ready="true"]').waitFor({ state: "attached" });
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
      const homeCharacterImage = await page.locator(".home-character img").evaluate(image => ({
        width: image.getBoundingClientRect().width,
        height: image.getBoundingClientRect().height,
        decoded: image.complete && image.naturalWidth > 0
      }));
      assert.ok(homeCharacterImage.width > 0 && homeCharacterImage.width <= 68 &&
        homeCharacterImage.height > 0 && homeCharacterImage.height <= 68 && homeCharacterImage.decoded,
        `home character artwork must stay within its responsive display frame at ${width}px: ${JSON.stringify(homeCharacterImage)}`);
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



test("shows a separate interactive 2.5D virtual companion alongside the static character gallery", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    const companion = page.locator("#virtualCompanion");
    const trigger = page.locator("#virtualCompanionTrigger");
    const card = page.locator("#virtualCompanionCard");
    await assert.doesNotReject(() => companion.waitFor({ state: "visible" }));
assert.equal(await page.locator("#virtualCompanionAvatar").getAttribute("src"),
      "assets/characters/Orbi/Orbi.webp");
    const styles = await trigger.evaluate(element => {
      const style = getComputedStyle(element);
      return { position: getComputedStyle(element.parentElement).position, zIndex: getComputedStyle(element.parentElement).zIndex,
        animation: getComputedStyle(element.querySelector("img")).animationName, transform: style.transform,
        borderWidth: style.borderWidth, backgroundColor: style.backgroundColor,
        imageWidth: element.querySelector("img").getBoundingClientRect().width,
        imageHeight: element.querySelector("img").getBoundingClientRect().height };
    });
    assert.equal(styles.position, "fixed");
    assert.ok(Number(styles.zIndex) >= 40);
    assert.equal(styles.animation, "none", "the companion should stay still after its one-time entrance");
    assert.equal(styles.borderWidth, "0px", "the floating character must not sit inside a circular border");
    assert.equal(styles.backgroundColor, "rgba(0, 0, 0, 0)", "the character trigger must have no enclosing background");
    assert.ok(styles.imageHeight > styles.imageWidth, "the assistant artwork must show a full-body portrait, not a square avatar");
    const roleChecks = [
      { button: '#appNav [data-go="weight"]', role: "guide", image: "Milo.webp" },
      { button: '#appNav [data-go="settings"]', role: "help", image: "Tiko.webp" },
      { button: '#appNav [data-go="home"]', role: "welcome", image: "Orbi.webp" }
    ];
    for (const item of roleChecks) {
      await page.locator(item.button).click();
      await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
      assert.equal(await companion.getAttribute("data-role"), item.role,
        `companion role did not update for ${item.button}`);
      assert.ok((await page.locator("#virtualCompanionAvatar").getAttribute("src")).endsWith(item.image),
        `companion artwork did not update for ${item.button}`);
      const geometry = await trigger.evaluate(element => {
        const r = element.getBoundingClientRect();
        const nav = document.querySelector("#appNav")?.getBoundingClientRect();
        return { right: r.right, bottom: r.bottom, navTop: nav?.top ?? innerHeight };
      });
      assert.ok(geometry.right <= 390, `companion exceeds viewport: ${JSON.stringify(geometry)}`);
      assert.ok(geometry.bottom < geometry.navTop,
        `companion overlaps bottom navigation: ${JSON.stringify(geometry)}`);
    }
    await trigger.click();
    await card.waitFor({ state: "visible" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionClose",
      "opening the assistant should move focus to its close control");
    await page.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger",
      "Escape should close the assistant and restore focus to its trigger");

    await trigger.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionClose");
    await page.locator("#virtualCompanionClose").click();
    await card.waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger",
      "closing the assistant should restore focus to its trigger");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("floating companion keeps role-aware feedback without covering completed results", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true);
    const trigger=page.locator("#virtualCompanionTrigger"),card=page.locator("#virtualCompanionCard");
    await page.locator("#amount").focus();
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.role === "guide");
    assert.equal(await page.locator("#virtualCompanionName").textContent(),"Milo");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/Milo/);
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"),"listening");
    if (await card.isVisible()) assert.equal(await card.getAttribute("data-collision-safe"),"true");
    else assert.equal(await trigger.evaluate(node=>getComputedStyle(node).visibility),"hidden",
      "when no collision-free companion position exists, keep the calculator unobstructed");
    await page.locator("#amount").fill("100");
    await card.waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("aria-expanded"),"false",
      "the companion should step aside as soon as the user starts entering a value");
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"),null,
      "typing must not trigger a thinking animation or repeated companion response");
    const messageAfterEditing=await page.locator("#virtualCompanionText").textContent();
    await page.locator("#amount").fill("125");
    assert.equal(await page.locator("#virtualCompanionText").textContent(),messageAfterEditing,
      "further input edits must not rewrite companion dialogue");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(()=>document.querySelector("#converted").textContent.includes("6,875"));
    await page.waitForFunction(()=>document.querySelector("#virtualCompanion").dataset.role==="success"&&document.querySelector("#virtualCompanion").dataset.action==="result");
    assert.equal(await page.locator("#virtualCompanionName").textContent(),"Nora");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/Nora/);
    assert.equal(await card.isVisible(),false);
    assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    const companionGeometry=await trigger.evaluate(node=>{
      const r=node.getBoundingClientRect();
      const protectedNodes=[...document.querySelectorAll(".screen.active .result,.screen.active .status,#appNav,.screen.active input,.screen.active select,.screen.active textarea")];
      return {visibility:getComputedStyle(node).visibility,rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom},
        overlaps:protectedNodes.filter(item=>item.getClientRects().length).some(item=>{
          const p=item.getBoundingClientRect();
          return r.left<p.right&&r.right>p.left&&r.top<p.bottom&&r.bottom>p.top;
        })};
    });
    if(companionGeometry.visibility!=="hidden"){
      assert.equal(companionGeometry.overlaps,false,
        `visible companion must not cover the completed result or controls: ${JSON.stringify(companionGeometry)}`);
      await trigger.click();
      if(await card.isVisible()){
        assert.equal(await card.getAttribute("data-collision-safe"),"true",
          "reopening after a result must re-check the dialogue card position");
        const cardOverlaps=await card.evaluate(node=>{
          const r=node.getBoundingClientRect();
          const protectedNodes=[...document.querySelectorAll(".screen.active .result,.screen.active .status,#appNav,.screen.active input,.screen.active select,.screen.active textarea")];
          return protectedNodes.filter(item=>item.getClientRects().length).some(item=>{
            const p=item.getBoundingClientRect();
            return r.left<p.right&&r.right>p.left&&r.top<p.bottom&&r.bottom>p.top;
          });
        });
        assert.equal(cardOverlaps,false,"reopened dialogue must not cover results or controls");
      }else{
        assert.equal(await trigger.getAttribute("aria-expanded"),"false",
          "if no safe dialogue position exists, reopening must fail closed");
      }
    }
    assert.deepEqual(pageErrors,[]);
  } finally { await context.close(); }
});

test("screen character hand-offs keep the legacy dock hidden and update the role", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.waitForFunction(() => document.querySelector("#characterDock").hidden);
    assert.equal(await page.locator("#characterName").textContent(), "Orbi");
    await page.locator('[data-go="weight"]').first().click();
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true);
    assert.equal(await page.locator("#characterDock").getAttribute("data-screen"), "weight");
    assert.equal(await page.locator("#characterName").textContent(), "Milo");
    assert.equal(await page.locator("#characterAvatar").getAttribute("src"), "assets/characters/Milo/Milo.webp");
    await page.locator('[data-go="settings"]').first().click();
    assert.equal(await page.locator("#characterName").textContent(), "Tiko");
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true);
    await page.locator("#settingsLanguage").selectOption("en");
    assert.equal(await page.locator("#characterName").textContent(), "Tiko");
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("explains currency results from the active manual rate in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        const trigger = page.locator("#virtualCompanionTrigger");
    await page.waitForFunction(() => {
      const shell = document.querySelector("#appShell");
      const trigger = document.querySelector("#virtualCompanionTrigger");
      const rect = trigger.getBoundingClientRect();
      return shell.classList.contains("ready") && rect.width > 0 && rect.height > 0 &&
        Number.isFinite(rect.left) && rect.top < window.innerHeight;
    });
    const initialTrigger = await trigger.boundingBox();
    const headerBefore = await page.locator("header.top").boundingBox();
    assert.ok(initialTrigger && headerBefore &&
      !(initialTrigger.x < headerBefore.x + headerBefore.width && initialTrigger.x + initialTrigger.width > headerBefore.x &&
        initialTrigger.y < headerBefore.y + headerBefore.height && initialTrigger.y + initialTrigger.height > headerBefore.y),
      `companion must be placed after onboarding without covering the header: ${JSON.stringify({ initialTrigger, headerBefore })}`);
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


test("normalizes the visible full-body size of all four floating characters", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const cases = [
      { button: '#appNav [data-go="home"]', file: "Orbi.webp" },
      { button: '#appNav [data-go="converter"]', file: "Milo.webp" },
      { button: '#appNav [data-go="settings"]', file: "Tiko.webp" }
    ];
    const sizes = [];
    for (const item of cases) {
      await page.locator(item.button).click();
      await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
      const avatar = page.locator("#virtualCompanionAvatar");
      await page.waitForFunction(file => {
        const image = document.querySelector("#virtualCompanionAvatar");
        return image.complete && image.dataset.visualFit === "ready" && image.dataset.visualFitSrc?.endsWith(file) && image.src.endsWith(file);
      }, item.file);
      if (item.file === "Tiko.webp" && sizes.some(size => size.file === "Tiko.webp")) continue;
      const metrics = await avatar.evaluate(image => {
        const box = { width: image.offsetWidth, height: image.offsetHeight };
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
        for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
          if (data[(y * canvas.width + x) * 4 + 3] > 20) {
            left = Math.min(left, x); top = Math.min(top, y);
            right = Math.max(right, x); bottom = Math.max(bottom, y);
          }
        }
        const scaleX = box.width / image.naturalWidth, scaleY = box.height / image.naturalHeight;
        return {
          width: (right - left + 1) * scaleX,
          height: (bottom - top + 1) * scaleY,
          fitBoxWidth: Number(image.dataset.visualFitBoxWidth),
          fitBoxHeight: Number(image.dataset.visualFitBoxHeight),
          actualBoxWidth: image.parentElement.clientWidth,
          actualBoxHeight: image.parentElement.clientHeight
        };
      });
      sizes.push({ file: item.file, ...metrics });
    }
    await page.locator("#virtualCompanionAvatar").evaluate(image => {
      image.src = "assets/characters/Nora/Nora.webp";
    });
    await page.waitForFunction(() => {
      const image = document.querySelector("#virtualCompanionAvatar");
      return image.complete && image.dataset.visualFit === "ready" && image.dataset.visualFitSrc?.endsWith("Nora.webp") && image.src.endsWith("Nora.webp");
    });
    const nora = await page.locator("#virtualCompanionAvatar").evaluate(image => {
      const box = { width: image.offsetWidth, height: image.offsetHeight };
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] > 20) {
          left = Math.min(left, x); top = Math.min(top, y);
          right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
      return { file: "Nora.webp", width: (right-left+1)*box.width/image.naturalWidth,
        height: (bottom-top+1)*box.height/image.naturalHeight,
        fitBoxWidth: Number(image.dataset.visualFitBoxWidth),
        fitBoxHeight: Number(image.dataset.visualFitBoxHeight),
        actualBoxWidth: image.parentElement.clientWidth,
        actualBoxHeight: image.parentElement.clientHeight };
    });
    sizes.push(nora);
    const unique = [...new Map(sizes.map(item => [item.file, item])).values()];
    assert.equal(unique.length, 4, "expected to measure Orbi, Milo, Tiko and Nora");
    const heights = unique.map(item => item.height);
    assert.ok(unique.every(item => item.fitBoxWidth === item.actualBoxWidth && item.fitBoxHeight === item.actualBoxHeight),
      `each character must be fitted using the visible trigger's measured box: ${JSON.stringify(unique)}`);
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 3,
      `visible character heights should be normalized within 3px: ${JSON.stringify(unique)}`);
    const visualWidthLimit = await page.locator("#virtualCompanionTrigger").evaluate(trigger => trigger.clientWidth * .90);
    assert.ok(unique.every(item => item.width <= visualWidthLimit + 1),
      `no character should exceed 90% of the available visual width (${visualWidthLimit}px): ${JSON.stringify(unique)}`);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("character gallery and virtual companion reference only character artwork", async () => {
 const {context,page,pageErrors}=await startApp({width:390,height:844},"en");
 try {
  const result=await page.evaluate(()=>{const images=[...document.querySelectorAll(".character-gallery-image")];return {count:images.length,sources:images.map(x=>new URL(x.getAttribute("src"),location.href).pathname),companion:new URL(document.querySelector("#virtualCompanionAvatar").getAttribute("src"),location.href).pathname,animations:images.map(x=>getComputedStyle(x).animationName)};});
  assert.equal(result.count,4);
  assert.deepEqual(result.sources.map(x=>x.split("/").pop()),["Orbi.webp","Milo.webp","Nora.webp","Tiko.webp"]);
  assert.ok(result.sources.every(x=>x.includes("/assets/characters/")));
  assert.ok(result.companion.includes("/assets/characters/"));
  assert.ok(result.animations.every(x=>x==="none"));
  assert.deepEqual(pageErrors,[]);
 } finally {await context.close();}
});

test("virtual companion avoids home actions and trade form controls", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    const trigger = page.locator("#virtualCompanionTrigger");
    const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const homeActions = await page.locator("#screen-home .home-action").all();
    const triggerBounds = await trigger.boundingBox();
    for (const action of homeActions) {
      const bounds = await action.boundingBox();
      assert.ok(bounds && triggerBounds && !overlaps(triggerBounds, bounds), `companion must avoid home action ${await action.innerText()}`);
    }
    await page.locator('[data-go="trade"]').first().click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    await page.locator("#tradeAmount").focus();
    const triggerVisibleAfterTrade = await trigger.evaluate(node => getComputedStyle(node).visibility === "visible");
    if (triggerVisibleAfterTrade) {
      const triggerBoundsAfterTrade = await trigger.boundingBox();
      for (const selector of ["#screen-trade .result", "#buyRate", "#sellRate", "#tradeAmount",
        "#buyRateLabel", "#sellRateLabel", "#tradeAmountLabel", "#tradePairHint", "#spreadLine"]) {
        const bounds = await page.locator(selector).evaluate(node => {
          const range = node.tagName === "LABEL" ? document.createRange() : null;
          if (range) range.selectNodeContents(node);
          const rects = range ? [...range.getClientRects()] : [node.getBoundingClientRect()];
          return rects.filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
            x: rect.x, y: rect.y, width: rect.width, height: rect.height
          }));
        });
        assert.ok(bounds.length && triggerBoundsAfterTrade &&
          bounds.every(rect => !overlaps(triggerBoundsAfterTrade, rect)),
          `companion must avoid visible content in \${selector} after screen navigation: \${JSON.stringify(bounds)}`);
      }
    }
    const card = page.locator("#virtualCompanionCard");
    if (await card.isVisible()) {
      const cardBounds = await card.boundingBox();
      for (const selector of ["#buyRate", "#sellRate", "#tradeAmount", "#buyRateLabel", "#sellRateLabel", "#tradeAmountLabel"]) {
        const bounds = await page.locator(selector).evaluate(node => {
          const range = node.tagName === "LABEL" ? document.createRange() : null;
          if (range) range.selectNodeContents(node);
          const rects = range ? [...range.getClientRects()] : [node.getBoundingClientRect()];
          return rects.filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
            x: rect.x, y: rect.y, width: rect.width, height: rect.height
          }));
        });
        assert.ok(bounds.length && cardBounds && bounds.every(rect => !overlaps(cardBounds, rect)),
          `dialogue card must avoid visible content in \${selector}`);
      }
    }
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("keeps a safe companion trigger available when its dialogue cannot be placed", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    await page.evaluate(() => {
      const verifiedAvatarPoint = { ...companionPoint };
      companionSafe = () => false;
      findCompanionSpot = () => verifiedAvatarPoint;
      positionCompanionCard = () => false;
    });
    await page.locator("#amount").focus();
    const trigger = page.locator("#virtualCompanionTrigger");
    const card = page.locator("#virtualCompanionCard");
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.role === "guide");
    assert.equal(await card.isVisible(), false, "dialogue must fail closed without a safe card position");
    assert.equal(await trigger.evaluate(node => getComputedStyle(node).visibility), "visible",
      "a separately verified safe avatar position should remain available");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    const geometry = await trigger.evaluate(node => {
      const r = node.getBoundingClientRect();
      return { left:r.left, top:r.top, right:r.right, bottom:r.bottom };
    });
    assert.ok(geometry.left >= 0 && geometry.top >= 0 &&
      geometry.right <= 390 && geometry.bottom <= 844,
      `visible trigger must remain inside the viewport: ${JSON.stringify(geometry)}`);
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("handles a viewport with no safe companion position without runtime errors", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.evaluate(() => {
      const header = document.querySelector("header.top");
      header.style.cssText += ";position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none";
    });
    await page.locator('[data-go="age"]').click();
    await page.locator("#ageBirth").fill("2000-01-15");
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    assert.equal(await page.locator("#virtualCompanionTrigger").evaluate(node => getComputedStyle(node).visibility), "hidden",
      "the companion must remain hidden when every candidate position is obstructed");
    assert.deepEqual(pageErrors, [], "missing safe positions must not cause null-reference errors");
  } finally {
    await context.close();
  }
});

test("restores a hidden companion trigger after a later screen has a safe position", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.evaluate(() => {
      const header = document.querySelector("header.top");
      header.style.cssText += ";position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none";
    });
    await page.locator('[data-go="age"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    const trigger = page.locator("#virtualCompanionTrigger");
    assert.equal(await trigger.evaluate(node => getComputedStyle(node).visibility), "hidden",
      "the trigger must stay hidden while every avatar position is obstructed");

    await page.evaluate(() => document.querySelector("header.top").removeAttribute("style"));
    await page.locator('.nav-item[data-go="settings"]').click();
    await page.waitForFunction(() => {
      const node = document.querySelector("#virtualCompanionTrigger");
      return node.dataset.positionReady === "true" && getComputedStyle(node).visibility === "visible";
    });
    const geometry = await trigger.evaluate(node => {
      const r = node.getBoundingClientRect();
      return { left:r.left, top:r.top, right:r.right, bottom:r.bottom };
    });
    assert.ok(geometry.left >= 0 && geometry.top >= 0 &&
      geometry.right <= 390 && geometry.bottom <= 844,
      `recovered trigger must remain inside the viewport: ${JSON.stringify(geometry)}`);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("screen transitions reset transient companion state and select the new screen character", async () => {
  const { context, page, pageErrors } = await startApp({ width: 768, height: 1024 }, "en");
  try {
    await page.locator('#screen-home [data-go="converter"]').click();
    const trigger = page.locator("#virtualCompanionTrigger");
    const card = page.locator("#virtualCompanionCard");
    await page.locator("#amount").focus();
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.role === "guide");
    assert.equal(await card.isVisible(), true, "focus help should open before the transition");
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"), "listening");

    await page.locator('#appNav [data-go="settings"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.role === "help");
    assert.equal(await card.isVisible(), false, "screen changes must close stale dialogue");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"), null,
      "screen changes must clear the previous transient presentation action");
    assert.equal(await page.locator("#virtualCompanionName").textContent(), "Tiko");
    assert.match(await page.locator("#virtualCompanionText").textContent(), /Tiko|help|setting/i);
    assert.match(await page.locator("#virtualCompanionAvatar").getAttribute("src"), /Tiko\.webp$/);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("floating companion follows the registered character adapter on every screen", async () => {
  const { context, page, pageErrors } = await startApp({ width: 768, height: 1024 }, "en");
  try {
    const expected = [
      ["home", "orbi", "welcome"],
      ["converter", "milo", "guide"],
      ["weight", "milo", "guide"],
      ["trade", "tiko", "help"],
      ["history", "tiko", "help"],
      ["market", "tiko", "help"],
      ["age", "milo", "guide"],
      ["datetime", "tiko", "help"],
      ["calendar", "milo", "guide"],
      ["settings", "tiko", "help"]
    ];
    for (const [screen, characterId, role] of expected) {
      await page.evaluate(screenName => {
        const navItem = document.querySelector('#appNav [data-go="' + screenName + '"]');
        if (navItem) navItem.click();
        else goScreen(screenName);
      }, screen);
      // Navigation can immediately recalculate populated tools and present Nora's
      // result state. Exercise the active screen's focus reaction explicitly so
      // this assertion verifies the registered screen speaker, not result phase.
      await page.evaluate(screenName => {
        const screenElement = document.querySelector("#screen-" + screenName);
        companionReact(screenElement, "focus");
      }, screen);
      await page.waitForFunction(expectedRole => document.querySelector("#virtualCompanion").dataset.role === expectedRole, role);
      const registered = await page.evaluate(id => {
        const profile = window.ORBITCharacterRegistry.get(id);
        return { name: profile.name, assetPath: profile.assetPath, speaker: profile.speaker };
      }, characterId);
      assert.equal(registered.speaker, role, screen + " adapter role should match the registered profile");
      assert.equal(await page.locator("#virtualCompanionName").textContent(), registered.name,
        screen + " should render the registered character name");
      assert.equal(await page.locator("#virtualCompanionAvatar").getAttribute("src"), registered.assetPath,
        screen + " should render the registered artwork path");

      // Result presentation must also resolve Nora through the registry rather
      // than a second role-to-name or role-to-asset mapping.
      await page.evaluate(screenName => companionReact(document.querySelector("#screen-" + screenName), "result"), screen);
      await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.role === "success");
      const nora = await page.evaluate(() => {
        const profile = window.ORBITCharacterRegistry.get("nora");
        return { name: profile.name, assetPath: profile.assetPath };
      });
      assert.equal(await page.locator("#virtualCompanionName").textContent(), nora.name);
      assert.equal(await page.locator("#virtualCompanionAvatar").getAttribute("src"), nora.assetPath);

      await page.evaluate(screenName => companionReact(document.querySelector("#screen-" + screenName), "focus"), screen);
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#virtualCompanionCard").isVisible(), false, screen + " should close the explicit identity-check dialogue cleanly");
    }
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("virtual companion offers focus help, then stays quiet while the user edits", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('[data-go="converter"]').first().click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    const amount=page.locator("#amount"),trigger=page.locator("#virtualCompanionTrigger"),card=page.locator("#virtualCompanionCard");
    await amount.focus();
    await page.waitForFunction(()=>document.querySelector("#virtualCompanion").dataset.role==="guide");
    assert.equal(await page.locator("#virtualCompanionName").textContent(),"Milo");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/ဒီအဆင့်ကို အေးအေးဆေးဆေး ဆက်လုပ်နိုင်ပါတယ်။ လိုအပ်ရင် Milo ကူညီပေးမယ်။/);
    if(await card.isVisible()) assert.equal(await card.getAttribute("data-collision-safe"),"true");
    else assert.equal(await trigger.evaluate(node=>getComputedStyle(node).visibility),"hidden");
    const focusMessage=await page.locator("#virtualCompanionText").textContent();
    await amount.fill("100");
    await card.waitFor({state:"hidden"});
    assert.equal(await page.locator("#virtualCompanionText").textContent(),focusMessage,
      "typing must not replace the initial help message with a thinking response");
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"),null);
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(()=>document.querySelector("#converted").textContent.includes("5,500"));
    await page.waitForFunction(()=>document.querySelector("#virtualCompanion").dataset.action==="result");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/တွက်ချက်ပြီးပါပြီ/);
    assert.deepEqual(pageErrors,[]);
  } finally { await context.close(); }
});

test("virtual companion can reopen safe help after a result and restore keyboard focus", async () => {
  const { context, page, pageErrors } = await startApp({ width: 768, height: 1024 }, "en");
  try {
    await page.locator('#screen-home [data-go="converter"]').click();
    await page.locator("#amount").fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.action === "result");
    const trigger = page.locator("#virtualCompanionTrigger");
    const card = page.locator("#virtualCompanionCard");
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#virtualCompanionTrigger")).visibility === "visible");
    assert.equal(await card.isVisible(), false, "result feedback must not cover the completed calculation");
    await trigger.click();
    assert.equal(await card.isVisible(), true, "the user should be able to request help again after a result");
    assert.equal(await card.getAttribute("data-collision-safe"), "true");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionClose",
      "opening help should move keyboard focus into the dialogue");
    await page.keyboard.press("Escape");
    assert.equal(await card.isVisible(), false, "Escape should close the reopened dialogue");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger",
      "closing help should restore focus to its trigger");
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("virtual companion can be dragged without blocking calculator inputs", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    const trigger = page.locator("#virtualCompanionTrigger");
    const input = page.locator("#amount");
    const start = await trigger.boundingBox();
    const target = await input.boundingBox();
    assert.ok(start && target, "companion and calculator input should be visible");
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => {
      const companion = document.querySelector("#virtualCompanionTrigger");
      if (getComputedStyle(companion).visibility === "hidden") return true;
      const bounds = companion.getBoundingClientRect();
      const field = document.querySelector("#amount").getBoundingClientRect();
      return !(bounds.left < field.right && bounds.right > field.left &&
        bounds.top < field.bottom && bounds.bottom > field.top);
    }, null, { timeout: 5000 });
    const remainsVisible = await trigger.evaluate(node => getComputedStyle(node).visibility !== "hidden");
    if (remainsVisible) {
      const moved = await trigger.boundingBox();
      const header = await page.locator("header.top").boundingBox();
      assert.ok(moved && header && !(moved.x < header.x + header.width && moved.x + moved.width > header.x &&
        moved.y < header.y + header.height && moved.y + moved.height > header.y),
        `visible companion must not cover the app header: ${JSON.stringify({ moved, header })}`);
    }
    await input.fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    assert.match(await page.locator("#converted").textContent(), /5,500\s+MMK/);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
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

test("localizes virtual companion controls in English and Myanmar", async t => {
  const expected = [
    { code: "en", open: "Open ORBIT virtual assistant", close: "Close" },
    { code: "my", open: "ORBIT အကူအညီပေးသူကို ဖွင့်ရန်", close: "ပိတ်ရန်" },
  ];
  for (const language of expected) {
    await t.test(language.code, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        const trigger = page.locator("#virtualCompanionTrigger");
        const card = page.locator("#virtualCompanionCard");
        assert.equal(await trigger.getAttribute("aria-label"), language.open);
        await trigger.click();
        if(await card.isVisible()){
          assert.equal(await trigger.getAttribute("aria-expanded"), "true");
          assert.equal(await card.getAttribute("data-collision-safe"), "true",
            "dialogue may open only when its position is collision-safe");
          assert.equal(await page.locator("#virtualCompanionClose").getAttribute("aria-label"), language.close);
          await page.locator("#virtualCompanionClose").click();
          await card.waitFor({ state: "hidden" });
          assert.equal(await trigger.getAttribute("aria-expanded"), "false");
          assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger");
        }else{
          assert.equal(await trigger.getAttribute("aria-expanded"), "false",
            "when no safe dialogue position exists, the assistant must remain closed");
        }
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("living companion stays still at rest and uses only explicit interaction reactions", async () => {
  // At narrow phone widths the collision policy may correctly hide the companion.
  // Use a roomy mobile/tablet viewport to validate the visible motion states.
  const { context, page, pageErrors } = await startApp({ width: 768, height: 1024 }, "en");
  try {
    const trigger = page.locator("#virtualCompanionTrigger");
    const avatar = page.locator("#virtualCompanionAvatar");
    await page.locator('#screen-home [data-go="converter"]').click();
    await page.locator("#virtualCompanionTrigger[data-position-ready=\"true\"]").waitFor({ state: "visible" });
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#virtualCompanionAvatar")).animationName !== "companion-enter-once");
    assert.equal(await avatar.evaluate(node => getComputedStyle(node).animationName), "none",
      "the companion should remain still after its one-time entrance rather than loop or bob");
    await page.locator("#amount").focus();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.action === "listening");
    assert.equal(await avatar.evaluate(node => getComputedStyle(node).animationName), "orbit-companion-attend");

    await page.locator("#amount").fill("125");
    await page.locator("#virtualCompanionCard").waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("data-action"), null,
      "editing should dismiss the companion instead of starting a thinking reaction");
    assert.notEqual(await avatar.evaluate(node => getComputedStyle(node).animationName), "orbit-companion-think",
      "the character should not animate over the user's active input");

    assert.equal(await trigger.getAttribute("aria-label"), "Open ORBIT virtual assistant");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("companion thinking and explaining reactions are finite one-shot animations", async () => {
  const { context, page, pageErrors } = await startApp({ width: 768, height: 1024 }, "en");
  try {
    const trigger = page.locator("#virtualCompanionTrigger");
    const avatar = page.locator("#virtualCompanionAvatar");
    for (const [state, expectedName] of [
      ["thinking", "orbit-companion-think"],
      ["explaining", "orbit-companion-explain"]
    ]) {
      await trigger.evaluate((node, action) => { node.dataset.action = action; }, state);
      const motion = await avatar.evaluate(node => {
        const style = getComputedStyle(node);
        return { name: style.animationName, iterations: style.animationIterationCount };
      });
      assert.equal(motion.name, expectedName);
      assert.equal(motion.iterations, "1", `${state} must end after one deliberate reaction`);
    }
    await trigger.evaluate(node => { delete node.dataset.action; });
    assert.equal(await avatar.evaluate(node => getComputedStyle(node).animationName), "none",
      "the companion returns to a still resting state after a reaction");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("living companion fully respects reduced-motion preference", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await page.locator('[data-language="en"]').click();
    await page.locator("#appShell.ready").waitFor();
    await page.locator('#virtualCompanionTrigger[data-position-ready="true"]').waitFor({ state: "attached" });
    const avatar = page.locator("#virtualCompanionAvatar");
    assert.equal(await avatar.evaluate(node => getComputedStyle(node).animationName), "none");
    await page.locator('#screen-home [data-go="converter"]').click();
    await page.locator("#amount").focus();
    assert.equal(await avatar.evaluate(node => getComputedStyle(node).animationName), "none");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("loads the modular character registry and resolves isolated screen profiles", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const result = await page.evaluate(() => {
      const registry = window.ORBITCharacterRegistry;
      const adapter = window.ORBITCharacterBrowserAdapter;
      return {
        names: registry.list().map(profile => profile.name),
        immutable: registry.list().every(profile => Object.isFrozen(profile) && Object.isFrozen(profile.presentationStates)),
        moduleTypes: window.ORBITCharacterModules.types(),
        emptySlots: registry.list().every(profile => Object.keys(window.ORBITCharacterModules.list(profile.id)).length === 0),
        routes: ["home", "converter", "trade", "success"].map(screen => {
          const resolved = adapter.resolve(screen);
          return { screen, id: resolved.profile.id, asset: resolved.profile.assetPath, key: resolved.dialogueKey };
        }),
        unknown: adapter.resolve("not-a-screen")
      };
    });
    assert.deepEqual(result.names, ["Orbi", "Milo", "Tiko", "Nora"]);
    assert.equal(result.immutable, true);
    assert.deepEqual(result.moduleTypes, ["behavior", "emotionalStates", "animationMap", "dialogue"]);
    assert.equal(result.emptySlots, true);
    assert.deepEqual(result.routes.map(item => item.id), ["orbi", "milo", "tiko", "nora"]);
    assert.deepEqual(result.routes.map(item => item.key), ["characterHome", "characterConverter", "characterTrade", "characterSuccess"]);
    assert.ok(result.routes.every(item => item.asset.startsWith("assets/characters/")));
    assert.equal(result.unknown, null);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});
