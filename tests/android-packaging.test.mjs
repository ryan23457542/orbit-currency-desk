import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const workflow=readFileSync(new URL("../.github/workflows/android-apk.yml",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("Android APK staging includes the shared stylesheet and app runtime files",()=>{
 assert.match(workflow,/cp index\.html styles\.css manifest\.webmanifest sw\.js www\//);
 assert.match(workflow,/cp icons\/icon\.svg www\/icons\//);
 assert.match(workflow,/cp -R src\\/. www\\/src\\//);
 assert.match(html,/script src="\\.\\/src\\/onboarding\\.js"/);
 assert.match(html,/script src="\\.\\/src\\/app\\.js"/);
 assert.match(workflow,/test -s www\/styles\.css/);
 assert.doesNotMatch(html,/assets\/characters\//);
 assert.doesNotMatch(workflow,/assets\/characters\//);
});
test("Android APK staging keeps the Capacitor webDir populated before sync",()=>{
 assert.match(workflow,/web assets/);
 assert.match(workflow,/mkdir -p www\/icons/);
 assert.match(workflow,/npx cap sync android/);
});
