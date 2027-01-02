import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html=await readFile(new URL("../design-preview-currency/index.html",import.meta.url),"utf8");
const css=await readFile(new URL("../design-preview-currency/currency.css",import.meta.url),"utf8");
const js=await readFile(new URL("../design-preview-currency/currency.js",import.meta.url),"utf8");
const readme=await readFile(new URL("../design-preview-currency/README.md",import.meta.url),"utf8");
test("converter preview keeps persistent labels and a single vertical task flow",()=>{
 for(const id of ["from","to","amount","rate"])assert.match(html,new RegExp(`<label for="${id}"`));
 assert.ok(html.indexOf('id="amount"')<html.indexOf('id="rate"'));
 assert.ok(html.indexOf('id="rate"')<html.indexOf('id="result"'));
 assert.match(html,/aria-live="polite"/);
});
test("converter preview provides arithmetic and optional plain-language explanation",()=>{
 assert.ok(html.includes('id="calculation"'));
 assert.ok(html.includes('<details class="explanation"'));
 assert.ok(js.includes('const result=amount*rate'));
 assert.ok(js.includes('words().explanation'));
});
test("converter preview has English, Myanmar and Hindi content",()=>{
 for(const language of ["en","my","hi"])assert.ok(js.includes(language+":{"),`missing ${language}`);
 assert.ok(css.includes('html[lang="my"]'));
 assert.ok(html.includes('<option value="my">မြန်မာ</option>'));
});
test("converter preview discloses manual-rate limitations and remains isolated",()=>{
 assert.match(html,/not a live market quote/i);
 assert.ok(readme.includes("does not import or modify production code"));
 assert.doesNotMatch(js,/fetch\(|localStorage|XMLHttpRequest/);
 assert.doesNotMatch(html,/src\/app\.js|\.\.\/src\//);
});
test("converter preview supports accessibility preferences and responsive touch controls",()=>{
 for(const feature of ["focus-visible","prefers-reduced-motion","prefers-reduced-transparency","forced-colors"])assert.ok(css.includes(feature));
 assert.ok(css.includes("min-height:44px"));
});
