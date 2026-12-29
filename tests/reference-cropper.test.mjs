import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../tools/character-reference-cropper.html", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../assets/characters/reference/rig-manifest.json", import.meta.url), "utf8"));

function extractObject(source, pattern, label) {
  const match = source.match(pattern);
  assert.ok(match, label + " declaration must exist");
  const jsonCompatible = match[1].replace(/([{,]\s*)([A-Za-z_$][\w$]*)(\s*:)/g, '$1"$2"$3');
  return JSON.parse(jsonCompatible);
}

test("browser cropper source dimensions match the canonical rig manifest", () => {
  const expected = extractObject(
    html,
    /const EXPECTED = (\{[^;]+\});/,
    "EXPECTED"
  );
  assert.deepEqual(expected, {
    width: manifest.sourceDimensions.width,
    height: manifest.sourceDimensions.height
  });
});

test("browser cropper uses the four exact manifest pixel rectangles", () => {
  const match = html.match(/const crops = (\[[\s\S]*?\]);/);
  assert.ok(match, "crop rectangle list must exist");
  const jsonCompatible = match[1].replace(/([{,]\s*)([A-Za-z_$][\w$]*)(\s*:)/g, '$1"$2"$3');
  const cropperCrops = JSON.parse(jsonCompatible);
  const expectedCrops = Object.entries(manifest.sourceCropPixels).map(([name, crop]) => ({
    name,
    x: crop.x,
    y: crop.y,
    width: crop.width,
    height: crop.height
  }));
  assert.deepEqual(
    cropperCrops.map(({ name, x, y, width, height }) => ({ name, x, y, width, height })),
    expectedCrops
  );
  assert.deepEqual(cropperCrops.map(crop => crop.label), ["Orbi", "Milo", "Nora", "Tiko"]);
});

test("cropper validates PNG input and exact dimensions before exporting", () => {
  assert.match(html, /accept="image\/png"/);
  assert.match(html, /file\.type !== "image\/png"/);
  assert.match(html, /image\.naturalWidth !== EXPECTED\.width/);
  assert.match(html, /image\.naturalHeight !== EXPECTED\.height/);
  assert.match(html, /canvas\.toBlob\([\s\S]*?"image\/png"/);
  assert.match(html, /getImageData\([\s\S]*?pixels\[i\] < 255/);
});

test("cropper remains local and does not upload or alter the source artwork", () => {
  assert.match(html, /drawImage\([\s\S]*?crop\.x, crop\.y, crop\.width, crop\.height/);
  assert.match(html, /does not redraw, recolor, trim, or retouch/);
  assert.doesNotMatch(html, /fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|WebSocket/);
});
