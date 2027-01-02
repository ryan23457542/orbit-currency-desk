import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const BASE_URL=process.env.ORBIT_PREVIEW_URL||"http://127.0.0.1:4174/design-preview/";
let browser;
before(async()=>{browser=await chromium.launch({headless:true});await mkdir("artifacts/design-preview",{recursive:true})});
after(async()=>{await browser?.close()});
async function open(width=390,height=844){const context=await browser.newContext({viewport:{width,height}});const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(BASE_URL+"features.html",{waitUntil:"networkidle"});return{context,page,errors}}
test("renders both feature screens with their essential controls",async()=>{const{context,page,errors}=await open();try{assert.equal(await page.locator("#converter").isVisible(),true);assert.equal(await page.locator("#weight").isVisible(),false);for(const id of ["#amount","#rate","#from","#to"])assert.equal(await page.locator(id).count(),1);await page.locator('[data-screen="weight"]').click();assert.equal(await page.locator("#weight").isVisible(),true);assert.equal(await page.locator("#tab-weight").getAttribute("aria-selected"),"true");assert.equal(await page.locator("#weight").getAttribute("role"),"tabpanel");for(const id of ["#unit","#quantity","#price","#weightRate"])assert.equal(await page.locator(id).count(),1);assert.deepEqual(errors,[])}finally{await context.close()}});
test("switches all feature copy and navigation labels across EN, MY and HI",async()=>{const expected={en:{heading:"Currency Converter",weight:"Weight Calculator",home:"Home",navWeight:"Weight"},my:{heading:"ငွေကြေးလဲလှယ်တွက်စက်",weight:"အလေးချိန်တွက်စက်",home:"ပင်မ",navWeight:"အလေးချိန်"},hi:{heading:"मुद्रा परिवर्तक",weight:"वज़न कैलकुलेटर",home:"होम",navWeight:"वज़न"}};for(const lang of Object.keys(expected)){const{context,page}=await open();try{await page.locator("#language").selectOption(lang);assert.equal(await page.locator("#converter-title").textContent(),expected[lang].heading);assert.equal(await page.locator(".bottom-nav a").textContent(),expected[lang].home);assert.equal(await page.locator(".bottom-nav [data-copy=navWeight]").textContent(),expected[lang].navWeight);assert.ok(await page.locator("#from").getAttribute("aria-label"));assert.ok(await page.locator(".price-input select").getAttribute("aria-label"));await page.locator('[data-screen="weight"]').click();assert.equal(await page.locator("#weight-title").textContent(),expected[lang].weight);assert.equal(await page.locator("#weight").isVisible(),true)}finally{await context.close()}}});
test("keeps feature screens inside small and large viewports",async()=>{for(const width of [320,360,390,430,600,768,1024]){const{context,page}=await open(width,width<500?844:900);try{const size=await page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,nav:document.querySelector(".bottom-nav").getBoundingClientRect().toJSON()}));assert.ok(size.doc<=size.viewport+1,JSON.stringify(size));assert.ok(size.body<=size.viewport+1,JSON.stringify(size));assert.ok(size.nav.left>=-1&&size.nav.right<=size.viewport+1,JSON.stringify(size));await page.locator('[data-screen="weight"]').click();assert.ok(await page.locator("#weight").isVisible())}finally{await context.close()}}});
test("provides keyboard focus, valid field naming and reduced-motion fallback",async()=>{const{context,page}=await open();try{await page.keyboard.press("Tab");assert.equal(await page.locator(".brand").evaluate(n=>n===document.activeElement),true);assert.equal(await page.locator("#from").getAttribute("aria-label"),"Select source currency");assert.equal(await page.locator("#to").getAttribute("aria-label"),"Select destination currency");assert.equal(await page.locator("#from").getAttribute("role"),"group");assert.equal(await page.locator(".price-input select").getAttribute("aria-label"),"Price currency");await page.locator("#tab-converter").focus();await page.keyboard.press("ArrowRight");assert.equal(await page.locator("#tab-weight").getAttribute("aria-selected"),"true");assert.equal(await page.locator("#tab-weight").evaluate(n=>n===document.activeElement),true);await page.keyboard.press("Home");assert.equal(await page.locator("#tab-converter").getAttribute("aria-selected"),"true");const css=await page.locator("body").evaluate(n=>getComputedStyle(n).fontFamily);assert.ok(css.includes("system-ui"));await page.emulateMedia({reducedMotion:"reduce"});const duration=await page.locator(".switch").first().evaluate(n=>getComputedStyle(n).transitionDuration);assert.equal(duration,"0s");}finally{await context.close()}});
test("captures converter and weight screen review screenshots",async()=>{const{context,page}=await open();try{await page.screenshot({path:"artifacts/design-preview/features-converter-en-390.png",fullPage:false});await page.locator('[data-screen="weight"]').click();await page.screenshot({path:"artifacts/design-preview/features-weight-en-390.png",fullPage:false})}finally{await context.close()}});

test("uses the shared ORBIT brand mark and reserves device safe-area space",async()=>{const{context,page}=await open();try{const brand=await page.locator(".brand-symbol svg").count();assert.equal(brand,1);const viewport=await page.locator('meta[name="viewport"]').getAttribute("content");assert.match(viewport,/viewport-fit=cover/);const padding=await page.locator(".shell").evaluate(n=>getComputedStyle(n).paddingBottom);assert.ok(Number.parseFloat(padding)>=112, padding);const safeAreaRule=await page.locator("body").evaluate(()=>[...document.styleSheets].flatMap(sheet=>{try{return[...sheet.cssRules].map(rule=>rule.cssText)}catch{return[]}}).join("\\n"));assert.match(safeAreaRule,/safe-area-inset-bottom/)}finally{await context.close()}});


test("uses shared typography tokens and language-appropriate line spacing",async()=>{
 const tokens=await (await import("node:fs/promises")).readFile(new URL("../design-preview/tokens.css",import.meta.url),"utf8");
 for(const token of ["--font-body:","--text-small:","--text-display:","--leading-tight:","--leading-normal:","--leading-myanmar:","--leading-myanmar-relaxed:"])assert.ok(tokens.includes(token),`missing ${token}`);
 for(const [lang,expected] of [["en",1.5],["my",1.75],["hi",1.6]]){
  const{context,page}=await open();try{
   await page.locator("#language").selectOption(lang);
   const ratio=await page.locator("body").evaluate(n=>Number.parseFloat(getComputedStyle(n).lineHeight)/Number.parseFloat(getComputedStyle(n).fontSize));
   assert.ok(Math.abs(ratio-expected)<.02,`${lang} line-height ${ratio}`);
  }finally{await context.close()}
 }
});

test("keeps the language label available to assistive technology without showing it visually",async()=>{const{context,page}=await open();try{const label=page.locator(".language .sr-only");assert.equal(await label.textContent(),"Language");const style=await label.evaluate(n=>{const s=getComputedStyle(n);return{position:s.position,width:s.width,height:s.height,overflow:s.overflow,clip:s.clip}});assert.equal(style.position,"absolute");assert.equal(style.width,"1px");assert.equal(style.height,"1px");assert.equal(style.overflow,"hidden");assert.match(style.clip,/rect\(0px, 0px, 0px, 0px\)/)}finally{await context.close()}});

test("associates every editable field with a programmatic accessible name",async()=>{
 const {context,page}=await open();
 try{
  const namedFields=[
   ["#amount","Amount"],
   ["#rate","Your exchange rate"],
   ["#unit","Weight unit"],
   ["#quantity","Measured quantity"],
   ["#price","Selling price per selected unit"],
   ["#weightRate","Your exchange rate · 1 INR = ? MMK"],
   [".price-input select","Price currency"],
   ["#language","Language"]
  ];
  for(const [selector,name] of namedFields){
   const field=page.locator(selector);
   assert.equal(await field.count(),1,selector);
   const accessibleName=await field.evaluate(node=>{
    const labelledBy=node.getAttribute("aria-labelledby");
    if(node.getAttribute("aria-label"))return node.getAttribute("aria-label");
    if(labelledBy)return labelledBy.split(/\\s+/).map(id=>document.getElementById(id)?.textContent||"").join(" ").trim();
    if(node.labels?.length)return [...node.labels].map(label=>label.textContent.trim()).join(" ").trim();
    return "";
   });
   assert.equal(accessibleName,name,selector);
  }
 }finally{await context.close()}
});

test("keeps tab and panel relationships synchronized for assistive technology",async()=>{
 const {context,page}=await open();
 try{
  for(const tabId of ["tab-converter","tab-weight"]){
   const tab=page.locator("#"+tabId);
   const panelId=await tab.getAttribute("aria-controls");
   assert.ok(panelId,tabId+" must identify its panel");
   const panel=page.locator("#"+panelId);
   assert.equal(await panel.getAttribute("role"),"tabpanel");
   assert.equal(await panel.getAttribute("aria-labelledby"),tabId);
  }
  assert.equal(await page.locator('[role="tab"][aria-selected="true"]').count(),1);
  assert.equal(await page.locator('[role="tabpanel"]:not([hidden])').count(),1);
  await page.locator("#tab-weight").click();
  assert.equal(await page.locator("#tab-weight").getAttribute("aria-selected"),"true");
  assert.equal(await page.locator("#weight").isVisible(),true);
  assert.equal(await page.locator("#converter").isVisible(),false);
  assert.equal(await page.locator('[role="tab"][aria-selected="true"]').count(),1);
  assert.equal(await page.locator('[role="tabpanel"]:not([hidden])').count(),1);
 }finally{await context.close()}
});

test("does not expose the illustrative currency displays or swap decoration as working controls",async()=>{
 const {context,page}=await open();
 try{
  for(const selector of ["#from","#to"]){
   assert.equal(await page.locator(selector).evaluate(node=>node.matches("button,input,select,a")),false,selector);
   assert.equal(await page.locator(selector).getAttribute("role"),"group");
  }
  assert.equal(await page.locator(".swap").getAttribute("aria-hidden"),"true");
  assert.equal(await page.locator("#converter .currency button").count(),0);
  assert.match(await page.locator(".preview-note").textContent(),/not live calculations/i);
 }finally{await context.close()}
});

test("keeps feature language and screen-switch controls at least 44px high",async()=>{
 for(const width of [320,360,390,430,600,768,1024]){
  const{context,page}=await open(width,width<500?844:900);
  try{
   const targets=await page.evaluate(()=>({
    language:document.querySelector("#language").getBoundingClientRect().height,
    tabs:[...document.querySelectorAll(".feature-switch .switch")].map(node=>node.getBoundingClientRect().height)
   }));
   assert.ok(targets.language>=44,`language selector at ${width}px: ${targets.language}px`);
   assert.ok(targets.tabs.every(height=>height>=44),`feature tabs at ${width}px: ${targets.tabs.join(", ")}`);
  }finally{await context.close()}
 }
});

test("keeps weight price labels and example formulas unit-neutral in all supported languages",async()=>{
 const expected={
  en:{price:"Selling price per selected unit",formula:"100 INR per unit × 2 units = 200 INR; × 75 = 15,000 MMK"},
  my:{price:"ရွေးထားသောယူနစ်အလိုက် ရောင်းဈေး",formula:"၁၀၀ INR/ယူနစ် × ၂ ယူနစ် = ၂၀၀ INR; × ၇၅ = ၁၅,၀၀၀ MMK"},
  hi:{price:"चुनी गई इकाई के अनुसार बिक्री मूल्य",formula:"100 INR प्रति इकाई × 2 इकाई = 200 INR; × 75 = 15,000 MMK"}
 };
 for(const [lang,copy] of Object.entries(expected)){
  const{context,page}=await open();
  try{
   await page.locator("#language").selectOption(lang);
   await page.locator("#tab-weight").click();
   assert.equal(await page.locator('label[for="price"]').textContent(),copy.price);
   assert.equal(await page.locator("#weight .result > p").textContent(),copy.formula);
  }finally{await context.close()}
 }
});


test("clearly identifies converter results as fixed illustrative preview values in all languages",async()=>{
 const expected={
  en:/illustrative and does not recalculate/i,
  my:/နမူနာသာဖြစ်ပြီး ပြန်လည်တွက်ချက်မည်မဟုတ်ပါ/,
  hi:/केवल उदाहरण है और दोबारा गणना नहीं करता/
 };
 for(const [lang,pattern] of Object.entries(expected)){
  const{context,page}=await open();
  try{
   await page.locator("#language").selectOption(lang);
   assert.match(await page.locator("#converter .intro").textContent(),pattern,lang);
  }finally{await context.close()}
 }
});


test("clearly identifies weight totals as fixed illustrative preview values in all languages",async()=>{
 const expected={
  en:/illustrative and do not recalculate/i,
  my:/နမူနာသာဖြစ်ပြီး ပြန်လည်တွက်ချက်မည်မဟုတ်ပါ/,
  hi:/केवल उदाहरण हैं और दोबारा गणना नहीं करते/
 };
 for(const [lang,pattern] of Object.entries(expected)){
  const{context,page}=await open();
  try{
   await page.locator("#language").selectOption(lang);
   await page.locator("#tab-weight").click();
   assert.match(await page.locator("#weight .intro").textContent(),pattern,lang);
  }finally{await context.close()}
 }
});


test("keeps bottom navigation selection synchronized with the active feature screen",async()=>{
 const{context,page}=await open();
 try{
  const convert=page.locator('.bottom-nav [data-copy="convert"]');
  const weight=page.locator('.bottom-nav [data-copy="navWeight"]');
  assert.equal(await convert.getAttribute("aria-current"),"page");
  assert.equal(await weight.getAttribute("aria-current"),null);
  await page.locator("#tab-weight").click();
  assert.equal(await weight.getAttribute("aria-current"),"page");
  assert.equal(await convert.getAttribute("aria-current"),null);
  assert.equal(await weight.getAttribute("class").then(value=>value.split(/\s+/).includes("selected")),true);
  await page.locator("#tab-converter").click();
  assert.equal(await convert.getAttribute("aria-current"),"page");
  assert.equal(await weight.getAttribute("aria-current"),null);
 }finally{await context.close()}
});


test("preserves visible keyboard focus and readable boundaries in forced-colors mode",async()=>{
 const{context,page}=await open();
 try{
  await page.emulateMedia({forcedColors:"active"});
  assert.equal(await page.evaluate(()=>matchMedia("(forced-colors: active)").matches),true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#tab-converter").evaluate(node=>node===document.activeElement),true);
  const focus=await page.locator("#tab-converter").evaluate(node=>({style:getComputedStyle(node).outlineStyle,width:getComputedStyle(node).outlineWidth}));
  assert.equal(focus.style,"solid");
  assert.equal(focus.width,"3px");
  const border=await page.locator(".panel").first().evaluate(node=>getComputedStyle(node).borderTopStyle);
  assert.equal(border,"solid");
 }finally{await context.close()}
});

test("defines an opaque bottom-navigation fallback for reduced transparency",async()=>{
 const{context,page}=await open();
 try{
  const rules=await page.locator("body").evaluate(()=>[...document.styleSheets].flatMap(sheet=>{
   try{return [...sheet.cssRules].map(rule=>rule.cssText)}catch{return []}
  }).join("\n"));
  const source=await page.locator('link[rel="stylesheet"]').evaluateAll(async links=>{
   const link=links.find(node=>node.href.includes("features.css"));
   return link ? await (await fetch(link.href)).text() : "";
  });
  assert.match(rules,/prefers-reduced-transparency:\s*reduce/);
  assert.match(rules,/background:\s*(?:#fff|rgb\(255,\s*255,\s*255\))/i);
  assert.match(rules,/backdrop-filter:\s*none/);
  assert.match(source,/-webkit-backdrop-filter:\s*none/);
 }finally{await context.close()}
});
