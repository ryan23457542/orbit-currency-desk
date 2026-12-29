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
    assert.deepEqual(character.sourceRegion, {
      orbi: { x: 0, y: 0, w: 0.5, h: 0.5 },
      milo: { x: 0.5, y: 0, w: 0.5, h: 0.5 },
      nora: { x: 0, y: 0.5, w: 0.5, h: 0.5 },
      tiko: { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }
    }[name]);
  }
  assert.deepEqual(manifest.sourceDimensions, { width: 1212, height: 1297, channels: "RGBA" });
  assert.deepEqual(manifest.sourceCropPixels, {
    orbi: { x: 0, y: 0, width: 606, height: 648 },
    milo: { x: 606, y: 0, width: 606, height: 648 },
    nora: { x: 0, y: 648, width: 606, height: 649 },
    tiko: { x: 606, y: 648, width: 606, height: 649 }
  });
  assert.equal(manifest.assetReadiness.productionCharacterAssetsPresent, false);
  assert.equal(manifest.characters.orbi.facialMasks.productionReady, false);
  assert.equal(manifest.characters.orbi.facialMasks.underlay, "rejected-inpaint-test");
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
