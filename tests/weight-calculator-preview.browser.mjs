import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const URL="http://127.0.0.1:4174/design-preview-weight/";
let browser;
before(async()=>{browser=await chromium.launch({headless:true})});
after(async()=>{await browser?.close()});
async function open(width=390,language="en",preferences={}){const context=await browser.newContext({viewport:{width,height:844},...preferences});const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(URL,{waitUntil:"domcontentloaded"});await page.locator("#language").selectOption(language);return{context,page,errors}}
test("weight preview stays within narrow screens in English, Myanmar and Hindi",async t=>{
 for(const width of [320,360,390,430])for(const language of ["en","my","hi"])await t.test(width+"px · "+language,async()=>{
 const{context,page,errors}=await open(width,language);try{const m=await page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,nav:document.querySelector(".bottom-nav").getBoundingClientRect().toJSON(),disclaimer:document.querySelector(".preview-disclaimer").getBoundingClientRect().toJSON(),result:document.querySelector(".result-panel").getBoundingClientRect().toJSON()}));assert.ok(m.doc<=m.viewport+1,JSON.stringify(m));assert.ok(m.body<=m.viewport+1,JSON.stringify(m));assert.ok(m.nav.left>=-1&&m.nav.right<=m.viewport+1,JSON.stringify(m));assert.ok(m.nav.top>=m.disclaimer.bottom,JSON.stringify(m));assert.ok(m.result.left>=0&&m.result.right<=m.viewport+1,JSON.stringify(m));assert.deepEqual(errors,[])}finally{await context.close()}
 });
});
test("primary total uses selected unit and entered price currency without requiring FX",async()=>{
 const{context,page}=await open();try{assert.equal(await page.locator("#primary-result").textContent(),"200 INR");assert.equal(await page.locator("#secondary-value").textContent(),"—");assert.match(await page.locator("#secondary-hint").textContent(),/Add an INR \/ MMK rate/);assert.match(await page.locator("#formula").textContent(),/100 INR per kg × 2 kg = 200 INR/)}finally{await context.close()}
});
test("optional INR to MMK rate displays the equivalent total",async()=>{
 const{context,page}=await open();try{await page.locator("#rate-details summary").click();await page.locator("#fx-rate").fill("55");assert.equal(await page.locator("#secondary-value").textContent(),"11,000 MMK");assert.match(await page.locator("#secondary-hint").textContent(),/equivalent total/i)}finally{await context.close()}
});
test("MMK base price converts back to INR using the same manual rate",async()=>{
 const{context,page}=await open();try{await page.locator("#currency").selectOption("MMK");await page.locator("#unit-price").fill("1000");await page.locator("#quantity").fill("2");await page.locator("#rate-details summary").click();await page.locator("#fx-rate").fill("50");assert.equal(await page.locator("#primary-result").textContent(),"2,000 MMK");assert.equal(await page.locator("#secondary-value").textContent(),"40 INR")}finally{await context.close()}
});
test("unit selection updates both price and quantity labels without converting values",async()=>{
 const{context,page}=await open();try{await page.locator('[data-unit="viss"]').click();assert.equal(await page.locator("#quantity-unit").textContent(),"viss");assert.match(await page.locator('label[for="unit-price"]').textContent(),/viss/);assert.match(await page.locator('label[for="quantity"]').textContent(),/viss/);assert.equal(await page.locator("#primary-result").textContent(),"200 INR");assert.equal(await page.locator('[data-unit="viss"]').getAttribute("aria-pressed"),"true")}finally{await context.close()}
});
test("invalid values are identified and remain editable for correction",async()=>{
 const{context,page}=await open();try{await page.locator("#unit-price").fill("-1");assert.match(await page.locator("#status").textContent(),/price of zero or more/);assert.equal(await page.locator("#unit-price").inputValue(),"-1");await page.locator("#unit-price").fill("100");assert.equal(await page.locator("#primary-result").textContent(),"200 INR");await page.locator("#rate-details summary").click();await page.locator("#fx-rate").fill("0");assert.match(await page.locator("#status").textContent(),/exchange rate greater than zero/);assert.equal(await page.locator("#primary-result").textContent(),"200 INR")}finally{await context.close()}
});
test("reset clears values and restores the default unit and currency",async()=>{
 const{context,page}=await open();try{await page.locator("#rate-details summary").click();await page.locator("#fx-rate").fill("55");await page.locator('[data-unit="g"]').click();await page.locator("#reset").click();assert.equal(await page.locator("#unit-price").inputValue(),"");assert.equal(await page.locator("#quantity").inputValue(),"");assert.equal(await page.locator("#fx-rate").inputValue(),"");assert.equal(await page.locator("#quantity-unit").textContent(),"kg");assert.equal(await page.locator("#currency").inputValue(),"INR");assert.match(await page.locator("#status").textContent(),/reset/)}finally{await context.close()}
});
test("explanation is optional and preview boundary is explicit",async()=>{
 const{context,page}=await open();try{assert.equal(await page.locator("#explanation").evaluate(x=>x.open),false);await page.locator("#explanation summary").click();assert.equal(await page.locator("#explanation").evaluate(x=>x.open),true);assert.match(await page.locator(".preview-disclaimer").textContent(),/isolated from the live app/i)}finally{await context.close()}
});
test("captures localized weight calculator screenshots",async()=>{
 await mkdir("artifacts/weight-preview",{recursive:true});for(const language of ["en","my","hi"]){const{context,page}=await open(390,language);try{await page.screenshot({path:`artifacts/weight-preview/weight-${language}-390.png`,fullPage:true})}finally{await context.close()}}
});
test("localizes accessible names for weight unit and price currency controls",async()=>{
 const{context,page}=await open();try{
 const expected={
  en:{unit:"Weight unit",currency:"Price currency"},
  my:{unit:"အလေးချိန်ယူနစ်",currency:"ဈေးနှုန်းငွေကြေး"},
  hi:{unit:"वज़न की इकाई",currency:"मूल्य की मुद्रा"}
 };
 for(const language of ["en","my","hi"]){
  await page.locator("#language").selectOption(language);
  assert.equal(await page.locator("#unit-options").getAttribute("aria-label"),expected[language].unit);
  assert.equal(await page.locator("#currency").getAttribute("aria-label"),expected[language].currency);
 }
 }finally{await context.close()}
});
test("supports reduced motion and forced-colors presentation",async()=>{
 for(const pref of [{reducedMotion:"reduce"},{forcedColors:"active"}]){const{context,page}=await open(390,"en",pref);try{const v=await page.evaluate(()=>({transition:getComputedStyle(document.querySelector(".unit-choice")).transitionDuration,forced:matchMedia("(forced-colors: active)").matches}));if(pref.reducedMotion)assert.ok(v.transition.split(",").every(x=>parseFloat(x)<=.01));if(pref.forcedColors)assert.equal(v.forced,true)}finally{await context.close()}}
});
