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
  assert.equal(modules.get("orbi", "behavior").decide, orbiBehavior.decide);
  assert.ok(Object.isFrozen(modules.get("orbi", "behavior")));
  assert.equal(modules.get("orbi", "dialogue"), null);
  assert.equal(modules.get("milo", "behavior"), null);
  assert.deepEqual(Object.keys(modules.list("tiko")), []);
  assert.equal(modules.has("milo", "dialogue"), true);
  assert.throws(() => modules.register("orbi", "behavior", {}), /already registered/);
  assert.throws(() => modules.register("unknown", "behavior", {}), /Unknown character/);
  assert.throws(() => modules.register("nora", "mood", {}), /Unsupported character module type/);
  assert.throws(() => modules.register("nora", "animationMap", null), /must be an object or function/);
});

test("data modules are deeply immutable snapshots isolated from caller mutation", () => {
  const registry = registryCore.createRegistry([orbi, milo, tiko, nora]);
  const modules = moduleRegistryCore.createModuleRegistry(registry);
  const source = { en: { greeting: "Hello" }, states: ["idle", "thinking"] };
  const registered = modules.register("milo", "dialogue", source);
  source.en.greeting = "Changed outside";
  source.states.push("surprise");
  assert.equal(registered.en.greeting, "Hello");
  assert.deepEqual(registered.states, ["idle", "thinking"]);
  assert.ok(Object.isFrozen(registered));
  assert.ok(Object.isFrozen(registered.en));
  assert.ok(Object.isFrozen(registered.states));
  assert.throws(() => { registered.en.greeting = "Changed inside"; }, TypeError);
  assert.throws(() => { registered.states.push("surprise"); }, TypeError);
});

test("immutable snapshots preserve shared references without retaining caller objects", () => {
  const registry = registryCore.createRegistry([orbi, milo, tiko, nora]);
  const modules = moduleRegistryCore.createModuleRegistry(registry);
  const shared = { label: "same" };
  const source = { first: shared, second: shared };
  const snapshot = modules.register("tiko", "dialogue", source);
  assert.equal(snapshot.first, snapshot.second);
  assert.notEqual(snapshot.first, shared);
  assert.ok(Object.isFrozen(snapshot.first));
  assert.ok(Object.isFrozen(snapshot));
});

test("data modules reject circular, accessor, hidden, symbol-keyed, non-plain and function-valued data", () => {
  const registry = registryCore.createRegistry([orbi, milo, tiko, nora]);
  const modules = moduleRegistryCore.createModuleRegistry(registry);
  const circular = {};
  circular.self = circular;
  assert.throws(() => modules.register("orbi", "dialogue", circular), /circular references/);
  const accessor = Object.defineProperty({}, "secret", { enumerable: true, get() { return "value"; } });
  assert.throws(() => modules.register("milo", "dialogue", accessor), /accessor properties/);
  const hiddenAccessor = Object.defineProperty({}, "secret", { enumerable: false, get() { return "value"; } });
  assert.throws(() => modules.register("tiko", "dialogue", hiddenAccessor), /accessor properties/);
  const hiddenValue = Object.defineProperty({}, "secret", { enumerable: false, value: "hidden" });
  assert.throws(() => modules.register("nora", "dialogue", hiddenValue), /non-enumerable properties/);
  assert.throws(() => modules.register("orbi", "animationMap", { [Symbol("private")]: "value" }), /symbol keys/);
  assert.throws(() => modules.register("milo", "animationMap", { date: new Date() }), /plain objects and arrays/);
  assert.throws(() => modules.register("tiko", "dialogue", { en: { render() {} } }), /function values/);
  assert.throws(() => modules.register("nora", "animationMap", ["idle", () => "run"]), /function values/);
  const executableBehavior = function decide() { return "listening"; };
  assert.equal(modules.register("orbi", "behavior", executableBehavior), executableBehavior);
});
