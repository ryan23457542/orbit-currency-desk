import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
const BASE_URL=process.env.ORBIT_PREVIEW_URL||"http://127.0.0.1:4174/design-preview/";
let browser;
before(async()=>{browser=await chromium.launch({headless:true});await mkdir("artifacts/design-preview",{recursive:true})});
after(async()=>{await browser?.close()});
async function open(width=390){const context=await browser.newContext({viewport:{width,height:844}});const page=await context.newPage();const errors=[];page.on("pageerror",error=>errors.push(error.message));await page.goto(BASE_URL+"trade.html",{waitUntil:"networkidle"});return{context,page,errors}}
test("opens Buy and Sell preview from the Home tool card",async()=>{const context=await browser.newContext({viewport:{width:390,height:844}});try{const page=await context.newPage();await page.goto(BASE_URL+"index.html",{waitUntil:"networkidle"});await page.locator('[data-tool="trade"]').click();await page.waitForURL("**/trade.html");assert.equal(await page.locator("h1").textContent(),"Buy & Sell")}finally{await context.close()}});
test("renders labelled rate and amount fields with fixed illustrative result",async()=>{const{context,page,errors}=await open();try{for(const [id,label] of [["buy","Buying rate (MMK per INR)"],["sell","Selling rate (MMK per INR)"],["quantity","Amount (INR)"]]){assert.equal(await page.locator("#"+id).count(),1);assert.equal(await page.locator('label[for="'+id+'"]').textContent(),label)}assert.equal(await page.locator("#profit").textContent()," +500 MMK".trim());await page.locator("#buy").fill("80");await page.locator("#sell").fill("60");await page.locator("#quantity").fill("200");assert.equal((await page.locator("#profit").textContent()).trim(),"+500 MMK");assert.deepEqual(errors,[])}finally{await context.close()}});
test("translates all primary Buy and Sell content into Myanmar and Hindi",async()=>{const expected={my:{title:"အဝယ် / အရောင်း",rates:"သင့်ဈေးနှုန်းများ",buy:"ဝယ်ဈေး (INR တစ်ခုလျှင် MMK)",note:"ဒီဇိုင်းနမူနာသာ ဖြစ်ပါတယ်။ တိုက်ရိုက်တွက်ချက်မှု၊ ဈေးနှုန်းရယူမှု သို့မဟုတ် ဒေတာသိမ်းဆည်းမှု မလုပ်ပါ။"},hi:{title:"खरीद और बिक्री",rates:"आपकी दरें",buy:"खरीद दर (प्रति INR MMK)",note:"केवल डिज़ाइन पूर्वावलोकन। कोई लाइव गणना, दर प्राप्ति या डेटा संग्रह सक्रिय नहीं है।"}};for(const[lang,copy]of Object.entries(expected)){const{context,page}=await open();try{await page.locator("#language").selectOption(lang);assert.equal(await page.locator("h1").textContent(),copy.title);assert.equal(await page.locator("#rates-title").textContent(),copy.rates);assert.equal(await page.locator('label[for="buy"]').textContent(),copy.buy);assert.equal(await page.locator(".preview-note").textContent(),copy.note);if(lang==="my")assert.equal(await page.locator(".bottom-nav .selected").textContent(),"ရောင်း၊ဝယ်");assert.equal((await page.locator("#profit").textContent()).trim(),"+500 MMK")}finally{await context.close()}}});
test("keeps the language selector readable at narrow widths",async()=>{for(const width of[320,360,390]){const{context,page}=await open(width);try{await page.locator("#language").selectOption("my");const style=await page.locator("#language").evaluate(node=>({selectWidth:node.getBoundingClientRect().width,wrapperWidth:node.parentElement.getBoundingClientRect().width,wrapperClientWidth:node.parentElement.clientWidth,whiteSpace:getComputedStyle(node.parentElement).whiteSpace}));assert.ok(style.wrapperWidth>=160,JSON.stringify(style));assert.ok(style.selectWidth>=style.wrapperClientWidth,JSON.stringify(style));assert.equal(style.whiteSpace,"nowrap");if(await page.locator("html").getAttribute("lang")==="my")assert.equal(await page.locator(".language").evaluate(node=>getComputedStyle(node).lineHeight),"24.5px")}finally{await context.close()}}});
test("fits narrow and wide viewports without horizontal overflow",async()=>{for(const width of[320,360,390,430,600,768,1024]){const{context,page}=await open(width);try{const dimensions=await page.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));assert.ok(dimensions.doc<=width+1,JSON.stringify(dimensions));assert.ok(dimensions.body<=width+1,JSON.stringify(dimensions))}finally{await context.close()}}});
test("provides keyboard focus, reduced-motion and forced-colors fallbacks",async()=>{const{context,page}=await open();try{await page.keyboard.press("Tab");assert.equal(await page.locator(".brand").evaluate(node=>node===document.activeElement),true);await page.emulateMedia({reducedMotion:"reduce"});const rules=await page.locator("body").evaluate(()=>[...document.styleSheets].flatMap(sheet=>{try{return[...sheet.cssRules].map(rule=>rule.cssText)}catch{return[]}}).join("\n"));assert.match(rules,/prefers-reduced-motion:\s*reduce/);await page.emulateMedia({forcedColors:"active"});assert.equal(await page.evaluate(()=>matchMedia("(forced-colors: active)").matches),true);assert.equal(await page.locator(".trade-panel").evaluate(node=>getComputedStyle(node).borderTopStyle),"solid")}finally{await context.close()}});
test("captures English, Myanmar and Hindi Buy and Sell review screenshots",async()=>{for(const lang of ["en","my","hi"]){const{context,page}=await open();try{if(lang!=="en")await page.locator("#language").selectOption(lang);await page.locator("#language").evaluate(node=>node.blur());await page.screenshot({path:`artifacts/design-preview/trade-${lang}-390.png`,fullPage:true})}finally{await context.close()}}});

test("renders the selected language through a stable visible label while retaining a native accessible select",async()=>{
 for(const [lang,expected] of [["en","English"],["my","မြန်မာ"],["hi","हिन्दी"]]){
  const{context,page}=await open();
  try{
   await page.locator("#language").selectOption(lang);
   const state=await page.locator(".language").evaluate(wrapper=>{
    const select=wrapper.querySelector("select"),s=getComputedStyle(select),w=getComputedStyle(wrapper);
    return{visibleLabel:wrapper.querySelector(".language-value")?.textContent,selectedLabel:select.selectedOptions[0]?.textContent,opacity:s.opacity,position:s.position,width:w.width,minHeight:w.minHeight,focusable:select.tabIndex,ariaLabelledBy:select.getAttribute("aria-labelledby"),accessibleName:document.getElementById(select.getAttribute("aria-labelledby"))?.textContent,focusOutline:getComputedStyle(wrapper).outlineStyle};
   });
   assert.equal(state.visibleLabel,expected,JSON.stringify(state));
   assert.equal(state.selectedLabel,expected);
   assert.equal(state.opacity,"0");
   assert.equal(state.position,"absolute");
   assert.ok(Number.parseFloat(state.width)>=160,JSON.stringify(state));
   assert.equal(state.minHeight,"44px");
   assert.ok(state.focusable>=0);
   assert.equal(state.ariaLabelledBy,"language-label");
   assert.equal(state.accessibleName,"Language");
   await page.locator("#language").focus();
   assert.equal(await page.locator(".language").evaluate(node=>getComputedStyle(node).outlineStyle),"solid");
  }finally{await context.close()}
 }
});


test("records Myanmar glyph-font and layout diagnostics for the selector",async()=>{
 const {context,page}=await open(390);
 try{
  await page.locator("#language").selectOption("my");
  await page.evaluate(()=>document.fonts.ready);
  const diagnostics=await page.evaluate(()=>{
   const wrapper=document.querySelector(".language");
   const label=wrapper.dataset.value;
   const style=getComputedStyle(wrapper);
   const probe=document.createElement("span");
   probe.id="orbit-myanmar-body-font-probe";
   probe.textContent=label;
   Object.assign(probe.style,{
    position:"fixed",left:"-10000px",top:"0",display:"inline-block",
    visibility:"hidden",fontFamily:style.fontFamily,fontSize:style.fontSize,
    fontWeight:style.fontWeight,fontStyle:style.fontStyle,lineHeight:style.lineHeight,
    letterSpacing:style.letterSpacing,whiteSpace:"nowrap"
   });
   document.body.append(probe);
   const rect=wrapper.getBoundingClientRect(),parent=wrapper.parentElement,parentStyle=getComputedStyle(parent);
   return {
    text:label,
    codePoints:[...label].map(char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0")),
    wrapper:{x:rect.x,y:rect.y,width:rect.width,height:rect.height,scrollWidth:wrapper.scrollWidth,clientWidth:wrapper.clientWidth},
    wrapperStyle:{fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,lineHeight:style.lineHeight,whiteSpace:style.whiteSpace},
    parent:{display:parentStyle.display,width:parent.getBoundingClientRect().width,flexShrink:style.flexShrink,justifyContent:parentStyle.justifyContent},
    bodyProbeId:probe.id
   };
  });
  const session=await context.newCDPSession(page);
  await session.send("DOM.enable");await session.send("CSS.enable");
  const {root}=await session.send("DOM.getDocument");
  const selectorNode=await session.send("DOM.querySelector",{nodeId:root.nodeId,selector:".language-value"});
  const bodyNode=await session.send("DOM.querySelector",{nodeId:root.nodeId,selector:"#orbit-myanmar-body-font-probe"});
  const selectorUsage=await session.send("CSS.getPlatformFontsForNode",{nodeId:selectorNode.nodeId});
  const bodyUsage=await session.send("CSS.getPlatformFontsForNode",{nodeId:bodyNode.nodeId});
  diagnostics.selectorPlatformFonts=selectorUsage.fonts;
  diagnostics.bodyProbePlatformFonts=bodyUsage.fonts;
  await writeFile("artifacts/design-preview/myanmar-selector-font-diagnostics.json",JSON.stringify(diagnostics,null,2));
  assert.ok(diagnostics.codePoints.length>0);
  assert.ok(Array.isArray(diagnostics.selectorPlatformFonts));
  assert.ok(Array.isArray(diagnostics.bodyProbePlatformFonts));
  await session.detach();
 }finally{await context.close()}
});


test("captures a controlled visible Myanmar text-style comparison",async()=>{
 const {context,page}=await open(390);
 try{
  await page.locator("#language").selectOption("my");
  await page.evaluate(()=>{
   const source=document.querySelector(".language-value");
   const sourceStyle=getComputedStyle(source);
   const bodyStyle=getComputedStyle(document.querySelector(".intro"));
   const panel=document.createElement("section");
   panel.id="myanmar-visible-style-comparison";
   Object.assign(panel.style,{position:"fixed",zIndex:"9999",left:"8px",right:"8px",bottom:"82px",padding:"12px",background:"#fff",border:"2px solid #087f70",borderRadius:"12px",boxShadow:"0 4px 20px #0003",display:"grid",gap:"8px"});
   const add=(name,style)=>{
    const row=document.createElement("div");
    Object.assign(row.style,{display:"grid",gridTemplateColumns:"118px 1fr",alignItems:"center",gap:"8px",minHeight:"36px",borderBottom:"1px solid #ddd"});
    const caption=document.createElement("small");caption.textContent=name;
    const sample=document.createElement("span");sample.textContent="မြန်မာ";
    for(const key of ["fontFamily","fontSize","fontWeight","fontStyle","lineHeight","letterSpacing","textRendering"])sample.style[key]=style[key];
    row.append(caption,sample);panel.append(row);
   };
   add("Selector exact",{fontFamily:sourceStyle.fontFamily,fontSize:sourceStyle.fontSize,fontWeight:sourceStyle.fontWeight,fontStyle:sourceStyle.fontStyle,lineHeight:sourceStyle.lineHeight,letterSpacing:sourceStyle.letterSpacing,textRendering:sourceStyle.textRendering});
   add("Selector 400",{fontFamily:sourceStyle.fontFamily,fontSize:sourceStyle.fontSize,fontWeight:"400",fontStyle:sourceStyle.fontStyle,lineHeight:sourceStyle.lineHeight,letterSpacing:sourceStyle.letterSpacing,textRendering:sourceStyle.textRendering});
   add("Body intro",{fontFamily:bodyStyle.fontFamily,fontSize:bodyStyle.fontSize,fontWeight:bodyStyle.fontWeight,fontStyle:bodyStyle.fontStyle,lineHeight:bodyStyle.lineHeight,letterSpacing:bodyStyle.letterSpacing,textRendering:bodyStyle.textRendering});
   add("Noto Myanmar UI",{fontFamily:'"Noto Sans Myanmar UI", sans-serif',fontSize:sourceStyle.fontSize,fontWeight:"600",fontStyle:"normal",lineHeight:sourceStyle.lineHeight,letterSpacing:"normal",textRendering:sourceStyle.textRendering});
   document.body.append(panel);
  });
  await page.screenshot({path:"artifacts/design-preview/myanmar-visible-style-comparison-390.png",fullPage:false});
  const metrics=await page.locator("#myanmar-visible-style-comparison").locator("span").evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect(),s=getComputedStyle(node);return{text:node.textContent,x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing}}));
  assert.equal(metrics.length,4);
  assert.ok(metrics.every(item=>item.width>0&&item.height>0));
  const session=await context.newCDPSession(page);
  await session.send("DOM.enable");await session.send("CSS.enable");
  const {root}=await session.send("DOM.getDocument");
  const uiNode=await session.send("DOM.querySelector",{nodeId:root.nodeId,selector:"#myanmar-visible-style-comparison > div:nth-child(4) span"});
  const uiUsage=await session.send("CSS.getPlatformFontsForNode",{nodeId:uiNode.nodeId});
  metrics[3].platformFonts=uiUsage.fonts;
  assert.ok(uiUsage.fonts.some(font=>font.familyName==="Noto Sans Myanmar UI"),JSON.stringify(uiUsage.fonts));
  await session.detach();
  await writeFile("artifacts/design-preview/myanmar-visible-style-comparison.json",JSON.stringify(metrics,null,2));
 }finally{await context.close()}
});


test("isolates native select overlay pixels from the visible Myanmar selector label",async()=>{
 const {context,page}=await open(390);
 try{
  await page.locator("#language").selectOption("my");
  await page.evaluate(()=>document.fonts.ready);
  const selector=page.locator(".language");
  const geometry=await selector.evaluate(wrapper=>{
   const label=wrapper.querySelector(".language-value");
   const select=wrapper.querySelector("select");
   const lr=label.getBoundingClientRect(),sr=select.getBoundingClientRect(),wr=wrapper.getBoundingClientRect();
   const ls=getComputedStyle(label),ss=getComputedStyle(select);
   const range=document.createRange();range.selectNodeContents(label);
   const textRect=range.getBoundingClientRect();
   const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   ctx.font=ls.font;
   const measured=ctx.measureText(label.textContent);
   return{
    wrapper:{x:wr.x,y:wr.y,width:wr.width,height:wr.height},
    label:{text:label.textContent,x:lr.x,y:lr.y,width:lr.width,height:lr.height,clientWidth:label.clientWidth,scrollWidth:label.scrollWidth,rangeTextWidth:textRect.width,canvasAdvanceWidth:measured.width,actualBoundingBoxLeft:measured.actualBoundingBoxLeft,actualBoundingBoxRight:measured.actualBoundingBoxRight,font:ls.font,fontFamily:ls.fontFamily,fontSize:ls.fontSize,fontWeight:ls.fontWeight,lineHeight:ls.lineHeight,color:ls.color,opacity:ls.opacity,overflow:ls.overflow,textOverflow:ls.textOverflow,whiteSpace:ls.whiteSpace},
    select:{x:sr.x,y:sr.y,width:sr.width,height:sr.height,opacity:ss.opacity,color:ss.color,visibility:ss.visibility,backgroundColor:ss.backgroundColor,zIndex:ss.zIndex,pointerEvents:ss.pointerEvents}
   };
  });
  const clip=await selector.evaluate(node=>{const r=node.getBoundingClientRect();return{x:Math.max(0,Math.floor(r.x)),y:Math.max(0,Math.floor(r.y)),width:Math.ceil(r.width),height:Math.ceil(r.height)}});
  const withSelect=await page.screenshot({clip});
  await page.locator("#language").evaluate(node=>{node.dataset.testVisibility=node.style.visibility;node.style.visibility="hidden"});
  const withoutSelect=await page.screenshot({clip});
  const pixelIdentical=withSelect.equals(withoutSelect);
  await writeFile("artifacts/design-preview/myanmar-selector-overlay-diagnostics.json",JSON.stringify({geometry,pixelIdentical,comparison:"PNG screenshot bytes for the selector region before and after hiding the native select in test instrumentation only."},null,2));
  await writeFile("artifacts/design-preview/myanmar-selector-overlay-with-select.png",withSelect);
  await writeFile("artifacts/design-preview/myanmar-selector-overlay-without-select.png",withoutSelect);
  assert.equal(geometry.label.opacity,"1");
  assert.equal(geometry.select.opacity,"0");
  assert.ok(geometry.label.width>0&&geometry.label.height>0,JSON.stringify(geometry));
  assert.ok(geometry.select.width>=geometry.label.width,JSON.stringify(geometry));
  assert.equal(pixelIdentical,true,"Hiding the transparent native select changed selector-region screenshot pixels.");
 }finally{await context.close()}
});
