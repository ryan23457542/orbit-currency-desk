import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { I18N } from "../src/i18n/catalog.mjs";

const BASE_URL = process.env.ORBIT_PREVIEW_URL || "http://127.0.0.1:4174/design-preview/";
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
  { code: "en", heading: "Your everyday tools" },
  { code: "my", heading: "နေ့စဉ်အသုံးဝင်သော ကိရိယာများ" },
  { code: "hi", heading: "आपके रोज़मर्रा के उपकरण" }
];
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true });
  await mkdir("artifacts/design-preview", { recursive: true });
});

after(async () => {
  await browser?.close();
});

async function openPreview(viewport, language = "en", options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.locator("#language").selectOption(language);
  return { context, page, pageErrors };
}

test("renders the complete Home concept and five-item navigation", async () => {
  const { context, page, pageErrors } = await openPreview({ width: 390, height: 844 });
  try {
    assert.equal(await page.locator(".tool-section").count(), 4);
    assert.equal(await page.locator(".tool-card").count(), 8);
    assert.equal(await page.locator(".nav-item").count(), 5);
    assert.deepEqual(await page.locator(".tool-card").evaluateAll(nodes => nodes.map(node => node.dataset.tool)),
      ["converter", "weight", "trade", "age", "calendar", "datetime", "history", "market"]);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("keeps Home tool and group labels aligned with the production localization catalog", async () => {
  const toolKeys = {
    converter: ["homeConverter", "homeConverterSub"],
    weight: ["homeWeight", "homeWeightSub"],
    trade: ["homeTrade", "homeTradeSub"],
    age: ["homeAge", "homeAgeSub"],
    calendar: ["homeCalendar", "homeCalendarSub"],
    datetime: ["homeDateTime", "homeDateTimeSub"],
    history: ["homeHistory", "homeHistorySub"],
    market: ["homeMarket", "homeMarketSub"]
  };
  const groupKeys = [
    ["#money-title", "homeGroupMoney"],
    ["#personal-title", "homeGroupPersonal"],
    ["#time-title", "homeGroupTime"],
    ["#more-title", "homeGroupSupport"]
  ];
  for (const language of ["en", "my", "hi"]) {
    const { context, page } = await openPreview({ width: 390, height: 844 }, language);
    try {
      const actual = await page.evaluate(({ toolKeys, groupKeys }) => ({
        tools: Object.fromEntries(Object.entries(toolKeys).map(([tool, keys]) => {
          const card = document.querySelector(`[data-tool="${tool}"]`);
          return [tool, [card.querySelector(".tool-title").textContent, card.querySelector(".tool-description").textContent]];
        })),
        groups: groupKeys.map(([selector]) => document.querySelector(selector).textContent)
      }), { toolKeys, groupKeys });
      for (const [tool, keys] of Object.entries(toolKeys)) {
        assert.deepEqual(actual.tools[tool], keys.map(key => I18N[language][key]), `${language} · ${tool}`);
      }
      assert.deepEqual(actual.groups, groupKeys.map(([, key]) => I18N[language][key]), `${language} · groups`);
      assert.equal(await page.locator(".bottom-nav").getAttribute("aria-label"), ({ en: "Main navigation", my: "ပင်မ လမ်းညွှန်", hi: "मुख्य नेविगेशन" })[language], `${language} · navigation landmark`);
    } finally {
      await context.close();
    }
  }
});

test("reflows without horizontal overflow at supported viewport sizes in EN, MY and HI", async t => {
  for (const viewport of VIEWPORTS) {
    for (const language of LANGUAGES) {
      await t.test(`${viewport.width}px · ${language.code}`, async () => {
        const { context, page, pageErrors } = await openPreview(viewport, language.code);
        try {
          const metrics = await page.evaluate(() => ({
            viewport: innerWidth,
            document: document.documentElement.scrollWidth,
            body: document.body.scrollWidth,
            nav: document.querySelector(".bottom-nav").getBoundingClientRect().toJSON(),
            columns: getComputedStyle(document.querySelector(".tool-grid")).gridTemplateColumns.split(" ").length,
            heading: document.querySelector("#welcome-title").textContent
          }));
          assert.ok(metrics.document <= metrics.viewport + 1, JSON.stringify(metrics));
          assert.ok(metrics.body <= metrics.viewport + 1, JSON.stringify(metrics));
          assert.ok(metrics.nav.left >= -1 && metrics.nav.right <= metrics.viewport + 1, JSON.stringify(metrics));
          assert.equal(metrics.columns, 2, "home tool cards should retain the two-column phone/tablet layout");
          assert.equal(metrics.heading, language.heading);
          assert.deepEqual(pageErrors, []);
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("supports keyboard focus, navigation selection and clear preview-only feedback", async () => {
  const { context, page, pageErrors } = await openPreview({ width: 390, height: 844 });
  try {
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(".brand").evaluate(node => node === document.activeElement), true);
    await page.locator('[data-nav="history"]').click();
    assert.equal(await page.locator('[data-nav="home"]').getAttribute("aria-current"), "page");
    assert.equal(await page.locator('[data-nav="home"]').evaluate(node => node.classList.contains("is-active")), true);
    assert.equal(await page.locator('[data-nav="history"]').getAttribute("aria-current"), null);
    assert.equal(await page.locator('[data-nav="history"]').evaluate(node => node.classList.contains("is-active")), false);
    assert.equal(await page.locator("#preview-toast").isVisible(), true);
    await page.locator('[data-tool="converter"]').click();
    assert.match(await page.locator("#preview-toast").textContent(), /visual preview/i);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("honors reduced-motion preference", async () => {
  const { context, page } = await openPreview({ width: 390, height: 844 }, "en", { reducedMotion: "reduce" });
  try {
    const duration = await page.locator(".tool-card").first().evaluate(node => getComputedStyle(node).transitionDuration);
    assert.ok(duration.split(",").every(value => Number.parseFloat(value) <= 0.001), `unexpected transition duration: ${duration}`);
  } finally {
    await context.close();
  }
});

test("captures English and Myanmar review screenshots", async () => {
  for (const language of ["en", "my"]) {
    const { context, page } = await openPreview({ width: 390, height: 844 }, language);
    try {
      await page.screenshot({ path: `artifacts/design-preview/home-${language}-390.png`, fullPage: false });
    } finally {
      await context.close();
    }
  }
});

test("documents a reduced-transparency fallback for supported platforms", async () => {
  const css = await readFile(new URL("../design-preview/preview.css", import.meta.url), "utf8");
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  assert.match(css, /\.bottom-nav\s*\{[^}]*backdrop-filter:\s*none/s);
});

function relativeLuminance(input) {
  const hex = input.length === 4 ? "#" + [...input.slice(1)].map(channel => channel + channel).join("") : input;
  const channels = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)]
    .sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("meets text and control-boundary contrast targets for the core palette", async () => {
  const { context, page } = await openPreview({ width: 390, height: 844 });
  try {
    const palette = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      return Object.fromEntries(["--bg", "--surface", "--ink", "--muted", "--accent", "--accent-strong", "--accent-soft", "--control-outline"]
        .map(name => [name, styles.getPropertyValue(name).trim()]));
    });
    const pairs = [
      ["primary text on app background", palette["--ink"], palette["--bg"], 4.5],
      ["secondary text on app background", palette["--muted"], palette["--bg"], 4.5],
      ["secondary text on card surface", palette["--muted"], palette["--surface"], 4.5],
      ["accent action on white", palette["--accent"], palette["--surface"], 4.5],
      ["strong accent on soft accent", palette["--accent-strong"], palette["--accent-soft"], 4.5],
      ["control boundary on app background", palette["--control-outline"], palette["--bg"], 3],
      ["control boundary on card surface", palette["--control-outline"], palette["--surface"], 3]
    ];
    for (const [label, foreground, background, minimum] of pairs) {
      const ratio = contrastRatio(foreground, background);
      assert.ok(ratio >= minimum, `${label}: ${ratio.toFixed(2)}:1 is below ${minimum}:1`);
    }
  } finally {
    await context.close();
  }
});


test("keeps ORBIT brand mark consistent and reserves device safe-area space", async () => {
  const home = await readFile(new URL("../design-preview/index.html", import.meta.url), "utf8");
  const feature = await readFile(new URL("../design-preview/features.html", import.meta.url), "utf8");
  const homeCss = await readFile(new URL("../design-preview/preview.css", import.meta.url), "utf8");
  const featureCss = await readFile(new URL("../design-preview/features.css", import.meta.url), "utf8");
  const brandMarkup = source => source.split('aria-hidden="true">')[1]?.split("</span>")[0];
  assert.equal(brandMarkup(home), brandMarkup(feature), "Home and feature previews should share the exact ORBIT brand mark");
  assert.ok(home.includes("viewport-fit=cover"));
  assert.ok(feature.includes("viewport-fit=cover"));
  assert.ok(homeCss.includes("padding-bottom:calc(112px + env(safe-area-inset-bottom))"));
  assert.ok(featureCss.includes("padding-bottom:calc(112px + env(safe-area-inset-bottom))"));
});


test("loads one shared design-token foundation before screen-specific styles", async () => {
  const tokens = await readFile(new URL("../design-preview/tokens.css", import.meta.url), "utf8");
  const home = await readFile(new URL("../design-preview/index.html", import.meta.url), "utf8");
  const feature = await readFile(new URL("../design-preview/features.html", import.meta.url), "utf8");
  assert.match(home, /tokens\.css[\s\S]*preview\.css/);
  assert.match(feature, /tokens\.css[\s\S]*features\.css/);
  for (const token of ["--bg:", "--surface:", "--ink:", "--muted:", "--accent:", "--accent-strong:", "--accent-soft:", "--line:", "--shadow:", "--motion-fast:"]) {
    assert.ok(tokens.includes(token), `missing shared token ${token}`);
  }
  assert.doesNotMatch(home, /--accent:\s*#/);
  assert.doesNotMatch(feature, /--accent:\s*#/);
});


test("defines a shared readable type scale, multilingual line heights and spacing rhythm", async () => {
  const tokens = await readFile(new URL("../design-preview/tokens.css", import.meta.url), "utf8");
  for (const token of ["--font-body:", "--text-caption:", "--text-small:", "--text-body:", "--text-title:", "--text-display:", "--leading-tight:", "--leading-normal:", "--leading-relaxed:", "--leading-myanmar:", "--space-1:", "--space-2:", "--space-3:", "--space-4:", "--space-5:", "--space-6:"]) {
    assert.ok(tokens.includes(token), `missing typography or spacing token ${token}`);
  }
  for (const [language, expected] of [["en", 1.5], ["my", 1.75], ["hi", 1.6]]) {
    const { context, page } = await openPreview({ width: 390, height: 844 }, language);
    try {
      const metrics = await page.locator("body").evaluate(node => ({
        lineHeight: Number.parseFloat(getComputedStyle(node).lineHeight) / Number.parseFloat(getComputedStyle(node).fontSize),
        fontFamily: getComputedStyle(node).fontFamily
      }));
      assert.ok(Math.abs(metrics.lineHeight - expected) < 0.02, `${language} body line-height ${metrics.lineHeight}`);
      assert.match(metrics.fontFamily, /system-ui/);
    } finally { await context.close(); }
  }
});


test("keeps the Myanmar brand tagline clear of the language selector on narrow screens", async t => {
  for (const width of [320, 360, 390, 430]) {
    await t.test(`${width}px header separation`, async () => {
      const { context, page } = await openPreview({ width, height: 844 }, "my");
      try {
        const boxes = await page.evaluate(() => {
          const tagline = document.querySelector(".brand-copy small").getBoundingClientRect();
          const selector = document.querySelector(".language-control").getBoundingClientRect();
          return { tagline: { right: tagline.right, bottom: tagline.bottom }, selector: { left: selector.left, top: selector.top, bottom: selector.bottom }, gap: selector.left - tagline.right };
        });
        assert.ok(boxes.gap >= 8, JSON.stringify(boxes));
      } finally { await context.close(); }
    });
  }
});

test("keeps the Myanmar language selector label on one line at narrow phone widths", async t => {
  for (const width of [320, 360, 390, 430]) {
    await t.test(`${width}px selector label`, async () => {
      const { context, page } = await openPreview({ width, height: 844 }, "my");
      try {
        const metrics = await page.locator("#language").evaluate(node => ({
          width: node.getBoundingClientRect().width,
          height: node.getBoundingClientRect().height,
          whiteSpace: getComputedStyle(node).whiteSpace,
        }));
        assert.ok(metrics.width >= 128, JSON.stringify(metrics));
        assert.ok(metrics.height >= 44, JSON.stringify(metrics));
        assert.equal(metrics.whiteSpace, "nowrap");
      } finally {
        await context.close();
      }
    });
  }
});

test("keeps Home controls comfortably operable with accessible names and touch target sizes",async()=>{
 const{context,page}=await openPreview({width:390,height:844});
 try{
  const language=page.locator("#language");
  assert.equal(await language.getAttribute("aria-label"),"Language");
  assert.ok(await language.evaluate(node=>node.getBoundingClientRect().height>=44),"language selector should meet the 44px minimum target");
  const cards=page.locator(".tool-card");
  assert.equal(await cards.count(),8);
  for(let i=0;i<await cards.count();i++){
   const card=cards.nth(i);
   const name=(await card.innerText()).replace(/\\s+/g," ").trim();
   assert.ok(name.length>0,"tool card "+i+" must have an accessible name");
   assert.equal(await card.getAttribute("type"),"button");
   assert.ok(await card.evaluate(node=>node.getBoundingClientRect().height>=44),"tool card "+i+" target too small");
  }
  const nav=page.locator(".nav-item");
  assert.equal(await nav.count(),5);
  for(let i=0;i<await nav.count();i++){
   const item=nav.nth(i);
   assert.ok((await item.innerText()).trim().length>0,"navigation item "+i+" needs a text label");
   assert.ok(await item.evaluate(node=>node.getBoundingClientRect().height>=44),"navigation item "+i+" target too small");
  }
  assert.equal(await page.locator("#preview-toast").getAttribute("role"),"status");
  assert.equal(await page.locator("#preview-toast").getAttribute("aria-live"),"polite");
 }finally{await context.close()}
});
