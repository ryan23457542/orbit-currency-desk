import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../assets/characters/reference/rig-manifest.json", import.meta.url), "utf8"));
const states = JSON.parse(readFileSync(new URL("../assets/characters/reference/animation-states.json", import.meta.url), "utf8"));

test("reference rig keeps all four source characters mapped without claiming unfinished rigs are ready", () => {
  assert.deepEqual(Object.keys(manifest.characters).sort(), ["milo", "nora", "orbi", "tiko"]);
  assert.equal(manifest.constraints.preserveOriginalDesign, true);
  assert.equal(manifest.constraints.keepExistingStaticMascotCardsUnchanged, true);
  assert.equal(manifest.constraints.offlineFriendly, true);
  assert.equal(manifest.constraints.respectReducedMotion, true);
  assert.equal(manifest.constraints.doNotAnimateFlattenedPartsIndependently, true);
  assert.equal(manifest.characters.orbi.facialMasks.productionReady, false);
  assert.equal(manifest.characters.orbi.facialMasks.underlay, "rejected-inpaint-test");
  for (const name of ["milo", "nora", "tiko"]) {
    assert.equal(manifest.characters[name].status, "source-identified-not-rigged");
  }
});

test("animation state contract has reduced-motion fallbacks and safe priority", () => {
  for (const name of ["idle", "blink", "talk", "wave", "celebrate"]) {
    assert.ok(states.states[name], "Missing state: " + name);
    assert.equal(states.states[name].reducedMotion, "static");
    assert.ok(states.states[name].durationMs > 0);
  }
  assert.deepEqual(states.sequencing.priority, ["celebrate", "wave", "talk", "blink", "idle"]);
  assert.equal(states.guardrails.pauseWhenDocumentHidden, true);
  assert.equal(states.guardrails.pauseWhenReducedMotion, true);
  assert.equal(states.guardrails.noAutoplayAudio, true);
});
