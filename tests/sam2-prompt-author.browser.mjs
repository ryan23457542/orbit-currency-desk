import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";

const BASE_URL = "http://127.0.0.1:4173/tools/sam2-prompt-author.html";

async function placeSourcePoint(page, x, y) {
  await page.locator("#view").evaluate((canvas, point) => {
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent("click", {
      bubbles: true,
      clientX: rect.left + (point.x + 0.75) * rect.width / canvas.width,
      clientY: rect.top + (point.y + 0.75) * rect.height / canvas.height
    }));
  }, { x, y });
}

test("SAM2 prompt author records source-pixel positive and negative points for registered assets", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 950 } });
    await page.goto(BASE_URL);
    await mkdir("artifacts/sam2-prompt-author", { recursive: true });
    await page.locator("#character").selectOption("orbi");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width > 606);
    const dimensions = await page.locator("#view").evaluate(el => [el.width, el.height]);
    assert.deepEqual(dimensions, [1239, 1270]);
    await page.screenshot({ path: "artifacts/sam2-prompt-author/orbi-source-preview.png", fullPage: true });
    await placeSourcePoint(page, 400, 400);
    await page.getByRole("button", { name: "Negative point" }).click();
    await placeSourcePoint(page, 10, 10);
    assert.match(await page.locator("#points").textContent(), /Positive points: 1 · Negative points: 1/);
    assert.match(await page.locator("#points").textContent(), /positive \[401, 400\]/);
    assert.match(await page.locator("#points").textContent(), /negative \[10, 10\]/);
    assert.equal(await page.locator("#export").isDisabled(), true, "Export must remain disabled until every character has a positive point");

    await page.locator("#character").selectOption("milo");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1207);
    await page.screenshot({ path: "artifacts/sam2-prompt-author/milo-source-preview.png", fullPage: true });
    await page.getByRole("button", { name: "Positive point" }).click();
    await placeSourcePoint(page, 500, 500);
    const miloPositive = (await page.locator("#points").textContent()).match(/positive \[(\d+), (\d+)\]/);
    assert.equal(await page.locator("#export").isDisabled(), true, "Milo alone must not unlock export");

    await page.locator("#character").selectOption("tiko");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1228);
    await page.screenshot({ path: "artifacts/sam2-prompt-author/tiko-source-preview.png", fullPage: true });
    await page.getByRole("button", { name: "Positive point" }).click();
    await placeSourcePoint(page, 300, 300);
    const tikoPositive = (await page.locator("#points").textContent()).match(/positive \[(\d+), (\d+)\]/);
    assert.equal(await page.locator("#export").isDisabled(), true, "Milo and Tiko must not unlock export while Nora is missing");

    await page.locator("#character").selectOption("nora");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1212);
    await page.screenshot({ path: "artifacts/sam2-prompt-author/nora-source-preview.png", fullPage: true });
    await page.getByRole("button", { name: "Positive point" }).click();
    await placeSourcePoint(page, 350, 350);
    const noraPositive = (await page.locator("#points").textContent()).match(/positive \[(\d+), (\d+)\]/);
    assert.equal(await page.locator("#export").isDisabled(), false, "Export should unlock after all four characters have positive points");

    await page.locator("#character").selectOption("orbi");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1239);
    assert.match(await page.locator("#points").textContent(), /Positive points: 1 · Negative points: 1/);
    assert.match(await page.locator("#points").textContent(), /positive \[401, 400\]/);

    for (const [id, width] of [["milo", 1207], ["tiko", 1228], ["nora", 1212], ["orbi", 1239]]) {
      await page.locator("#character").selectOption(id);
      await page.getByRole("button", { name: "Load production WebP" }).click();
      await page.waitForFunction(expected => document.querySelector("#view").width === expected, width);
      const summary = await page.locator("#points").textContent();
      assert.match(summary, /Positive points: 1/, `${id} positive prompt was not retained: ${summary}`);
    }
    assert.equal(await page.locator("#export").isEnabled(), true, "Export must be enabled after every registered character has a positive point");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export SAM2 prompts JSON" }).click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), "sam2-prompts.json");
    const path = await download.path();
    assert.ok(path);
    const exported = JSON.parse(await readFile(path, "utf8"));
    assert.equal(exported.schema_version, 1);
    assert.deepEqual(exported.characters.orbi.point_coords, [[401, 400], [10, 10]]);
    assert.deepEqual(exported.characters.orbi.point_labels, [1, 0]);
    assert.ok(miloPositive, "Milo positive point should be visible before export");
    assert.deepEqual(exported.characters.milo.point_coords, [[Number(miloPositive[1]), Number(miloPositive[2])]]);
    assert.deepEqual(exported.characters.milo.point_labels, [1]);
    assert.ok(tikoPositive, "Tiko positive point should be visible before export");
    assert.deepEqual(exported.characters.tiko.point_coords, [[Number(tikoPositive[1]), Number(tikoPositive[2])]]);
    assert.deepEqual(exported.characters.tiko.point_labels, [1]);
    assert.ok(noraPositive, "Nora positive point should be visible before export");
    assert.deepEqual(exported.characters.nora.point_coords, [[Number(noraPositive[1]), Number(noraPositive[2])]]);
    assert.deepEqual(exported.characters.nora.point_labels, [1]);
  } finally {
    await browser.close();
  }
});

test("SAM2 prompt author does not export until every character has a positive prompt", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await page.goto(BASE_URL);
    await page.locator("#character").selectOption("orbi");
    await page.getByRole("button", { name: "Load production WebP" }).click();
    await page.waitForFunction(() => document.querySelector("#view").width === 1239);
    await placeSourcePoint(page, 200, 200);
    assert.equal(await page.locator("#export").isDisabled(), true, "Export must remain disabled until every character has a positive point");
  } finally {
    await browser.close();
  }
});
