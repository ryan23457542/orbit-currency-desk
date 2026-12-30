import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/android-apk.yml", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("Android APK staging includes the shared stylesheet and complete runtime asset tree", () => {
  assert.match(workflow, /cp index\.html styles\.css manifest\.webmanifest sw\.js www\//);
  assert.match(workflow, /cp -R assets\/\. www\/assets\//);
  assert.match(workflow, /test -s www\/styles\.css/);
  for (const character of ["Orbi", "Milo", "Nora", "Tiko"]) {
    const asset = "assets/characters/" + character + "/" + character + ".webp";
    assert.ok(html.includes(asset), "Expected app image reference missing: " + asset);
    assert.match(workflow, new RegExp("test -s www/" + asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("Android APK staging keeps the Capacitor webDir populated before sync", () => {
  assert.match(workflow, /web assets/);
  assert.match(workflow, /mkdir -p www\/icons www\/assets/);
  assert.match(workflow, /cp icons\/icon\.svg www\/icons\//);
  assert.match(workflow, /npx cap sync android/);
});

test("Android APK workflow stays manual and uses pinned supported toolchains", () => {
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /(^|\\n)\\s*(push|pull_request):/);
  assert.match(workflow, /node-version: 24/);
  assert.match(workflow, /actions\\/checkout@[0-9a-f]{40}/);
  assert.match(workflow, /actions\\/setup-node@[0-9a-f]{40}/);
  assert.match(workflow, /actions\\/setup-java@[0-9a-f]{40}/);
  assert.match(workflow, /java-version: '17'/);
  assert.match(workflow, /actions\\/upload-artifact@[0-9a-f]{40}/);
  assert.match(workflow, /sha256sum android\\/app\\/build\\/outputs\\/apk\\/debug\\/app-debug\\.apk/);
  assert.match(workflow, /cancel-in-progress: false/);
});
