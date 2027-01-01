import { initializeCurrencyFeature } from "./features/currency/ui.mjs";
import { initializeWeightFeature } from "./features/weight/ui.mjs";
import { initializeHistoryFeature } from "./features/history/ui.mjs";
import { initializeTradeFeature } from "./features/trade/ui.mjs";
import { initializeCalendarFeature } from "./features/calendar/ui.mjs";
import { initializeAgeFeature } from "./features/age/ui.mjs";
import { initializeDateTimeFeature } from "./features/datetime/ui.mjs";
import { I18N } from "./i18n/catalog.mjs";
import { formatNumber as fmt, formatAmountWords } from "./core/format.mjs";
import { readStoredJson, writeStoredJson, readStoredValue, writeStoredValue } from "./core/storage.mjs";

const $=id=>document.getElementById(id);
let language=(()=>{try{const saved=readStoredValue("orbit-language");return ["en","my"].includes(saved)?saved:"en"}catch(error){return "en"}})();
function tr(key){return I18N[language][key]||I18N.en[key]||key}
function updateAmountPrompt(){const code=$("from").value;const key=code==="INR"?"amountINRPrompt":code==="MMK"?"amountMMKPrompt":null;if(key){const prompt=tr(key);$("amountLabel").textContent=prompt;$("amount").placeholder=prompt}else{$("amountLabel").textContent=tr("amount");$("amount").placeholder=tr("amountPlaceholder")}}
function applyLanguage(){
 document.documentElement.lang=language;
 document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=tr(el.dataset.i18n)});
 document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.placeholder=tr(el.dataset.i18nPlaceholder)});
 document.querySelectorAll("[data-i18n-aria]").forEach(el=>{el.setAttribute("aria-label",tr(el.dataset.i18nAria))});
 $("weightHelp").textContent=tr("weightHelp");
 currencyFeature.updateAmountPrompt();
 $("manualRateLabel").textContent=tr("manualRate");
 $("weightUnitPrice").title=tr("basisHelp");$("weightGrams").title=tr("measuredWeight");
 $("settingsLanguage").value=language;
 $("languageToggle").textContent=language==="my"?"မြန်မာ":"EN";
 $("languageToggle").setAttribute("aria-label",tr("changeLanguage"));
 updateWeightUnitCopy();currencyFeature.updateCurrencyButtons();currencyFeature.calculate();calcWeight();updateTradeLabels();pl();
}


const amountWords=(amount,currency)=>formatAmountWords(amount,currency,language);
const weightFeature=initializeWeightFeature({
 getElement:$,
 translate:tr,
 getLanguage:()=>language,
 formatNumber:fmt,
 amountWords
});
const loadWeightSettings=weightFeature.loadSettings;
const saveWeightSettings=weightFeature.saveSettings;
const updateWeightUnitCopy=weightFeature.updateUnitCopy;
const calcWeight=weightFeature.calculate;
const historyFeature=initializeHistoryFeature({
 getElement:$,
 translate:tr,
 getLanguage:()=>language,
 formatNumber:fmt
});
const tradeFeature=initializeTradeFeature({
 getElement:$,
 translate:tr,
 formatNumber:fmt,
 amountWords,
 getPair:()=>({from:$("from").value,to:$("to").value})
});
const updateTradeLabels=tradeFeature.updateTradeLabels;
const pl=tradeFeature.calculate;
const currencyFeature=initializeCurrencyFeature({
 getElement:$,
 translate:tr,
 getLanguage:()=>language,
 formatNumber:fmt,
 amountWords,
 updateTradeLabels,
 calculateTrade:pl,
 historyFeature
});
const calc=currencyFeature.calculate;
const setMode=currencyFeature.setMode;
loadWeightSettings();applyLanguage();
let calendarFeature=null;
let currentScreen=null;
const updateLocalDateTime=initializeDateTimeFeature({ getElement: $, getLanguage: () => language, isActive: () => currentScreen === "datetime" });
function goScreen(name){const next=$("screen-"+name);if(!next)return;if(currentScreen===name&&next.classList.contains("active"))return;document.querySelectorAll(".screen").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});next.classList.add("active");next.setAttribute("aria-current","page");document.querySelectorAll(".nav-item").forEach(x=>{const active=x.dataset.go===name;x.classList.toggle("active",active);if(active)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});currentScreen=name;if(name==="datetime")updateLocalDateTime();if(name==="calendar"&&calendarFeature){calendarFeature.renderCalendar();calendarFeature.refreshCalendarDifference()}if(name==="history")historyFeature.render();else if(name==="weight")calcWeight();else if(name==="converter")calc();else if(name==="trade")pl();const heading=next.querySelector("h2");if(heading){if(!heading.hasAttribute("tabindex"))heading.setAttribute("tabindex","-1");heading.focus({preventScroll:true})}window.scrollTo({top:0,behavior:"auto"});}
function chooseLanguage(code,returnHome=true){if(!["en","my"].includes(code))return;const previous=currentScreen;language=code;try{writeStoredValue("orbit-language",code);writeStoredValue("orbit-onboarded","1")}catch(error){console.warn("Could not persist language preference",error)}const onboarding=$("onboarding"),shell=$("appShell"),nav=$("appNav");if(onboarding){onboarding.style.display="none";onboarding.setAttribute("aria-hidden","true")}if(shell)shell.classList.add("ready");if(nav)nav.classList.add("ready");try{applyLanguage()}catch(error){console.error("Language UI update failed",error)}goScreen(returnHome?"home":(previous||"home"));try{calcWeight()}catch(error){console.error("Weight refresh failed",error)}}
window.chooseLanguage=chooseLanguage;
// Language buttons use the independent onboarding bridge above.
document.querySelectorAll("[data-go]").forEach(x=>x.onclick=()=>goScreen(x.dataset.go));
$("languageToggle").onclick=()=>goScreen("settings");
$("settingsLanguage").onchange=e=>chooseLanguage(e.target.value,false);
try{if(readStoredValue("orbit-onboarded")==="1"&&["en","my"].includes(language))chooseLanguage(language);else{const ob=$("onboarding"),shell=$("appShell"),nav=$("appNav");if(ob){ob.style.display="grid";ob.removeAttribute("aria-hidden")}if(shell)shell.classList.remove("ready");if(nav)nav.classList.remove("ready")}}catch(error){console.warn("ORBIT onboarding state could not be restored",error)}

initializeAgeFeature({ getElement: $, translate: tr, getLanguage: () => language });
calendarFeature=initializeCalendarFeature({ getElement: $, translate: tr, getLanguage: () => language });
historyFeature.render();setMode();calcWeight();
if("serviceWorker" in navigator)window.addEventListener("load",()=>{
 const hadController=!!navigator.serviceWorker.controller;
 let refreshing=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(hadController&&!refreshing){refreshing=true;window.location.reload()}
 });
 navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
  const checkForUpdate=()=>reg.update().catch(()=>{});
  checkForUpdate();
  window.setInterval(()=>{
   if(document.visibilityState==="visible")checkForUpdate();
  },30000);
  document.addEventListener("visibilitychange",()=>{
   if(document.visibilityState==="visible")checkForUpdate();
  });
 }).catch(()=>{});
});

