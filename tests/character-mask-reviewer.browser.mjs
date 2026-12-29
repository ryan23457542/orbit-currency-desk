import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const BASE_URL = "http://127.0.0.1:4173/tools/character-mask-reviewer.html";

test("mask reviewer edits source-pixel vertices, undoes, and exports JSON locally", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    await page.goto(BASE_URL);
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 606; c.height = 648;
      const x = c.getContext("2d");
      x.fillStyle = "rgb(20, 170, 190)"; x.fillRect(0, 0, 606, 648);
      x.fillStyle = "rgb(255, 255, 255)"; x.fillRect(10, 10, 1, 1);
      return c.toDataURL("image/png").split(",")[1];
    });
    const masks = {
      character: "Orbi",
      coordinate_space: { width: 606, height: 648, units: "source pixels" },
      productionReady: false,
      masks: { "test-shape": { quality: "authoring-only", polygon: [[10,10],[50,10],[50,50],[10,50]] } }
    };
    await page.locator("#src").setInputFiles({
      name: "orbi-fixture.png", mimeType: "image/png", buffer: Buffer.from(png, "base64")
    });
    await page.locator("#json").setInputFiles({
      name: "mask-fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(masks))
    });
    await page.waitForFunction(() => !document.querySelector("#save").disabled);
    const canvas = page.locator("#view");
    const bounds = await canvas.boundingBox();
    assert.ok(bounds);
    // Drag first vertex from (10,10) to (30,35) in original source-pixel space.
    await page.mouse.move(bounds.x + 10, bounds.y + 10);
    await page.mouse.down();
    await page.mouse.move(bounds.x + 30, bounds.y + 35, { steps: 4 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Undo last vertex move" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export reviewed JSON" }).click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), "reviewed-character-masks.json");
    const filePath = await download.path();
    assert.ok(filePath);
    const exported = JSON.parse(await readFile(filePath, "utf8"));
    assert.deepEqual(exported.masks["test-shape"].polygon[0], [10, 10]);
    assert.equal(exported.productionReady, false);
    assert.match(await page.locator("#status").textContent(), /does not imply visual approval/);
  } finally {
    await browser.close();
  }
});
