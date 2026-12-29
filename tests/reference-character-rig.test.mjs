import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../assets/characters/reference/rig-manifest.json", import.meta.url), "utf8"));
const states = JSON.parse(readFileSync(new URL("../assets/characters/reference/animation-states.json", import.meta.url), "utf8"));
const stateNames = ["idle", "blink", "talk", "wave", "celebrate"];
const requiredLayers = ["body", "eyes", "mouth", "leftArm", "rightArm", "legs"];


function orientation(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function segmentsProperlyIntersect(a, b, c, d) {
  const o1 = orientation(a, b, c), o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a), o4 = orientation(c, d, b);
  return ((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
    ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0));
}

function pointInsidePolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    const crosses = (a[1] > point[1]) !== (b[1] > point[1]) &&
      point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0];
    if (crosses) inside = !inside;
  }
  return inside;
}

function polygonsHaveInteriorOverlap(a, b) {
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i], a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      if (segmentsProperlyIntersect(a1, a2, b[j], b[(j + 1) % b.length])) return true;
    }
  }
  return pointInsidePolygon(a[0], b) || pointInsidePolygon(b[0], a);
}

function pointOnSegment(point, a, b) {
  const epsilon = 1e-9;
  return Math.abs(orientation(a, b, point)) <= epsilon &&
    point[0] >= Math.min(a[0], b[0]) - epsilon &&
    point[0] <= Math.max(a[0], b[0]) + epsilon &&
    point[1] >= Math.min(a[1], b[1]) - epsilon &&
    point[1] <= Math.max(a[1], b[1]) + epsilon;
}

function segmentsIntersectIncludingTouches(a, b, c, d) {
  const o1 = orientation(a, b, c), o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a), o4 = orientation(c, d, b);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
      ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  return pointOnSegment(c, a, b) || pointOnSegment(d, a, b) ||
    pointOnSegment(a, c, d) || pointOnSegment(b, c, d);
}

function polygonIsSimple(polygon) {
  for (let i = 0; i < polygon.length; i++) {
    const previous = polygon[(i + polygon.length - 1) % polygon.length];
    const current = polygon[i];
    const next = polygon[(i + 1) % polygon.length];
    const incomingX = previous[0] - current[0], incomingY = previous[1] - current[1];
    const outgoingX = next[0] - current[0], outgoingY = next[1] - current[1];
    if (current[0] === next[0] && current[1] === next[1]) return false;
    // Adjacent edges may share their endpoint, but must not double back over
    // one another along the same ray.
    if (Math.abs(orientation(previous, current, next)) <= 1e-9 &&
        incomingX * outgoingX + incomingY * outgoingY > 0) return false;
  }
  for (let i = 0; i < polygon.length; i++) {
    const a1 = polygon[i], a2 = polygon[(i + 1) % polygon.length];
    for (let j = i + 1; j < polygon.length; j++) {
      if (j === (i + 1) % polygon.length || (j + 1) % polygon.length === i) continue;
      if (segmentsIntersectIncludingTouches(a1, a2, polygon[j], polygon[(j + 1) % polygon.length])) return false;
    }
  }
  return true;
}


test("polygon geometry guard rejects non-adjacent touches and zero-length edges", () => {
  assert.equal(polygonIsSimple([[0, 0], [4, 0], [4, 3], [0, 3]]), true,
    "a clean rectangle should be simple");
  assert.equal(polygonIsSimple([[0, 0], [4, 3], [0, 3], [4, 0]]), false,
    "a bow-tie polygon must be rejected");
  assert.equal(polygonIsSimple([[0, 0], [4, 0], [2, 0], [2, 2], [0, 2]]), false,
    "a non-adjacent edge touching another edge must be rejected");
  assert.equal(polygonIsSimple([[0, 0], [4, 0], [4, 0], [0, 3]]), false,
    "a zero-length edge must be rejected");
  assert.equal(polygonIsSimple([[0, 0], [4, 0], [2, 0], [2, 2], [0, 2]]), false,
    "adjacent collinear edges must not double back over the same segment");
});

test("Orbi facial authoring polygons are simple and do not overlap each other", () => {
  const masks = JSON.parse(readFileSync(new URL("../assets/characters/reference/orbi-face-masks.v0.json", import.meta.url), "utf8")).masks;
  const entries = Object.entries(masks);
  for (const [name, mask] of entries) {
    assert.ok(polygonIsSimple(mask.polygon), name + " polygon must not self-intersect");
    assert.equal(new Set(mask.polygon.map(([x, y]) => x + "," + y)).size, mask.polygon.length,
      name + " polygon must not repeat vertices");
    const twiceArea = mask.polygon.reduce((sum, point, index) => {
      const next = mask.polygon[(index + 1) % mask.polygon.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0);
    assert.ok(Math.abs(twiceArea) > 100, name + " polygon must have meaningful non-zero area");
  }
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      assert.equal(
        polygonsHaveInteriorOverlap(entries[i][1].polygon, entries[j][1].polygon),
        false,
        entries[i][0] + " and " + entries[j][0] + " masks must not overlap"
      );
    }
  }
});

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
  assert.equal(manifest.characters.orbi.limbMasks.productionReady, false);
  assert.deepEqual(manifest.characters.orbi.limbMasks.features, ["left-arm", "right-arm"]);

  const armMasks = JSON.parse(readFileSync(new URL("../assets/characters/reference/orbi-arm-masks.v0.json", import.meta.url), "utf8"));
  assert.deepEqual(armMasks.coordinate_space, { width: 606, height: 648, origin: "top-left", units: "source pixels" });
  assert.equal(armMasks.productionReady, false);
  assert.deepEqual(Object.keys(armMasks.masks).sort(), ["left-arm", "right-arm"]);
  const armEntries = Object.entries(armMasks.masks);
  for (const [name, mask] of armEntries) {
    assert.ok(polygonIsSimple(mask.polygon), name + " polygon must not self-intersect");
    assert.equal(new Set(mask.polygon.map(([x, y]) => x + "," + y)).size, mask.polygon.length,
      name + " polygon must not repeat vertices");
    const twiceArea = mask.polygon.reduce((sum, point, index) => {
      const next = mask.polygon[(index + 1) % mask.polygon.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0);
    assert.ok(Math.abs(twiceArea) > 100, name + " polygon must have meaningful non-zero area");
    assert.equal(mask.quality, "manual rough polygon; requires edge refinement");
    for (const [x, y] of mask.polygon) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), name + " coordinates must be finite");
      assert.ok(x >= 0 && x < armMasks.coordinate_space.width, name + " x is outside the source crop");
      assert.ok(y >= 0 && y < armMasks.coordinate_space.height, name + " y is outside the source crop");
    }
  }
  assert.equal(
    polygonsHaveInteriorOverlap(armEntries[0][1].polygon, armEntries[1][1].polygon),
    false,
    "left and right arm authoring masks must not overlap"
  );
  assert.match(armMasks.important, /do not animate or overlay independently/i);

  const bodyLegMasks = JSON.parse(readFileSync(new URL("../assets/characters/reference/orbi-body-leg-masks.v0.json", import.meta.url), "utf8"));
  assert.deepEqual(bodyLegMasks.coordinate_space, { width: 606, height: 648, origin: "top-left", units: "source pixels" });
  assert.equal(bodyLegMasks.productionReady, false);
  assert.deepEqual(Object.keys(bodyLegMasks.masks).sort(), ["body", "left-leg", "right-leg"]);
  for (const [name, mask] of Object.entries(bodyLegMasks.masks)) {
    assert.ok(polygonIsSimple(mask.polygon), name + " polygon must not self-intersect");
    assert.equal(new Set(mask.polygon.map(([x, y]) => x + "," + y)).size, mask.polygon.length,
      name + " polygon must not repeat vertices");
    const twiceArea = mask.polygon.reduce((sum, point, index) => {
      const next = mask.polygon[(index + 1) % mask.polygon.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0);
    assert.ok(Math.abs(twiceArea) > 100, name + " polygon must have meaningful non-zero area");
    assert.equal(mask.quality, "rough-manual-authoring-boundary");
    for (const [x, y] of mask.polygon) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), name + " coordinates must be finite");
      assert.ok(x >= 0 && x < bodyLegMasks.coordinate_space.width, name + " x is outside the source crop");
      assert.ok(y >= 0 && y < bodyLegMasks.coordinate_space.height, name + " y is outside the source crop");
    }
  }
  assert.match(bodyLegMasks.important.join(" "), /do not overlay independently/i);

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

test("Orbi occlusion underlay plan keeps flattened-part animation behind an explicit visual approval gate", () => {
  const plan = readFileSync(new URL("../assets/characters/reference/orbi-occlusion-underlay-plan.md", import.meta.url), "utf8");
  assert.match(plan, /Production readiness remains false/);
  assert.match(plan, /previous generic inpainting experiment produced visible dark\/gray artifacts and is rejected/i);
  assert.match(plan, /visually indistinguishable from the original source/i);
  assert.match(plan, /automated geometry tests alone are insufficient/i);
  assert.match(plan, /Live companion UI: unchanged/);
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
