import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const ORIGIN = "http://127.0.0.1:4173";
const PREFIX = "/orbit-currency-desk/";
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

test("phone-sized GitHub Pages project subpath loads production character assets in both SAM2 review tools", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const assets = await emulateProjectPages(page);

    await page.goto(ORIGIN + PREFIX + "tools/sam2-prompt-author.html");
    await page.locator("#character").selectOption("orbi");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1239);
    assert.ok(assets.includes(PREFIX + "assets/characters/Orbi/Orbi.webp"), "prompt author must resolve the WebP beneath the Pages project prefix");

    await page.goto(ORIGIN + PREFIX + "tools/character-mask-reviewer.html");
    await page.locator("#productionCharacter").selectOption("orbi");
    await page.getByRole("button", { name: "Load registered production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1239);
    assert.ok(assets.filter(path => path === PREFIX + "assets/characters/Orbi/Orbi.webp").length >= 2,
      "reviewer must resolve the WebP beneath the Pages project prefix too");
  } finally {
    await browser.close();
  }
});
