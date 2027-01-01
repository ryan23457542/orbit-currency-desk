import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/android-apk.yml", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("Android APK staging includes the shared stylesheet and separated app runtime", () => {
  assert.ok(workflow.includes("cp index.html styles.css manifest.webmanifest sw.js www/"));
  assert.ok(workflow.includes("cp icons/icon.svg www/icons/"));
  assert.ok(workflow.includes("mkdir -p www/icons www/src"));
  assert.ok(workflow.includes("cp -R src/. www/src/"));
  assert.ok(workflow.includes("test -s www/styles.css"));
  assert.ok(html.includes('<script src="./src/onboarding.js"></script>'));
  assert.ok(html.includes('<script src="./src/app.js"></script>'));
  assert.doesNotMatch(html, /assets\/characters\//);
  assert.doesNotMatch(workflow, /assets\/characters\//);
});

test("Android APK staging populates the Capacitor webDir before sync", () => {
  assert.match(workflow, /web assets/);
  assert.match(workflow, /npx cap sync android/);
});
