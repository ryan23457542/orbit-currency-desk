import test,{after,before} from "node:test";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const URL="http://127.0.0.1:4174/design-preview-currency/";
let browser;
before(async()=>{browser=await chromium.launch({headless:true})});
after(async()=>{await browser?.close()});
async function open(width=390,language="en",preferences={}){const context=await browser.newContext({viewport:{width,height:844},...preferences});const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(URL,{waitUntil:"domcontentloaded"});await page.locator("#language").selectOption(language);return{context,page,errors}}
test("converter remains readable without horizontal overflow in three languages",async t=>{
 for(const width of [320,360,390,430])for(const language of ["en","my","hi"])await t.test(width+"px · "+language,async()=>{
 const{context,page,errors}=await open(width,language);try{const m=await page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,nav:document.querySelector(".bottom-nav").getBoundingClientRect().toJSON(),disclaimer:document.querySelector(".preview-disclaimer").getBoundingClientRect().toJSON(),labels:[...document.querySelectorAll(".field-group>label")].map(x=>x.textContent)}));assert.ok(m.doc<=m.viewport+1,JSON.stringify(m));assert.ok(m.body<=m.viewport+1,JSON.stringify(m));assert.ok(m.nav.left>=-1&&m.nav.right<=m.viewport+1,JSON.stringify(m));assert.ok(m.nav.top>=m.disclaimer.bottom,JSON.stringify(m));assert.equal(m.labels.length,2);assert.deepEqual(errors,[])}finally{await context.close()}
 });
});
test("amount and rate edits update result and arithmetic transparently",async()=>{
 const{context,page}=await open();try{await page.locator("#amount").fill("200");await page.locator("#rate").fill("60");await assert.equal(await page.locator("#result").textContent(),"12,000 MMK");assert.match(await page.locator("#calculation").textContent(),/200 INR × 60 MMK = 12,000 MMK/);assert.equal(await page.locator("#rate-prefix").textContent(),"1 INR")}finally{await context.close()}
});
test("swap reverses currency direction and reciprocal rate",async()=>{
 const{context,page}=await open();try{await page.locator("#swap").click();assert.equal(await page.locator("#from").inputValue(),"MMK");assert.equal(await page.locator("#to").inputValue(),"INR");assert.equal(await page.locator("#rate-prefix").textContent(),"1 MMK");assert.match(await page.locator("#rate").inputValue(),/^0\.01818/);assert.match(await page.locator("#result").textContent(),/INR$/)}finally{await context.close()}
});
test("invalid inputs show text feedback and preserve correction path",async()=>{
 const{context,page}=await open();try{await page.locator("#rate").fill("0");assert.match(await page.locator("#status").textContent(),/greater than zero/);assert.equal(await page.locator("#rate").inputValue(),"0");await page.locator("#rate").fill("55");assert.equal(await page.locator("#status").getAttribute("class"),"status")}finally{await context.close()}
});
test("explanation remains optional and preview discloses its limits",async()=>{
 const{context,page}=await open();try{assert.equal(await page.locator("#explanation").evaluate(x=>x.open),false);await page.locator("#explanation summary").click();assert.equal(await page.locator("#explanation").evaluate(x=>x.open),true);assert.match(await page.locator(".preview-disclaimer").textContent(),/isolated from the live app/i)}finally{await context.close()}
});
test("captures multilingual converter screens",async()=>{
 await mkdir("artifacts/currency-preview",{recursive:true});for(const language of ["en","my","hi"]){const{context,page}=await open(390,language);try{await page.screenshot({path:`artifacts/currency-preview/converter-${language}-390.png`,fullPage:true})}finally{await context.close()}}
});
test("respects reduced motion and forced-colors preferences",async()=>{
 for(const pref of [{reducedMotion:"reduce"},{forcedColors:"active"}]){const{context,page}=await open(390,"en",pref);try{const v=await page.evaluate(()=>({transition:getComputedStyle(document.querySelector(".swap-button")).transitionDuration,forced:matchMedia("(forced-colors: active)").matches}));if(pref.reducedMotion)assert.ok(v.transition.split(",").every(x=>parseFloat(x)<=.01));if(pref.forcedColors)assert.equal(v.forced,true)}finally{await context.close()}}
});

test("localizes currency names in both selectors",async()=>{
 const{context,page}=await open();try{
 const expected={
  en:{INR:"INR · Indian Rupee",MMK:"MMK · Myanmar Kyat",USD:"USD · US Dollar",THB:"THB · Thai Baht"},
  my:{INR:"INR · အိန္ဒိယ ရူပီး",MMK:"MMK · မြန်မာကျပ်",USD:"USD · အမေရိကန် ဒေါ်လာ",THB:"THB · ထိုင်းဘတ်"},
  hi:{INR:"INR · भारतीय रुपया",MMK:"MMK · म्यांमार क्यात",USD:"USD · अमेरिकी डॉलर",THB:"THB · थाई बाट"}
 };
 for(const language of ["en","my","hi"]){
  await page.locator("#language").selectOption(language);
  for(const [code,label] of Object.entries(expected[language])){
   assert.equal((await page.locator(`#from option[value="${code}"]`).textContent()).trim(),label);
   assert.equal((await page.locator(`#to option[value="${code}"]`).textContent()).trim(),label);
  }
 }
 }finally{await context.close()}
});
 
test("localizes accessible names for navigation and currency swap controls",async()=>{
 const{context,page}=await open();try{
 const expected={en:{back:"Back to Home",swap:"Swap currencies"},my:{back:"ပင်မစာမျက်နှာသို့ ပြန်သွားရန်",swap:"ငွေကြေးအတွဲကို ပြောင်းရန်"},hi:{back:"होम पर वापस जाएँ",swap:"मुद्राएँ बदलें"}};
 for(const language of ["en","my","hi"]){await page.locator("#language").selectOption(language);assert.equal(await page.locator(".back-link").getAttribute("aria-label"),expected[language].back);assert.equal(await page.locator("#swap").getAttribute("aria-label"),expected[language].swap);assert.equal(await page.locator("#swap").getAttribute("title"),expected[language].swap)}
 }finally{await context.close()}
});
