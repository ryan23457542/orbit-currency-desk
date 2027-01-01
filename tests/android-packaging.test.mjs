import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/android-apk.yml", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("Android APK staging includes the shared stylesheet and app runtime files", () => {
  assert.ok(workflow.includes("cp index.html styles.css manifest.webmanifest sw.js www/"));
  assert.ok(workflow.includes("cp icons/icon.svg www/icons/"));
  assert.ok(workflow.includes("mkdir -p www/icons www/src"));
  assert.ok(workflow.includes("cp -R src/. www/src/"));
  for (const path of [
    "www/index.html",
    "www/styles.css",
    "www/src/onboarding.js",
    "www/src/app.js",
    "www/src/platform/browser/service-worker.mjs",
    "www/src/features/currency/calculation.mjs",
    "www/src/features/currency/ui.mjs",
    "www/src/features/weight/calculation.mjs",
    "www/src/features/weight/ui.mjs",
    "www/src/features/history/ui.mjs",
    "www/src/features/trade/calculation.mjs",
    "www/src/features/trade/ui.mjs",
    "www/src/features/age/calculation.mjs",
    "www/src/features/age/ui.mjs",
    "www/src/features/datetime/ui.mjs",
    "www/src/core/local-date.mjs",
    "www/src/features/calendar/date-math.mjs",
    "www/src/features/calendar/ui.mjs",
    "www/src/core/format.mjs",
    "www/src/core/storage.mjs",
    "www/src/i18n/catalog.mjs",
  ]) {
    assert.ok(workflow.includes(`test -s ${path}`), `Missing staged runtime check: ${path}`);
  }
  assert.doesNotMatch(html, /assets\\/characters\\//);
  assert.doesNotMatch(workflow, /assets\\/characters\\//);
});

test("Android APK staging keeps the Capacitor webDir populated before sync", () => {
  assert.ok(workflow.includes("Generate Android project"));
  assert.ok(workflow.includes("npx cap sync android"));
});

test("Android packaging is manual-only and does not run during ordinary CI", () => {
  assert.ok(workflow.includes("on:\n  workflow_dispatch:\n"));
  assert.ok(!workflow.includes("\n  push:"));
  assert.ok(!workflow.includes("\n  pull_request:"));
});

test("Android build actions and runner are pinned and bounded", () => {
  assert.ok(workflow.includes("runs-on: ubuntu-24.04"));
  assert.ok(workflow.includes("timeout-minutes: 30"));
  assert.ok(workflow.includes("cancel-in-progress: false"));
  assert.ok(workflow.includes("actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1"));
  assert.ok(workflow.includes("actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0"));
  assert.ok(workflow.includes("actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880 # v6.3.0"));
  assert.ok(workflow.includes("actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2"));
});

test("Android APK artifact includes a SHA-256 checksum", () => {
  assert.ok(workflow.includes("sha256sum android/app/build/outputs/apk/debug/app-debug.apk"));
  assert.ok(workflow.includes("app-debug.apk.sha256"));
  assert.ok(workflow.includes("retention-days: 30"));
});
