import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const ORIGIN = "http://127.0.0.1:4173";
const PREFIX = "/orbit-currency-desk/";
const CHARACTERS = [
  { id: "orbi", width: 1239, asset: "assets/characters/Orbi/Orbi.webp" },
  { id: "milo", width: 1207, asset: "assets/characters/Milo/Milo.webp" },
  { id: "tiko", width: 1228, asset: "assets/characters/Tiko/Tiko.webp" },
  { id: "nora", width: 1212, asset: "assets/characters/Nora/Nora.webp" }
];
const mime = path => path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".webp") ? "image/webp" : "application/octet-stream";

async function emulateProjectPages(page) {
  const assets = [];
  await page.route("**/orbit-currency-desk/**", async route => {
    const url = new URL(route.request().url());
    const relative = url.pathname.slice(PREFIX.length);
    if (relative.startsWith("assets/")) assets.push(url.pathname);
    try {
      const body = await readFile(resolve(process.cwd(), relative));
      await route.fulfill({ status: 200, contentType: mime(relative), body });
    } catch {
      await route.fulfill({ status: 404, body: "Not found" });
    }
  });
  return assets;
}

test("phone-sized GitHub Pages project subpath loads all four production WebP assets in both SAM2 tools", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const assets = await emulateProjectPages(page);
    await mkdir("artifacts/sam2-mobile-pages", { recursive: true });

    await page.goto(ORIGIN + PREFIX + "tools/sam2-prompt-author.html");
    for (const character of CHARACTERS) {
      await page.locator("#character").selectOption(character.id);
      await page.getByRole("button", { name: "Load production WebP" }).click();
      await page.waitForFunction(expected => document.querySelector("#view").width === expected, character.width);
      assert.ok(assets.includes(PREFIX + character.asset), `prompt author failed to resolve ${character.id} beneath the Pages project prefix`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true,
        `prompt author has horizontal overflow at 360px for ${character.id}`);
      await page.screenshot({ path: `artifacts/sam2-mobile-pages/prompt-author-${character.id}.png`, fullPage: true });
    }

    // Verify that phone users can enlarge the source image before placing source-pixel prompts.
    await page.locator("#character").selectOption("orbi");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.locator("#zoom").evaluate(input => { input.value = "200"; input.dispatchEvent(new Event("input", { bubbles: true })); });
    const zoomedWidth = await page.locator("#view").evaluate(canvas => canvas.getBoundingClientRect().width);
    const stageWidth = await page.locator("#stage").evaluate(stage => stage.clientWidth);
    assert.ok(zoomedWidth > stageWidth, "prompt author zoom must enlarge the source image beyond the phone viewport");
    await page.evaluate(() => {
      const originalArc = CanvasRenderingContext2D.prototype.arc;
      window.__orbitMarkerRadii = [];
      CanvasRenderingContext2D.prototype.arc = function(...args) {
        window.__orbitMarkerRadii.push(args[2]);
        return originalArc.apply(this, args);
      };
    });
    await page.locator("#view").click({ position: { x: 80, y: 80 } });
    const beforeResizeRadius = await page.evaluate(() => window.__orbitMarkerRadii.at(-1));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => window.__orbitMarkerRadii.length > 1);
    const afterResize = await page.evaluate(() => ({
      radius: window.__orbitMarkerRadii.at(-1),
      expected: 7 * document.querySelector("#view").width / document.querySelector("#view").getBoundingClientRect().width
    }));
    assert.notEqual(afterResize.radius, beforeResizeRadius, "marker canvas geometry must be redrawn after viewport resize");
    assert.ok(Math.abs(afterResize.radius - afterResize.expected) < 0.01,
      "marker radius must remain correctly scaled to the resized source-image display width");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true,
      "prompt author must remain horizontally responsive after viewport resize");

    await page.goto(ORIGIN + PREFIX + "tools/character-mask-reviewer.html");
    for (const character of CHARACTERS) {
      await page.locator("#productionCharacter").selectOption(character.id);
      await page.getByRole("button", { name: "Load registered production WebP" }).click();
      await page.waitForFunction(expected => document.querySelector("#view").width === expected, character.width);
      assert.ok(assets.filter(path => path === PREFIX + character.asset).length >= 2,
        `reviewer failed to resolve ${character.id} beneath the Pages project prefix`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true,
        `reviewer has horizontal overflow at 360px for ${character.id}`);
      await page.screenshot({ path: `artifacts/sam2-mobile-pages/mask-reviewer-${character.id}.png`, fullPage: true });
    }
  } finally {
    await browser.close();
  }
});
