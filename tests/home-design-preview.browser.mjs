import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4174/design-preview-next/";
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 600, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 }
];
const LANGUAGES = ["en", "my", "hi"];
let browser;

before(async () => { browser = await chromium.launch({ headless: true }); });
after(async () => { await browser?.close(); });

async function openPreview(viewport, language = "en", preferences = {}) {
  const context = await browser.newContext({ viewport, ...preferences });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator("#language").selectOption(language);
  await page.locator(".tab-bar").waitFor();
  return { context, page, errors };
}

test("reflows at supported widths in English, Myanmar and Hindi", async t => {
  for (const viewport of VIEWPORTS) for (const language of LANGUAGES) {
    await t.test(`${viewport.width}px · ${language}`, async () => {
      const { context, page, errors } = await openPreview(viewport, language);
      try {
        const metrics = await page.evaluate(() => {
          const nav = document.querySelector(".tab-bar").getBoundingClientRect();
          return {
            viewport: innerWidth,
            document: document.documentElement.scrollWidth,
            body: document.body.scrollWidth,
            navLeft: nav.left,
            navRight: nav.right,
            cards: document.querySelectorAll("[data-tool]").length,
            tabs: document.querySelectorAll("[data-tab]").length
          };
        });
        assert.ok(metrics.document <= metrics.viewport + 1, JSON.stringify(metrics));
        assert.ok(metrics.body <= metrics.viewport + 1, JSON.stringify(metrics));
        assert.ok(metrics.navLeft >= -1 && metrics.navRight <= metrics.viewport + 1, JSON.stringify(metrics));
        assert.equal(metrics.cards, 8);
        assert.equal(metrics.tabs, 5);
        assert.equal(await page.locator(".time-card[data-tool='datetime']").count(), 1);
        assert.equal(await page.locator("#support-title").count(), 1);
        assert.equal(await page.locator("section[aria-labelledby='support-title'] .list-row").count(), 2);
        assert.deepEqual(errors, []);
      } finally { await context.close(); }
    });
  }
});

test("keeps the navigation and tool targets comfortably tappable", async () => {
  const { context, page } = await openPreview({ width: 390, height: 844 }, "my");
  try {
    const sizes = await page.locator(".tab-item").evaluateAll(items => items.map(item => {
      const rect = item.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }));
    assert.equal(sizes.length, 5);
    for (const size of sizes) assert.ok(size.width >= 44 && size.height >= 44, JSON.stringify(size));
    const primary = await page.locator(".tool-primary").boundingBox();
    assert.ok(primary && primary.height >= 44);
  } finally { await context.close(); }
});

test("supports 200 percent text enlargement without horizontal overflow", async () => {
  const { context, page } = await openPreview({ width: 320, height: 720 }, "my");
  try {
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const metrics = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
      nav: document.querySelector(".tab-bar").getBoundingClientRect().toJSON()
    }));
    assert.ok(metrics.document <= metrics.viewport + 1, JSON.stringify(metrics));
    assert.ok(metrics.nav.left >= -1 && metrics.nav.right <= metrics.viewport + 1, JSON.stringify(metrics));
  } finally { await context.close(); }
});

test("respects reduced motion and forced colors, and declares reduced-transparency fallback", async () => {
  for (const preferences of [
    { reducedMotion: "reduce" },
    { forcedColors: "active" }
  ]) {
    const { context, page } = await openPreview({ width: 390, height: 844 }, "en", preferences);
    try {
      const values = await page.evaluate(() => ({
        transition: getComputedStyle(document.querySelector(".tool-card")).transitionDuration,
        forced: matchMedia("(forced-colors: active)").matches
      }));
      if (preferences.reducedMotion) assert.ok(values.transition.split(",").every(value => parseFloat(value) <= 0.01));
      if (preferences.forcedColors) assert.equal(values.forced, true);
    } finally { await context.close(); }
  }
  const { context, page } = await openPreview({ width: 390, height: 844 }, "en");
  try {
    const fallback = await page.evaluate(() => [...document.styleSheets]
      .flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } })
      .some(rule => rule.conditionText === "(prefers-reduced-transparency: reduce)" &&
        rule.cssText.includes("backdrop-filter: none")));
    assert.equal(fallback, true);
  } finally { await context.close(); }
});

test("captures multilingual Home review screenshots", async () => {
  await mkdir("artifacts/home-preview", { recursive: true });
  for (const language of LANGUAGES) {
    const { context, page } = await openPreview({ width: 390, height: 844 }, language);
    try {
      await page.screenshot({ path: `artifacts/home-preview/home-${language}-390-viewport.png` });
      await page.screenshot({
        path: `artifacts/home-preview/home-${language}-390-full.png`,
        fullPage: true,
        style: ".tab-bar { visibility: hidden !important; }"
      });
    } finally { await context.close(); }
  }
});


test("keeps the final Home content clear of the fixed navigation at maximum scroll", async t => {
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1024, height: 768 }
  ]) for (const language of LANGUAGES) {
    await t.test(`${viewport.width}×${viewport.height} · ${language}`, async () => {
      const { context, page } = await openPreview(viewport, language);
      try {
        await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, document.documentElement.scrollHeight); });
        const clearance = await page.evaluate(() => {
          const note = document.querySelector(".preview-note").getBoundingClientRect();
          const nav = document.querySelector(".tab-bar").getBoundingClientRect();
          return {
            scrollY,
            maxScroll: document.documentElement.scrollHeight - innerHeight,
            noteBottom: note.bottom,
            navTop: nav.top,
            gap: nav.top - note.bottom
          };
        });
        assert.ok(clearance.scrollY >= clearance.maxScroll - 1, JSON.stringify(clearance));
        assert.ok(clearance.gap >= 16, JSON.stringify(clearance));
      } finally { await context.close(); }
    });
  }
});

test("keeps final content clear of navigation with enlarged Myanmar text", async () => {
  const { context, page } = await openPreview({ width: 320, height: 640 }, "my");
  try {
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      void document.documentElement.scrollHeight;
    });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() =>
      Math.abs(scrollY - (document.documentElement.scrollHeight - innerHeight)) <= 1
    );
    const clearance = await page.evaluate(() => ({
      gap: document.querySelector(".tab-bar").getBoundingClientRect().top -
        document.querySelector(".preview-note").getBoundingClientRect().bottom,
      scrollY,
      maxScroll: document.documentElement.scrollHeight - innerHeight
    }));
    assert.ok(clearance.scrollY >= clearance.maxScroll - 1, JSON.stringify(clearance));
    assert.ok(clearance.gap >= 16, `final content/navigation clearance: ${clearance.gap}px`);
  } finally { await context.close(); }
});
