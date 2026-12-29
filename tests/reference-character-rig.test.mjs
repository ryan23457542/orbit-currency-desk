import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../assets/characters/reference/rig-manifest.json", import.meta.url), "utf8"));
const states = JSON.parse(readFileSync(new URL("../assets/characters/reference/animation-states.json", import.meta.url), "utf8"));
const stateNames = ["idle", "blink", "talk", "wave", "celebrate"];
const requiredLayers = ["body", "eyes", "mouth", "leftArm", "rightArm", "legs"];

test("reference rig maps the four exact source characters without claiming unfinished rigs are ready", () => {
  assert.deepEqual(Object.keys(manifest.characters).sort(), ["milo", "nora", "orbi", "tiko"]);
  assert.equal(manifest.constraints.preserveOriginalDesign, true);
  assert.equal(manifest.constraints.keepExistingStaticMascotCardsUnchanged, true);
  assert.equal(manifest.constraints.offlineFriendly, true);
  assert.equal(manifest.constraints.respectReducedMotion, true);
  assert.equal(manifest.constraints.doNotAnimateFlattenedPartsIndependently, true);

  for (const [name, character] of Object.entries(manifest.characters)) {
    assert.deepEqual(character.layers, requiredLayers);
    assert.equal(character.asset, null, name + " must not point to an uncommitted asset");
    const crop = manifest.sourceCropPixels[name];
    assert.deepEqual(character.sourceRegion, {
      x: crop.x / manifest.sourceDimensions.width,
      y: crop.y / manifest.sourceDimensions.height,
      w: crop.width / manifest.sourceDimensions.width,
      h: crop.height / manifest.sourceDimensions.height
    });
    assert.ok(character.sourceRegion.x >= 0 && character.sourceRegion.y >= 0);
    assert.ok(character.sourceRegion.x + character.sourceRegion.w <= 1);
    assert.ok(character.sourceRegion.y + character.sourceRegion.h <= 1);
  }
  assert.deepEqual(manifest.sourceDimensions, { width: 1212, height: 1297, channels: "RGBA" });
  assert.deepEqual(manifest.sourceCropPixels, {
    orbi: { x: 0, y: 0, width: 606, height: 648 },
    milo: { x: 606, y: 0, width: 606, height: 648 },
    nora: { x: 0, y: 648, width: 606, height: 649 },
    tiko: { x: 606, y: 648, width: 606, height: 649 }
  });
  const { width, height } = manifest.sourceDimensions;
  const crops = Object.values(manifest.sourceCropPixels);
  assert.equal(crops.reduce((sum, crop) => sum + crop.width * crop.height, 0), width * height);
  assert.equal(Math.max(...crops.map(crop => crop.x + crop.width)), width);
  assert.equal(Math.max(...crops.map(crop => crop.y + crop.height)), height);
  for (let i = 0; i < crops.length; i++) {
    for (let j = i + 1; j < crops.length; j++) {
      const a = crops[i], b = crops[j];
      const overlapX = Math.max(a.x, b.x) < Math.min(a.x + a.width, b.x + b.width);
      const overlapY = Math.max(a.y, b.y) < Math.min(a.y + a.height, b.y + b.height);
      assert.equal(overlapX && overlapY, false, "Source crops must not overlap");
    }
  }
  assert.equal(manifest.assetReadiness.productionCharacterAssetsPresent, false);
  assert.equal(manifest.characters.orbi.facialMasks.productionReady, false);
  assert.equal(manifest.characters.orbi.facialMasks.underlay, "rejected-inpaint-test");

  const faceMasks = JSON.parse(readFileSync(new URL("../assets/characters/reference/orbi-face-masks.v0.json", import.meta.url), "utf8"));
  assert.deepEqual(faceMasks.coordinate_space, {
    width: manifest.sourceCropPixels.orbi.width,
    height: manifest.sourceCropPixels.orbi.height,
    origin: "top-left",
    units: "source pixels"
  });
  for (const [feature, mask] of Object.entries(faceMasks.masks)) {
    assert.ok(mask.polygon.length >= 3, feature + " needs a closed polygon outline");
    for (const [x, y] of mask.polygon) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), feature + " coordinates must be finite");
      assert.ok(x >= 0 && x < faceMasks.coordinate_space.width, feature + " x is outside the source crop");
      assert.ok(y >= 0 && y < faceMasks.coordinate_space.height, feature + " y is outside the source crop");
    }
    assert.equal(mask.quality, "manual rough polygon; requires edge refinement");
  }
  assert.match(faceMasks.important, /Do not use it in production/);
  for (const name of ["milo", "nora", "tiko"]) {
    assert.equal(manifest.characters[name].status, "source-identified-assets-not-created-not-rigged");
  }
});

test("animation states have reduced-motion fallbacks and valid sequencing references", () => {
  for (const name of stateNames) {
    assert.ok(states.states[name], "Missing state: " + name);
    assert.equal(states.states[name].reducedMotion, "static");
    assert.ok(states.states[name].durationMs > 0);
  }

  assert.deepEqual(states.sequencing.priority, ["celebrate", "wave", "talk", "blink", "idle"]);
  assert.equal(new Set(states.sequencing.priority).size, stateNames.length);
  assert.deepEqual([...states.sequencing.priority].sort(), [...stateNames].sort());

  for (const [rule, overlaps] of Object.entries(states.sequencing).filter(([key]) => key.endsWith("MayOverlap"))) {
    assert.ok(rule.length > 0);
    for (const overlap of overlaps) assert.ok(states.states[overlap], "Unknown overlap state: " + overlap);
  }

  assert.equal(states.guardrails.pauseWhenDocumentHidden, true);
  assert.equal(states.guardrails.pauseWhenReducedMotion, true);
  assert.equal(states.guardrails.noAutoplayAudio, true);
});
