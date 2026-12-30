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
