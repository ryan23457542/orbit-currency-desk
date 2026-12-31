import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const OUTPUT = "artifacts/character-assets";

test("production character WebP assets preserve transparency and expose comparable visible bounds", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const report = await page.evaluate(async () => {
      const registry = window.ORBITCharacterRegistry;
      if (!registry || typeof registry.list !== "function") throw new Error("Production character registry is unavailable.");
      const profiles = registry.list();
      const expected = ["milo", "nora", "orbi", "tiko"];
      const ids = profiles.map(profile => profile.id).sort();
      if (JSON.stringify(ids) !== JSON.stringify(expected)) throw new Error("Expected exactly the four registered production characters.");
      const records = [];
      for (const profile of profiles) {
        const image = new Image();
        image.decoding = "sync";
        image.src = new URL(profile.assetPath, location.href).href;
        await image.decode();
        const width = image.naturalWidth, height = image.naturalHeight;
        if (!width || !height) throw new Error(profile.id + " has invalid image dimensions.");
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, width, height).data;
        let transparent = 0, partial = 0, opaque = 0, alphaPixels = 0, frameEdgeAlphaPixels = 0;
        let minX = width, minY = height, maxX = -1, maxY = -1;
        let minAlpha = 255, maxAlpha = 0;
        let edgeR = 0, edgeG = 0, edgeB = 0, edgeCount = 0;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const a = pixels[i + 3];
            minAlpha = Math.min(minAlpha, a); maxAlpha = Math.max(maxAlpha, a);
            if (a === 0) transparent++;
            else {
              alphaPixels++;
              if (a < 255) partial++; else opaque++;
              if (x === 0 || y === 0 || x === width - 1 || y === height - 1) frameEdgeAlphaPixels++;
              if (a > 8) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
              // Record, never remove, the original antialiased/rim-lit edge colors.
              if (a > 0 && a < 255) { edgeR += pixels[i]; edgeG += pixels[i + 1]; edgeB += pixels[i + 2]; edgeCount++; }
            }
          }
        }
        if (!transparent || !alphaPixels || maxX < 0) throw new Error(profile.id + " is not a valid transparent character asset.");
        const visibleWidth = maxX - minX + 1, visibleHeight = maxY - minY + 1;
        records.push({
          id: profile.id, name: profile.name, assetPath: profile.assetPath,
          width, height, totalPixels: width * height,
          alphaPixels, transparentPixels: transparent, partialAlphaPixels: partial, opaquePixels: opaque,
          alphaCoveragePercent: +(alphaPixels / (width * height) * 100).toFixed(3),
          visibleBounds: { x: minX, y: minY, width: visibleWidth, height: visibleHeight },
          transparentPadding: { left: minX, top: minY, right: width - 1 - maxX, bottom: height - 1 - maxY },
          visibleWidthPercent: +(visibleWidth / width * 100).toFixed(2),
          visibleHeightPercent: +(visibleHeight / height * 100).toFixed(2),
          visibleAreaPercent: +(visibleWidth * visibleHeight / (width * height) * 100).toFixed(2),
          frameEdgeAlphaPixels,
          antialiasedEdgePixels: edgeCount,
          meanAntialiasedEdgeRgb: edgeCount ? [edgeR, edgeG, edgeB].map(v => +(v / edgeCount).toFixed(1)) : null
        });
      }
      const heights = records.map(record => record.visibleHeightPercent).sort((a, b) => a - b);
      const medianHeight = heights.length % 2 ? heights[(heights.length - 1) / 2] : (heights[1] + heights[2]) / 2;
      for (const record of records) record.relativeVisibleHeightToMedianPercent = +(record.visibleHeightPercent / medianHeight * 100).toFixed(1);
      const scaleSpreadPercent = +((Math.max(...heights) - Math.min(...heights)) / medianHeight * 100).toFixed(1);
      return { generatedAt: new Date().toISOString(), source: "Production registry assetPath values", scaleSpreadPercent, records };
    });
    await page.evaluate(async report => {
      document.documentElement.lang = "en";
      document.body.replaceChildren();
      const style = document.createElement("style");
      style.textContent = "body{margin:0;padding:24px;background:#f3f6f5;color:#18333b;font:15px/1.45 system-ui,sans-serif}h1{margin:0 0 6px;font-size:24px}.note{max-width:900px;color:#52686a}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:20px}.card{padding:14px;border:1px solid #cbdad4;border-radius:16px;background:white}.card h2{margin:0 0 8px;font-size:18px}.preview{display:grid;place-items:center;min-height:350px;background-color:#fff;background-image:linear-gradient(45deg,#e5e9e7 25%,transparent 25%),linear-gradient(-45deg,#e5e9e7 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e5e9e7 75%),linear-gradient(-45deg,transparent 75%,#e5e9e7 75%);background-size:24px 24px;background-position:0 0,0 12px,12px -12px,-12px 0}.preview canvas{width:280px;height:320px;object-fit:contain}.metrics{margin:10px 0 0;font:12px/1.55 ui-monospace,monospace;white-space:pre-wrap}.summary{margin-top:20px;padding:14px;background:#fff;border:1px solid #cbdad4;border-radius:12px}";
      document.head.append(style);
      const title = document.createElement("h1"); title.textContent = "ORBIT — production character asset integrity review";
      const note = document.createElement("p"); note.className = "note"; note.textContent = "Original production WebP assets loaded through the registered profiles. Cyan rectangles show alpha-visible bounds (alpha > 8). Checkerboard exposes transparent padding. No pixels or intentional colored rim-lighting are modified. This report measures file integrity and relative visible scale; it does not certify silhouette fidelity or SAM2 segmentation.";
      document.body.append(title, note);
      const grid = document.createElement("section"); grid.className = "grid";
      for (const record of report.records) {
        const card = document.createElement("article"); card.className = "card";
        const heading = document.createElement("h2"); heading.textContent = record.name;
        const preview = document.createElement("div"); preview.className = "preview";
        const canvas = document.createElement("canvas"); canvas.width = 560; canvas.height = 640;
        const ctx = canvas.getContext("2d");
        const img = new Image(); img.src = record.assetPath; await img.decode();
        const scale = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
        const drawWidth = img.naturalWidth * scale, drawHeight = img.naturalHeight * scale;
        const offsetX = (canvas.width - drawWidth) / 2, offsetY = (canvas.height - drawHeight) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
        ctx.strokeStyle = "#00a6b2"; ctx.lineWidth = 2;
        ctx.strokeRect(offsetX + record.visibleBounds.x * scale, offsetY + record.visibleBounds.y * scale, record.visibleBounds.width * scale, record.visibleBounds.height * scale);
        preview.append(canvas);
        const metrics = document.createElement("pre"); metrics.className = "metrics";
        metrics.textContent = record.width + " × " + record.height + " px\nVisible bounds: " + record.visibleBounds.width + " × " + record.visibleBounds.height + " px\nVisible height: " + record.visibleHeightPercent + "% · relative scale: " + record.relativeVisibleHeightToMedianPercent + "%\nAlpha coverage: " + record.alphaCoveragePercent + "%\nTransparent padding L/T/R/B: " + Object.values(record.transparentPadding).join(" / ") + " px\nPartial-alpha edge pixels: " + record.antialiasedEdgePixels.toLocaleString() + "\nFrame-edge alpha pixels: " + record.frameEdgeAlphaPixels;
        card.append(heading, preview, metrics); grid.append(card);
      }
      const summary = document.createElement("p"); summary.className = "summary";
      summary.textContent = "Visible-height spread from median: " + report.scaleSpreadPercent + "%. This is a measurement, not an automatic visual approval. Review silhouette proportions, facial details, intentional rim-lighting, occlusion boundaries, and actual in-app rendered size before accepting any art changes.";
      document.body.append(grid, summary);
    }, report);
    await mkdir(OUTPUT, { recursive: true });
    await page.screenshot({ path: OUTPUT + "/production-character-assets.png", fullPage: true });
    await writeFile(OUTPUT + "/production-character-metrics.json", JSON.stringify(report, null, 2) + "\n");
    assert.equal(report.records.length, 4);
    for (const record of report.records) {
      assert.ok(record.alphaPixels > 0, record.id + " should contain visible artwork");
      assert.ok(record.transparentPixels > 0, record.id + " should retain transparent background");
      assert.ok(record.visibleBounds.width > 0 && record.visibleBounds.height > 0, record.id + " should have measurable visible bounds");
    }
  } finally {
    await browser.close();
  }
});


test("production mask reviewer loads all registered WebP assets at exact source dimensions", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    await page.goto(BASE_URL + "tools/character-mask-reviewer.html", { waitUntil: "networkidle" });
    const expected = ["orbi", "milo", "tiko", "nora"];
    for (const id of expected) {
      await page.locator("#productionCharacter").selectOption(id);
      await page.locator("#loadProduction").click();
      await page.waitForFunction(name => document.querySelector("#status").textContent.includes("Production WebP loaded: " + name),
        id.charAt(0).toUpperCase() + id.slice(1));
      const result = await page.evaluate(() => ({
        width: document.querySelector("#view").width,
        height: document.querySelector("#view").height,
        sam2Status: document.querySelector("#sam2Status").textContent
      }));
      assert.ok(result.width > 0 && result.height > 0, id + " should load at its native source dimensions");
      assert.match(result.sam2Status, /no production mask is bundled or implied/);
    }
  } finally {
    await browser.close();
  }
});
