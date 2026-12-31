import test from "node:test";
import assert from "node:assert/strict";
import core from "../src/characters/core/character-contract.js";
import orbi from "../src/characters/orbi/profile.js";
import milo from "../src/characters/milo/profile.js";
import tiko from "../src/characters/tiko/profile.js";
import nora from "../src/characters/nora/profile.js";
import registryCore from "../src/characters/core/character-registry.js";
import browserAdapter from "../src/adapters/browser/character-screen-adapter.js";
import moduleRegistryCore from "../src/characters/core/character-module-registry.js";

test("registers four independent immutable character profiles", () => {
  const profiles = [orbi, milo, tiko, nora];
  const registry = registryCore.createRegistry(profiles);
  assert.deepEqual(registry.list().map(profile => profile.id), ["orbi", "milo", "tiko", "nora"]);
  for (const profile of profiles) {
    assert.ok(Object.isFrozen(profile));
    assert.ok(Object.isFrozen(profile.presentationStates));
    assert.equal(registry.get(profile.id), profile);
    assert.ok(profile.assetPath.startsWith("assets/characters/" + profile.folder + "/"));
    assert.deepEqual(profile.presentationStates, [...core.STATES]);
  }
  assert.equal(registry.get("unknown"), null);
});

test("rejects invalid profiles, unsafe asset paths and duplicate registrations", () => {
  assert.throws(() => core.defineCharacter({ id: "Bad ID" }), /stable lowercase identifier/);
  assert.throws(() => core.defineCharacter({ id: "safe", name: "Safe", folder: "Orbi", assetPath: "assets/characters/Milo/Milo.webp", speaker: "guide", dialogueKey: "safe" }), /approved folder/);
  assert.throws(() => registryCore.createRegistry([orbi, orbi]), /Duplicate character id/);
});

test("browser screen adapter maps app context without mixing character profiles", () => {
  const registry = registryCore.createRegistry([orbi, milo, tiko, nora]);
  const adapter = browserAdapter.create(registry);
  const expected = {
    home: ["orbi", "welcome", "characterHome"],
    converter: ["milo", "guide", "characterConverter"],
    trade: ["tiko", "help", "characterTrade"],
    success: ["nora", "success", "characterSuccess"]
  };
  for (const [screen, values] of Object.entries(expected)) {
    const resolved = adapter.resolve(screen);
    assert.deepEqual([resolved.profile.id, resolved.speaker, resolved.dialogueKey], values);
  }
  assert.equal(adapter.resolve("unknown"), null);
});


test("optional character modules register independently without cross-character leakage", () => {
  const registry = registryCore.createRegistry([orbi, milo, tiko, nora]);
  const modules = moduleRegistryCore.createModuleRegistry(registry);
  const orbiBehavior = Object.freeze({ decide: () => "listening" });
  modules.register("orbi", "behavior", orbiBehavior);
  modules.register("milo", "dialogue", { en: { greeting: "Hello" } });
  assert.equal(modules.get("orbi", "behavior"), orbiBehavior);
  assert.equal(modules.get("orbi", "dialogue"), null);
  assert.equal(modules.get("milo", "behavior"), null);
  assert.deepEqual(Object.keys(modules.list("tiko")), []);
  assert.equal(modules.has("milo", "dialogue"), true);
  assert.throws(() => modules.register("orbi", "behavior", {}), /already registered/);
  assert.throws(() => modules.register("unknown", "behavior", {}), /Unknown character/);
  assert.throws(() => modules.register("nora", "mood", {}), /Unsupported character module type/);
  assert.throws(() => modules.register("nora", "animationMap", null), /must be an object or function/);
});
