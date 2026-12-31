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

    const sam2Png = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 606; c.height = 648;
      const x = c.getContext("2d"); x.fillStyle = "black"; x.fillRect(0, 0, 606, 648);
      x.fillStyle = "white"; x.fillRect(10, 10, 20, 20);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#sam2").setInputFiles({
      name: "sam2-mask.png", mimeType: "image/png", buffer: Buffer.from(sam2Png, "base64")
    });
    await page.waitForFunction(() => /loaded and overlaid in green/.test(document.querySelector("#sam2Status").textContent));
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Foreground pixels: 400/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Coverage: 0\.10%/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /8-connected components: 1/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Bounds: 10,10–29,29 px/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Border pixels: 0/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Largest component: 400 px/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Tiny components \(≤4 px\): 0/);
    const noisySam2 = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 606; c.height = 648;
      const x = c.getContext("2d"); x.fillStyle = "black"; x.fillRect(0, 0, 606, 648);
      x.fillStyle = "white"; x.fillRect(10, 10, 20, 20); x.fillRect(100, 100, 1, 1); x.fillRect(200, 200, 1, 1);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#sam2").setInputFiles({
      name: "noisy-sam2.png", mimeType: "image/png", buffer: Buffer.from(noisySam2, "base64")
    });
    await page.waitForFunction(() => /Tiny components/.test(document.querySelector("#sam2Diagnostics").textContent));
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /8-connected components: 3/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Largest component: 400 px/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Tiny components \(≤4 px\): 2/);
    const edgeSam2 = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 606; c.height = 648;
      const x = c.getContext("2d"); x.fillStyle = "black"; x.fillRect(0, 0, 606, 648);
      x.fillStyle = "white"; x.fillRect(0, 10, 1, 5);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#sam2").setInputFiles({
      name: "edge-sam2.png", mimeType: "image/png", buffer: Buffer.from(edgeSam2, "base64")
    });
    await page.waitForFunction(() => /foreground touches crop edge/.test(document.querySelector("#sam2Diagnostics").textContent));
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Bounds: 0,10–0,14 px/);
    assert.match(await page.locator("#sam2Diagnostics").textContent(), /Border pixels: 5/);
    const overlayPixel = await page.locator("#view").evaluate(el => {
      const p = el.getContext("2d").getImageData(15, 15, 1, 1).data;
      return [p[0], p[1], p[2]];
    });
    assert.ok(overlayPixel[1] > overlayPixel[0], "SAM2 foreground is tinted green over the exact crop");
    const wrongSam2 = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 606; c.height = 649;
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#sam2").setInputFiles({
      name: "wrong-size-sam2.png", mimeType: "image/png", buffer: Buffer.from(wrongSam2, "base64")
    });
    await page.waitForFunction(() => /dimensions must exactly match/.test(document.querySelector("#sam2Status").textContent));
    await page.locator("#json").setInputFiles({
      name: "mask-fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(masks))
    });
    await page.waitForFunction(() => !document.querySelector("#save").disabled);
    assert.match(await page.locator("#diagnostics").textContent(), /Vertices: 4/);
    assert.match(await page.locator("#diagnostics").textContent(), /Area: 1600.0 px²/);
    assert.match(await page.locator("#diagnostics").textContent(), /Self-intersections: 0/);
    await page.locator("#zoom").evaluate(el => { el.value = "200"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    assert.equal(await page.locator("#zoomValue").textContent(), "200%");
    assert.equal(await page.locator("#view").evaluate(el => el.style.width), "200%");
    await page.locator("#opacity").evaluate(el => { el.value = "45"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    assert.equal(await page.locator("#opacityValue").textContent(), "45%");
    await page.locator("#background").selectOption("dark");
    assert.equal(await page.locator("#stage").evaluate(el => el.style.background), "rgb(23, 25, 28)");
    await page.locator("#background").selectOption("light");
    assert.equal(await page.locator("#stage").evaluate(el => el.style.background), "rgb(244, 244, 244)");
    await page.locator("#background").selectOption("checker");
    assert.match(await page.locator("#stage").evaluate(el => el.style.background), /repeating-conic-gradient/);
    const canvas = page.locator("#view");
    const bounds = await canvas.boundingBox();
    assert.ok(bounds);
    // Convert source-pixel coordinates to screen coordinates at the current zoom.
    const scale = bounds.width / 606;
    const screen = ([x, y]) => [bounds.x + x * scale, bounds.y + y * scale];
    // Drag first vertex from (10,10) to (30,35) in original source-pixel space.
    await page.mouse.move(...screen([10, 10]));
    await page.mouse.down();
    await page.mouse.move(...screen([30, 35]), { steps: 4 });
    await page.mouse.up();
    // A second edit to the same vertex must create its own undo checkpoint.
    await page.mouse.move(...screen([30, 35]));
    await page.mouse.down();
    await page.mouse.move(...screen([40, 45]), { steps: 3 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Undo last vertex move" }).click();
    const downloadAfterFirstUndo = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export reviewed JSON" }).click();
    const firstUndoFile = await downloadAfterFirstUndo;
    const firstUndoPath = await firstUndoFile.path();
    assert.ok(firstUndoPath);
    const afterFirstUndo = JSON.parse(await readFile(firstUndoPath, "utf8"));
    assert.ok(Math.abs(afterFirstUndo.masks["test-shape"].polygon[0][0] - 30) < 0.01 &&
      Math.abs(afterFirstUndo.masks["test-shape"].polygon[0][1] - 35) < 0.01,
      "first undo restores the previous edit, not the original vertex");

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

    const mismatched = { ...masks, coordinate_space: { width: 606, height: 649, units: "source pixels" } };
    await page.locator("#json").setInputFiles({
      name: "wrong-dimensions.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(mismatched))
    });
    await page.waitForFunction(() => /does not match the loaded source image/.test(document.querySelector("#status").textContent));
    assert.equal(await page.locator("#save").isDisabled(), false, "the last valid mask remains loaded after rejecting a mismatch");

    const wrongSource = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 606; c.height = 649;
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#src").setInputFiles({
      name: "wrong-height.png", mimeType: "image/png", buffer: Buffer.from(wrongSource, "base64")
    });
    await page.waitForFunction(() => /do not match the loaded mask JSON/.test(document.querySelector("#status").textContent));
  } finally {
    await browser.close();
  }
});


test("mask reviewer accepts current full-body artwork dimensions instead of legacy quadrant sizes", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    await page.goto(BASE_URL);
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 1200; c.height = 1400;
      const x = c.getContext("2d");
      x.fillStyle = "rgba(20,170,190,0.5)"; x.fillRect(0, 0, 1200, 1400);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#src").setInputFiles({
      name: "full-body-character.png", mimeType: "image/png", buffer: Buffer.from(png, "base64")
    });
    await page.waitForFunction(() => document.querySelector("#view").width === 1200);
    const masks = {
      character: "Orbi",
      coordinate_space: { width: 1200, height: 1400, units: "source pixels" },
      productionReady: false,
      masks: { "test-shape": { quality: "authoring-only", polygon: [[100,100],[300,100],[300,400],[100,400]] } }
    };
    await page.locator("#json").setInputFiles({
      name: "full-body-mask.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(masks))
    });
    await page.waitForFunction(() => !document.querySelector("#save").disabled);
    assert.equal(await page.locator("#view").evaluate(el => el.height), 1400);
    assert.match(await page.locator("#status").textContent(), /Mask JSON loaded/);
    await page.screenshot({ path: "artifacts/character-mask-reviewer/full-body-reviewer.png", fullPage: true });
    const mismatch = { ...masks, coordinate_space: { width: 1199, height: 1400, units: "source pixels" } };
    await page.locator("#json").setInputFiles({
      name: "wrong-size-mask.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(mismatch))
    });
    await page.waitForFunction(() => /does not match/.test(document.querySelector("#status").textContent));
    assert.match(await page.locator("#status").textContent(), /does not match/);
  } finally {
    await browser.close();
  }
});
