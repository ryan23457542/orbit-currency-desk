import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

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
    assert.equal(await page.locator(".tool-card").evaluateAll(nodes => nodes.map(node => node.dataset.tool)),
      ["converter", "weight", "trade", "age", "calendar", "datetime", "history", "market"]);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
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
    assert.equal(await page.locator('[data-nav="history"]').getAttribute("aria-current"), "page");
    assert.equal(await page.locator('[data-nav="history"]').evaluate(node => node.classList.contains("is-active")), true);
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
      await page.screenshot({ path: `artifacts/design-preview/home-${language}-390.png`, fullPage: true });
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
