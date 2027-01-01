import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const workflow=readFileSync(new URL("../.github/workflows/android-apk.yml",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("Android APK staging includes the shared stylesheet and app runtime files",()=>{
 assert.match(workflow,/cp index\.html styles\.css manifest\.webmanifest sw\.js www\//);
 assert.match(workflow,/cp icons\/icon\.svg www\/icons\//);
 assert.match(workflow,/test -s www\/styles\.css/);
 assert.ok(workflow.includes("mkdir -p www/icons www/src"));
 assert.ok(workflow.includes("cp -R src/. www/src/"));
 assert.ok(workflow.includes("test -s www/src/onboarding.js"));
 assert.ok(workflow.includes("test -s www/src/app.js"));
 assert.ok(workflow.includes("test -s www/src/features/currency/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/weight/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/trade/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/age/calculation.mjs"));
 assert.ok(workflow.includes("test -s www/src/features/calendar/date-math.mjs"));
 assert.ok(workflow.includes("test -s www/src/core/format.mjs"));
 assert.ok(workflow.includes("test -s www/src/core/storage.mjs"));
 assert.ok(workflow.includes("test -s www/src/i18n/catalog.mjs"));
 assert.doesNotMatch(html,/assets\/characters\//);
 assert.doesNotMatch(workflow,/assets\/characters\//);
});
test("Android APK staging keeps the Capacitor webDir populated before sync",()=>{
 assert.match(workflow,/web assets/);
 assert.match(workflow,/npx cap sync android/);
});
