import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/tools/character-reference-cropper.html";

test("reference cropper validates dimensions and exports four transparent quadrant PNGs", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(BASE_URL);

    const source = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 1212;
      canvas.height = 1297;
      const context = canvas.getContext("2d");
      const regions = [
        [0, 0, 606, 648, "rgb(220, 20, 60)"],
        [606, 0, 606, 648, "rgb(30, 100, 220)"],
        [0, 648, 606, 649, "rgb(20, 160, 90)"],
        [606, 648, 606, 649, "rgb(230, 170, 20)"]
      ];
      for (const [x, y, width, height, color] of regions) {
        context.fillStyle = color;
        context.fillRect(x, y, width, height);
      }
      context.clearRect(10, 10, 1, 1);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#source").setInputFiles({
      name: "quadrant-fixture.png",
      mimeType: "image/png",
      buffer: Buffer.from(source, "base64")
    });

    await page.getByRole("status").waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelectorAll("#preview canvas").length === 4);
    const previews = await page.locator("#preview canvas").evaluateAll(canvases =>
      canvases.map(canvas => {
        const context = canvas.getContext("2d");
        const sample = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data);
        return { width: canvas.width, height: canvas.height, corner: sample(20, 20), transparent: sample(10, 10) };
      })
    );
    assert.deepEqual(previews.map(({ width, height }) => [width, height]), [
      [606, 648], [606, 648], [606, 649], [606, 649]
    ]);
    assert.deepEqual(previews.map(item => item.corner.slice(0, 3)), [
      [220, 20, 60], [30, 100, 220], [20, 160, 90], [230, 170, 20]
    ]);
    assert.equal(previews[0].transparent[3], 0, "the transparent source pixel in Orbi remains transparent");
    assert.ok(previews.slice(1).every(item => item.transparent[3] === 255), "opaque source pixels in the other quadrants remain opaque");

    const status = await page.locator("#status").textContent();
    assert.match(status, /Alpha transparency: present/);
    assert.match(status, /Four quadrant previews are ready/);

    const wrongSize = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 100;
      canvas.height = 100;
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#source").setInputFiles({
      name: "wrong-size.png",
      mimeType: "image/png",
      buffer: Buffer.from(wrongSize, "base64")
    });
    await page.waitForFunction(() => /Wrong dimensions:/.test(document.querySelector("#status").textContent));
    assert.equal(await page.locator("#preview canvas").count(), 0);
  } finally {
    await browser.close();
  }
});
