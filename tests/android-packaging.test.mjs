import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const workflow=readFileSync(new URL("../.github/workflows/android-apk.yml",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("Android APK staging includes the shared stylesheet and app runtime files",()=>{
 assert.match(workflow,/cp index\\.html styles\\.css manifest\\.webmanifest sw\\.js www\\//);
 assert.match(workflow,/cp icons\\/icon\\.svg www\\/icons\\//);
 assert.match(workflow,/test -s www\\/styles\\.css/);
 assert.ok(workflow.includes("mkdir -p www/icons www/src"));
 assert.ok(workflow.includes("cp -R src/. www/src/"));
 assert.ok(workflow.includes("test -s www/src/onboarding.js"));
 assert.ok(workflow.includes("test -s www/src/app.js"));
 assert.ok(workflow.includes("test -s www/src/features/currency/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/weight/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/weight/ui.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/trade/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/trade/ui.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/age/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/age/ui.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/datetime/ui.mjs"));
 assert.ok(workflow.includes("test -s www/src/core/local-date.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/calendar/date-math.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/calendar/ui.mjs"));
 assert.ok(workflow.includes("test -s www/src/core/format.mjs"));
 assert.ok(workflow.includes("test -s www/src/core/storage.mjs"));
 assert.ok(workflow.includes("test -s www/src/i18n/catalog.mjs"));
 assert.doesNotMatch(html,/assets\\/characters\\//);
 assert.doesNotMatch(workflow,/assets\\/characters\\//);
});
test("Android APK staging keeps the Capacitor webDir populated before sync",()=>{
 assert.match(workflow,/web assets/);
 assert.match(workflow,/npx cap sync android/);
});
test("Android packaging is manual-only and does not run during ordinary CI",()=>{
 assert.match(workflow,/^on:\\n  workflow_dispatch:\\n/m);
 assert.doesNotMatch(workflow,/^  (?:push|pull_request):/m);
});
test("Android build actions and runner are pinned and bounded",()=>{
 assert.match(workflow,/runs-on: ubuntu-24\\.04/);
 assert.match(workflow,/timeout-minutes: 30/);
 assert.match(workflow,/cancel-in-progress: false/);
 assert.match(workflow,/actions\\/checkout@[0-9a-f]{40} # v7\\.0\\.1/);
 assert.match(workflow,/actions\\/setup-node@[0-9a-f]{40} # v7\\.2\\.0/);
 assert.match(workflow,/actions\\/setup-java@[0-9a-f]{40} # v6\\.3\\.0/);
 assert.match(workflow,/actions\\/upload-artifact@[0-9a-f]{40} # v7\\.0\\.2/);
});
test("Android APK artifact includes a SHA-256 checksum",()=>{
 assert.match(workflow,/sha256sum android\\/app\\/build\\/outputs\\/apk\\/debug\\/app-debug\\.apk/);
 assert.match(workflow,/app-debug\\.apk\\.sha256/);
 assert.match(workflow,/retention-days: 30/);
});
