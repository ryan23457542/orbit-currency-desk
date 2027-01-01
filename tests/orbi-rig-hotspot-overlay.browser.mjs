import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const SOURCE_PATH = "assets/characters/Orbi/Orbi.webp";
const SVG_PATH = "docs/reviews/orbi-rig-hotspot-overlay.svg";
const MANIFEST_PATH = "docs/reviews/orbi-rig-hotspot-review.json";
const OUTPUT = "artifacts/orbi-rig-hotspot-review";

test("Orbi hotspot SVG renders the exact source artwork and matches its review manifest", async () => {
  const [source, svg, manifestText] = await Promise.all([
    readFile(SOURCE_PATH),
    readFile(SVG_PATH, "utf8"),
    readFile(MANIFEST_PATH, "utf8")
  ]);
  const manifest = JSON.parse(manifestText);
  const sourceSha = createHash("sha1").update(source).digest("hex");
  assert.equal(sourceSha, manifest.source.blob_sha, "source WebP SHA must match the review manifest");
  assert.match(svg, new RegExp('width="' + manifest.source.width + '"'));
  assert.match(svg, new RegExp('height="' + manifest.source.height + '"'));
  assert.match(svg, new RegExp('viewBox="0 0 ' + manifest.source.width + " " + manifest.source.height + '"'));
  assert.match(svg, /xlink:href="\.\.\/\.\.\/assets\/characters\/Orbi\/Orbi\.webp"/);

  const circles = [...svg.matchAll(/<circle cx="(\\d+)" cy="(\\d+)" r="(\\d+)"\/>/g)];
  const markerDots = circles.filter((_, index) => index >= manifest.markers.length);
  assert.equal(circles.length, manifest.markers.length * 2, "each hotspot must have an outer and center circle");
  for (const marker of manifest.markers) {
    assert.ok(svg.includes('cx="' + marker.x + '" cy="' + marker.y + '"'), "missing marker coordinates for " + marker.id);
    assert.ok(svg.includes('>' + marker.id + '</text>'), "missing marker label " + marker.id);
    assert.equal(marker.review_status, "pending", "rendering must not approve a boundary");
  }
  assert.equal(manifest.approval.svg_rendered_composite_review, false, "automated rendering is not human visual approval");
  assert.equal(manifest.approval.boundary_paths_approved, false);
  assert.equal(manifest.approval.rig_source_approved, false);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: manifest.source.width, height: manifest.source.height },
      deviceScaleFactor: 1
    });
    await page.goto(BASE_URL + SVG_PATH, { waitUntil: "load" });
    const rendered = await page.evaluate(async (sourcePath) => {
      const image = new Image();
      image.src = new URL(sourcePath, location.origin).href;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight, complete: image.complete };
    }, "/" + SOURCE_PATH);
    assert.deepEqual(rendered, {
      width: manifest.source.width,
      height: manifest.source.height,
      complete: true
    }, "browser must decode the exact source image at native dimensions");
    await mkdir(OUTPUT, { recursive: true });
    await page.screenshot({ path: OUTPUT + "/orbi-hotspot-overlay.png", fullPage: true });
  } finally {
    await browser.close();
  }
});
