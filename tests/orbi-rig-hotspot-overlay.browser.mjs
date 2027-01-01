import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const SOURCE_PATH = "assets/characters/Orbi/Orbi.webp";
const SVG_PATH = "docs/reviews/orbi-rig-hotspot-overlay.svg";
const DETAIL_SHEET_PATH = "docs/reviews/orbi-rig-hotspot-detail-sheet.svg";
const MANIFEST_PATH = "docs/reviews/orbi-rig-hotspot-review.json";
const OUTPUT = "artifacts/orbi-rig-hotspot-review";

test("Orbi hotspot SVG renders the exact source artwork and matches its review manifest", async () => {
  const [source, svg, manifestText] = await Promise.all([
    readFile(SOURCE_PATH),
    readFile(SVG_PATH, "utf8"),
    readFile(MANIFEST_PATH, "utf8")
  ]);
  const manifest = JSON.parse(manifestText);
  const gitBlobHeader = Buffer.from("blob " + source.length + "\0", "utf8");
  const sourceSha = createHash("sha1").update(gitBlobHeader).update(source).digest("hex");
  assert.equal(sourceSha, manifest.source.blob_sha, "source WebP SHA must match the review manifest");
  assert.match(svg, new RegExp('width="' + manifest.source.width + '"'));
  assert.match(svg, new RegExp('height="' + manifest.source.height + '"'));
  assert.match(svg, new RegExp('viewBox="0 0 ' + manifest.source.width + " " + manifest.source.height + '"'));
  assert.match(svg, /xlink:href="\.\.\/\.\.\/assets\/characters\/Orbi\/Orbi\.webp"/);

  const circles = [...svg.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"\/>/g)];
  assert.equal(circles.length, manifest.markers.length * 2, "each hotspot must have an outer and center circle");
  const labels = [...svg.matchAll(/<text x="(\d+)" y="(\d+)">(\d+)<\/text>/g)];
  assert.equal(labels.length, manifest.markers.length, "each hotspot must have exactly one numbered label");
  manifest.markers.forEach((marker, index) => {
    const outer = circles[index];
    const center = circles[index + manifest.markers.length];
    assert.deepEqual(
      outer.slice(1).map(Number),
      [marker.x, marker.y, marker.radius],
      "outer hotspot geometry must match manifest marker " + marker.id
    );
    assert.deepEqual(
      center.slice(1).map(Number),
      [marker.x, marker.y, 16],
      "center hotspot geometry must match manifest marker " + marker.id
    );
    assert.deepEqual(
      labels[index].slice(1).map(Number),
      [marker.x, marker.y + 7, marker.id],
      "marker label position and number must match marker " + marker.id
    );
    assert.equal(marker.review_status, "pending", "rendering must not approve a boundary");
  });
  assert.equal(typeof manifest.approval.svg_rendered_composite_review, "boolean", "rendered-composite review is tracked independently");
  assert.equal(manifest.approval.boundary_paths_approved, false, "rendering must never approve boundary paths");
  assert.equal(manifest.approval.rig_source_approved, false, "rendering must never approve the rig source");

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: manifest.source.width, height: manifest.source.height },
      deviceScaleFactor: 1
    });
    await page.goto(BASE_URL + SVG_PATH, { waitUntil: "load" });
    const svgImage = await page.locator("svg image").evaluate((element) => ({
      href: element.getAttribute("href") || element.getAttributeNS("http://www.w3.org/1999/xlink", "href"),
      x: element.x.baseVal.value,
      y: element.y.baseVal.value,
      width: element.width.baseVal.value,
      height: element.height.baseVal.value,
      bounds: (() => {
        const box = element.getBBox();
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      })()
    }));
    assert.equal(
      new URL(svgImage.href, page.url()).href,
      new URL("/" + SOURCE_PATH, page.url()).href,
      "the actual SVG image element must resolve to the exact source artwork"
    );
    assert.deepEqual(
      { x: svgImage.x, y: svgImage.y, width: svgImage.width, height: svgImage.height },
      { x: 0, y: 0, width: manifest.source.width, height: manifest.source.height },
      "the SVG image element must cover the full native source canvas"
    );
    assert.deepEqual(svgImage.bounds, {
      x: 0, y: 0, width: manifest.source.width, height: manifest.source.height
    }, "the embedded SVG image must occupy the native source canvas");

    const rendered = await page.evaluate(async (relativeHref) => {
      const sourceUrl = new URL(relativeHref, location.href);
      const response = await fetch(sourceUrl);
      if (!response.ok) {
        throw new Error("Embedded SVG source request failed: " + response.status);
      }
      const bitmap = await createImageBitmap(await response.blob());
      const dimensions = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return { url: sourceUrl.href, ...dimensions };
    }, svgImage.href);
    assert.equal(
      rendered.url,
      new URL("/" + SOURCE_PATH, BASE_URL).href,
      "the embedded SVG source URL must resolve to the manifest source path"
    );
    assert.deepEqual(
      { width: rendered.width, height: rendered.height },
      { width: manifest.source.width, height: manifest.source.height },
      "the asset referenced by the SVG must load and decode at native dimensions"
    );

    await mkdir(OUTPUT, { recursive: true });
    const screenshot = await page.locator("svg").screenshot({ omitBackground: true, type: "png" });
    await writeFile(OUTPUT + "/orbi-hotspot-overlay.png", screenshot);
    const screenshotDataUrl = "data:image/png;base64," + screenshot.toString("base64");
    const compositeCheck = await page.evaluate(async ({ sourcePath, screenshotDataUrl, markers, width, height }) => {
      const loadImage = async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      };
      const [sourceImage, svgComposite] = await Promise.all([
        loadImage(new URL("/" + sourcePath, location.href).href),
        loadImage(screenshotDataUrl)
      ]);
      if (svgComposite.naturalWidth !== width || svgComposite.naturalHeight !== height) {
        throw new Error("Rendered browser screenshot dimensions do not match the native source canvas: " +
          svgComposite.naturalWidth + "x" + svgComposite.naturalHeight);
      }
      const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(sourceImage, 0, 0, width, height);
      const sourcePixels = context.getImageData(0, 0, width, height).data;
      context.clearRect(0, 0, width, height);
      context.drawImage(svgComposite, 0, 0, width, height);
      const compositePixels = context.getImageData(0, 0, width, height).data;
      const excluded = (x, y) =>
        (y < 60 && x < 1120) ||
        markers.some((marker) => Math.hypot(x - marker.x, y - marker.y) <= marker.radius + 5);
      let compared = 0;
      let excludedPixels = 0;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if (excluded(x, y)) {
            excludedPixels += 1;
            continue;
          }
          const offset = (y * width + x) * 4;
          for (let channel = 0; channel < 4; channel += 1) {
            if (sourcePixels[offset + channel] !== compositePixels[offset + channel]) {
              throw new Error("SVG composite changed source pixel at (" + x + ", " + y + "), channel " + channel);
            }
          }
          compared += 1;
        }
      }
      return { compared, excludedPixels, totalPixels: width * height,
        sourceDimensions: [sourceImage.naturalWidth, sourceImage.naturalHeight],
        compositeDimensions: [svgComposite.naturalWidth, svgComposite.naturalHeight] };
    }, {
      sourcePath: SOURCE_PATH,
      screenshotDataUrl,
      markers: manifest.markers.map(({ x, y, radius }) => ({ x, y, radius })),
      width: manifest.source.width,
      height: manifest.source.height
    });
    assert.ok(compositeCheck.compared >= 1_000_000, "pixel comparison must cover at least one million unannotated source pixels");
    assert.equal(compositeCheck.compared + compositeCheck.excludedPixels, manifest.source.width * manifest.source.height,
      "every native-canvas pixel must be either compared or explicitly excluded as annotation area");
    assert.deepEqual(compositeCheck.sourceDimensions, [manifest.source.width, manifest.source.height]);
    assert.deepEqual(compositeCheck.compositeDimensions, [manifest.source.width, manifest.source.height]);
 
    const detailPage = await browser.newPage({
      viewport: { width: 1170, height: 1170 },
      deviceScaleFactor: 1
    });
    await detailPage.goto(BASE_URL + DETAIL_SHEET_PATH, { waitUntil: "load" });
    const detailPanels = detailPage.locator('svg > g[id^="marker-"]');
    assert.equal(await detailPanels.count(), manifest.markers.length,
      "native-source detail sheet must contain one crop for every hotspot");
    const detailGeometry = await detailPanels.evaluateAll((panels) => panels.map((panel) => {
      const viewport = panel.querySelector("svg");
      const image = viewport?.querySelector("image");
      return {
        id: panel.id,
        viewBox: viewport?.getAttribute("viewBox"),
        href: image?.getAttribute("href") || image?.getAttributeNS("http://www.w3.org/1999/xlink", "href"),
        width: image?.getAttribute("width"),
        height: image?.getAttribute("height")
      };
    }));
    detailGeometry.forEach((panel, index) => {
      const marker = manifest.markers[index];
      assert.equal(panel.id, "marker-" + marker.id, "detail crop order must match marker IDs");
      assert.equal(panel.viewBox, (marker.x - 90) + " " + (marker.y - 82.5) + " 180 165",
        "detail crop must use the wider 180 by 165 source-coordinate window centered on the provisional locator");
      assert.equal(panel.href, "../../assets/characters/Orbi/Orbi.webp",
        "each detail crop must use the original source artwork");
      assert.equal(panel.width, "1239");
      assert.equal(panel.height, "1270");
    });
    await mkdir(OUTPUT, { recursive: true });
    const detailScreenshot = await detailPage.locator("svg").first().screenshot({ type: "png" });
    await writeFile(OUTPUT + "/orbi-hotspot-detail-sheet.png", detailScreenshot);

  } finally {
    await browser.close();
  }
});
