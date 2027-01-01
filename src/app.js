import { convertByManualRate } from "./features/currency/calculation.mjs";
import { calculateWeightTotal } from "./features/weight/calculation.mjs";
import { calculateProfitLoss } from "./features/trade/calculation.mjs";
import { calculateAgeParts } from "./features/age/calculation.mjs";
import { calculateDateDifferenceDays } from "./features/calendar/date-math.mjs";
import { I18N } from "./i18n/catalog.mjs";
import { formatNumber as fmt } from "./core/format.mjs";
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
 updateAmountPrompt();
 $("manualRateLabel").textContent=tr("manualRate");
 $("weightUnitPrice").title=tr("basisHelp");$("weightGrams").title=tr("measuredWeight");
 $("settingsLanguage").value=language;
 $("languageToggle").textContent=language==="my"?"မြန်မာ":"EN";
 $("languageToggle").setAttribute("aria-label",tr("changeLanguage"));
 updateWeightCurrencyChoice();updateWeightUnitCopy();updateCurrencyButtons();calc();calcWeight();updateTradeLabels();pl();
}


const CUR={USD:"US Dollar",EUR:"Euro",GBP:"British Pound",INR:"Indian Rupee",MMK:"Myanmar Kyat",THB:"Thai Baht",CNY:"Chinese Yuan",SGD:"Singapore Dollar",JPY:"Japanese Yen",AUD:"Australian Dollar",CAD:"Canadian Dollar",CHF:"Swiss Franc",MYR:"Malaysian Ringgit",IDR:"Indonesian Rupiah",KRW:"South Korean Won",AED:"UAE Dirham",BDT:"Bangladeshi Taka",NPR:"Nepalese Rupee",PHP:"Philippine Peso",VND:"Vietnamese Dong",HKD:"Hong Kong Dollar",NZD:"New Zealand Dollar",SAR:"Saudi Riyal",PKR:"Pakistani Rupee",LKR:"Sri Lankan Rupee",BRL:"Brazilian Real",ZAR:"South African Rand",TRY:"Turkish Lira",RUB:"Russian Ruble",KWD:"Kuwaiti Dinar"};
const FLAGS={USD:"🇺🇸",EUR:"🇪🇺",GBP:"🇬🇧",INR:"🇮🇳",MMK:"🇲🇲",THB:"🇹🇭",CNY:"🇨🇳",SGD:"🇸🇬",JPY:"🇯🇵",AUD:"🇦🇺",CAD:"🇨🇦",CHF:"🇨🇭",MYR:"🇲🇾",IDR:"🇮🇩",KRW:"🇰🇷",AED:"🇦🇪",BDT:"🇧🇩",NPR:"🇳🇵",PHP:"🇵🇭",VND:"🇻🇳",HKD:"🇭🇰",NZD:"🇳🇿",SAR:"🇸🇦",PKR:"🇵🇰",LKR:"🇱🇰",BRL:"🇧🇷",ZAR:"🇿🇦",TRY:"🇹🇷",RUB:"🇷🇺",KWD:"🇰🇼"};
const RATE_CACHE_KEY="orbit-live-rates-v1";
const readRateCache=()=>{try{return readStoredJson(RATE_CACHE_KEY,{})}catch{return {}}};
const saveRateCache=(base,data)=>{const all=readRateCache();all[base]={rates:data.rates,updatedAt:data.time_last_update_utc||new Date().toISOString(),savedAt:new Date().toISOString()};writeStoredJson(RATE_CACHE_KEY,all)};
const read=()=>{try{const value=readStoredJson("orbit-rates",[]);return Array.isArray(value)?value.filter(item=>item&&typeof item==="object"&&!Array.isArray(item)&&typeof item.date==="string"&&Number.isFinite(Date.parse(item.date))&&typeof item.from==="string"&&typeof item.to==="string"&&typeof item.rate!=="boolean"&&item.rate!==null&&String(item.rate).trim()!==""&&Number.isFinite(Number(item.rate))&&Number(item.rate)>0):[]}catch{return []}},write=x=>{try{writeStoredJson("orbit-rates",Array.isArray(x)?x:[]);return true}catch(error){console.warn("ORBIT could not save local history",error);return false}};
let mode="manual",liveRate=null,manualRateReversed=false;
for(const id of ["from","to"]){$(id).innerHTML=Object.entries(CUR).map(([c,n])=>'<option value="'+c+'">'+(FLAGS[c]||"🌐")+' '+c+' — '+n+'</option>').join("")}$("from").value="INR";$("to").value="MMK";
function status(t,c=""){$("rateStatus").textContent=t;$("rateStatus").className="status "+c}
function myanmarUnder100(n){const d=["","တစ်","နှစ်","သုံး","လေး","ငါး","ခြောက်","ခုနစ်","ရှစ်","ကိုး"];if(n<10)return d[n];const t=Math.floor(n/10),u=n%10,base=t===1?"ဆယ်":d[t]+"ဆယ်";return u?(t===1?"ဆယ့်"+d[u]:base+"့"+d[u]):base}function myanmarNumberWords(value){let n=Math.floor(Math.abs(Number(value)));if(!Number.isFinite(n))return "";if(n===0)return "သုည";const units=[{v:10000000,n:"ကုဋေ"},{v:100000,n:"သိန်း"},{v:10000,n:"သောင်း"},{v:1000,n:"ထောင်"},{v:100,n:"ရာ"}];let out="";for(const unit of units){if(n>=unit.v){const q=Math.floor(n/unit.v);out+=myanmarNumberWords(q)+unit.n;n%=unit.v}}if(n>0)out+=myanmarUnder100(n);return out}function mmkWords(amount,currency){return currency==="MMK"&&language==="my"&&Number.isFinite(Number(amount))?myanmarNumberWords(Math.round(Number(amount)))+"ကျပ်":""}
const EN_NUMBER_WORDS={0:"zero",1:"one",2:"two",3:"three",4:"four",5:"five",6:"six",7:"seven",8:"eight",9:"nine",10:"ten",11:"eleven",12:"twelve",13:"thirteen",14:"fourteen",15:"fifteen",16:"sixteen",17:"seventeen",18:"eighteen",19:"nineteen"};
const EN_TENS_WORDS={2:"twenty",3:"thirty",4:"forty",5:"fifty",6:"sixty",7:"seventy",8:"eighty",9:"ninety"};
const EN_SCALES=[["trillion",1000000000000],["billion",1000000000],["million",1000000],["thousand",1000]];
const EN_TO_MY_PRONUNCIATION={zero:"ဇီးရိုး",one:"ဝမ်း",two:"တူး",three:"သရီး",four:"ဖော်",five:"ဖိုင်ဗ်",six:"ဆစ်ခ်စ်",seven:"ဆဲဗင်",eight:"အိတ်",nine:"နိုင်း",ten:"တဲန်",eleven:"အီလဲဗင်",twelve:"တွဲလ်ဗ်",thirteen:"သာတင်း",fourteen:"ဖော်တင်း",fifteen:"ဖစ်ဖ်တင်း",sixteen:"ဆစ်ခ်စ်တင်း",seventeen:"ဆဲဗင်တင်း",eighteen:"အိတ်တင်း",nineteen:"နိုင်းတင်း",twenty:"တွဲန်တီ",thirty:"သာတီ",forty:"ဖော်တီ",fifty:"ဖစ်ဖ်တီ",sixty:"ဆစ်ခ်စ်တီ",seventy:"ဆဲဗင်တီ",eighty:"အိတ်တီ",ninety:"နိုင်းတီ",hundred:"ဟန်ဒရက်",thousand:"သောင်ဇန်",million:"မီလျံ",billion:"ဘီလျံ",trillion:"ထရီလျံ",minus:"မိုင်နပ်စ်",point:"ပွိုင့်"};
const CURRENCY_UNIT_PRONUNCIATION={INR:"ရူပီး",NPR:"ရူပီး",PKR:"ရူပီး",LKR:"ရူပီး",USD:"ဒေါ်လာ",CAD:"ကနေဒါ ဒေါ်လာ",AUD:"ဩစတြေးလျ ဒေါ်လာ",SGD:"စင်္ကာပူ ဒေါ်လာ",NZD:"နယူးဇီလန် ဒေါ်လာ",HKD:"ဟောင်ကောင် ဒေါ်လာ",EUR:"ယူရို",GBP:"ပေါင်",JPY:"ယန်း",CNY:"ယွမ်",THB:"ဘတ်",KRW:"ဝမ်",AED:"ဒါရမ်",SAR:"ရီယယ်",QAR:"ရီယယ်",BDT:"တာကာ",IDR:"ရူပီယာ",MYR:"ရင်းဂစ်",VND:"ဒေါင်",PHP:"ပီဆို",CHF:"ဆွစ်ဖရန့်",KWD:"ဒီနာ",BHD:"ဒီနာ",OMR:"ရီယယ်",ZAR:"ရန်း",TRY:"လီရာ",RUB:"ရူဘယ်",BRL:"ရီးယယ်"};
function englishNumberWords(value){
 let n=Math.floor(Math.abs(Number(value)));
 if(!Number.isFinite(n)||n>999999999999999)return "";
 if(n===0)return "zero";
 const underThousand=x=>{
  const words=[];
  if(x>=100){words.push(EN_NUMBER_WORDS[Math.floor(x/100)],"hundred");x%=100}
  if(x>=20){words.push(EN_TENS_WORDS[Math.floor(x/10)]);x%=10}
  if(x>0)words.push(EN_NUMBER_WORDS[x]);
  return words.join(" ");
 };
 const words=[];
 for(const [name,scale] of EN_SCALES){if(n>=scale){const count=Math.floor(n/scale);words.push(underThousand(count),name);n%=scale}}
 if(n>0)words.push(underThousand(n));
 return words.join(" ");
}
function amountWords(amount,currency){
 if(language!=="my"||!Number.isFinite(Number(amount)))return "";
 if(currency==="MMK")return mmkWords(amount,currency);
 const value=Number(amount),absolute=Math.abs(value);
 if(absolute>999999999999999)return "";
 const rounded=absolute.toFixed(7).replace(/0+$/,"").replace(/\.$/,"");
 const parts=rounded.split(".");
 const integerWords=englishNumberWords(Number(parts[0]));
 if(!integerWords)return "";
 const spoken=integerWords.split(" ").map(word=>EN_TO_MY_PRONUNCIATION[word]||word);
 if(parts[1])spoken.push("point",...parts[1].split("").map(digit=>EN_NUMBER_WORDS[Number(digit)]));
 if(value<0)spoken.unshift("minus");
 const phonetic=spoken.map(word=>EN_TO_MY_PRONUNCIATION[word]||word).join(" ");
 return phonetic+" "+(CURRENCY_UNIT_PRONUNCIATION[currency]||currency);
}
function getEffectivePairRate(){const r=Number($("manualRate").value);if(!(Number.isFinite(r)&&r>0))return null;return manualRateReversed?1/r:r}
function calc(){
 const rate=getEffectivePairRate(),rawAmount=$("amount").value,amount=rawAmount===""?null:Number(rawAmount),from=$("from").value,to=$("to").value;
 if(rate===null||amount===null||!Number.isFinite(amount)||amount<0){
  $("converted").textContent="—";$("convertedWords").textContent="";const formula=$("currencyCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}const explanation=$("currencyExplanation");if(explanation){explanation.hidden=true;explanation.open=false;}
  $("rateLine").textContent=rate===null?tr("rateEnterManual"):tr("rateEnterAmount");status(rate===null?tr("rateEnterManual"):tr("rateEnterAmount"));return;
 }
 const result=convertByManualRate(amount,from,to,from,to,rate);
 if(result===null){
  $("converted").textContent="—";$("convertedWords").textContent="";const formula=$("currencyCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}const explanation=$("currencyExplanation");if(explanation){explanation.hidden=true;explanation.open=false;}$("rateLine").textContent=tr("rateMissingPair");status(tr("rateMissingPair"),"error");return;
 }
 $("converted").textContent=fmt(result)+" "+to;$("convertedWords").textContent=amountWords(result,to);const formula=$("currencyCalculationSummary");if(formula){formula.textContent=tr(manualRateReversed?"currencyFormulaReverse":"currencyFormulaNormal").replaceAll("{amount}",fmt(amount)).replaceAll("{from}",from).replaceAll("{rate}",fmt(Number($("manualRate").value))).replaceAll("{result}",fmt(result)).replaceAll("{to}",to);formula.hidden=false;}
 const explanation=$("currencyExplanation"),explanationText=$("currencyExplanationText");if(explanation&&explanationText){explanationText.textContent=tr(manualRateReversed?"currencyWhyReverse":"currencyWhyNormal").replaceAll("{amount}",fmt(amount)).replaceAll("{from}",from).replaceAll("{to}",to).replaceAll("{rate}",fmt(Number($("manualRate").value))).replaceAll("{result}",fmt(result));explanation.hidden=false;}
 $("rateLine").textContent=manualRateReversed?from+" ÷ "+fmt(Number($("manualRate").value))+" = "+to+" · "+tr("reverseDirection"):"1 "+from+" = "+fmt(Number($("manualRate").value))+" "+to;status(tr("rateReady"),"ok");
}
function setMode(){mode="manual";calc();calcWeight()}
function render(){
 const q=$("historySearch").value.trim().toLocaleLowerCase();
 const items=read().map((item,index)=>({...item,index})).filter(item=>[item.from,item.to,item.source].some(value=>String(value??"").toLocaleLowerCase().includes(q))).reverse();
 const body=$("history");
 body.replaceChildren();
 if(!items.length){
  const row=document.createElement("tr"),cell=document.createElement("td");
  cell.colSpan=5;cell.className="muted";cell.textContent=tr("historyEmpty");row.append(cell);body.append(row);return;
 }
 const locale=language==="my"?"my-MM":"en-IN";
 for(const item of items){
  const row=document.createElement("tr");
  const dateCell=document.createElement("td");
  const date=new Date(item.date);
  dateCell.textContent=Number.isNaN(date.getTime())?"—":date.toLocaleString(locale);
  const pairCell=document.createElement("td");pairCell.textContent=String(item.from??"")+" → "+String(item.to??"");
  const rateCell=document.createElement("td");rateCell.textContent=Number.isFinite(Number(item.rate))?fmt(item.rate):"—";
  const sourceCell=document.createElement("td");sourceCell.textContent=String(item.source??"");
  const actionCell=document.createElement("td"),remove=document.createElement("button");
  remove.type="button";remove.className="btn danger";remove.dataset.del=String(item.index);remove.textContent=tr("delete");
  actionCell.append(remove);row.append(dateCell,pairCell,rateCell,sourceCell,actionCell);body.append(row);
 }
}

let pickerTarget=null,pickerReturnFocus=null;
function currencyName(code){if(language==="my"&&code==="MMK")return "မြန်မာကျပ်";if(language==="my"&&code==="INR")return "အိန္ဒိယရူပီး";try{return new Intl.DisplayNames([language],{type:"currency"}).of(code)||CUR[code]}catch{return CUR[code]}}
function updateCurrencyButtons(){
 for(const side of ["from","to"]){
  const code=$(side).value,btn=$(side+"Picker"),flag=FLAGS[code]||"🌐";
  btn.querySelector(".currency-code").textContent=code;
  btn.querySelector(".currency-name").textContent=flag+" "+currencyName(code);
 }
}
function renderCurrencyOptions(query=""){
 const q=query.trim().toLowerCase();
 const matches=Object.entries(CUR).filter(([code,name])=>(code+" "+name+" "+currencyName(code)).toLowerCase().includes(q));
 $("currencyList").innerHTML=matches.length?matches.map(([code,name])=>'<button type="button" class="currency-option '+($(pickerTarget).value===code?"selected":"")+'" data-currency="'+code+'"><span class="option-flag">'+(FLAGS[code]||"🌐")+'</span><span class="option-copy"><strong>'+currencyName(code)+'</strong><small>'+code+'</small></span><span class="option-code">'+code+'</span></button>').join(""):'<div class="empty-search">'+tr("noCurrencyFound")+'</div>';
}
function openCurrencyPicker(side){
 pickerTarget=side;
 pickerReturnFocus=$(side+"Picker");
 pickerReturnFocus.setAttribute("aria-expanded","true");
 $("pickerTitle").textContent=side==="from"?tr("chooseFrom"):tr("chooseTo");
 $("currencySearch").value="";renderCurrencyOptions();
 $("currencyPicker").classList.remove("hidden");
 $("currencyPicker").setAttribute("aria-hidden","false");
 document.body.style.overflow="hidden";
 $("currencySearch").focus();
}
function closeCurrencyPicker(){
 $("currencyPicker").classList.add("hidden");
 $("currencyPicker").setAttribute("aria-hidden","true");
 document.body.style.overflow="";
 if(pickerReturnFocus){
  pickerReturnFocus.setAttribute("aria-expanded","false");
  pickerReturnFocus.focus();
 }
 pickerReturnFocus=null;
 pickerTarget=null;
}
$("fromPicker").onclick=()=>openCurrencyPicker("from");
$("toPicker").onclick=()=>openCurrencyPicker("to");
$("closePicker").onclick=closeCurrencyPicker;
$("currencySearch").oninput=e=>renderCurrencyOptions(e.target.value);
$("currencyList").onclick=e=>{
 const option=e.target.closest("[data-currency]");
 if(!option||!pickerTarget)return;
 $(pickerTarget).value=option.dataset.currency;
 handlePairChange();
 updateCurrencyButtons();
 closeCurrencyPicker();
};
$("currencyPicker").onclick=e=>{if(e.target===$("currencyPicker"))closeCurrencyPicker()};
document.addEventListener("keydown",e=>{
 const dialog=$("currencyPicker");
 if(dialog.classList.contains("hidden"))return;
 if(e.key==="Escape"){e.preventDefault();closeCurrencyPicker();return}
 if(e.key!=="Tab")return;
 const focusable=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length);
 if(!focusable.length){e.preventDefault();return}
 const first=focusable[0],last=focusable[focusable.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
$("swapCurrencies").onclick=()=>{
 const from=$("from").value,to=$("to").value;
 $("from").value=to;$("to").value=from;
 handlePairChange();updateCurrencyButtons();
};
updateCurrencyButtons();

let activePair={from:$("from").value,to:$("to").value};
function handlePairChange(){
 const next={from:$("from").value,to:$("to").value};
 const reversed=next.from===activePair.to&&next.to===activePair.from;
 const buy=Number($("buyRate").value),sell=Number($("sellRate").value);
 if(reversed){
  manualRateReversed=!manualRateReversed;
  if(buy>0&&sell>0){$("buyRate").value=String(1/sell);$("sellRate").value=String(1/buy)}
  else{$("buyRate").value="";$("sellRate").value=""}
 }else{
  manualRateReversed=false;$("manualRate").value="";$("buyRate").value="";$("sellRate").value="";
 }
 activePair=next;liveRate=null;updateAmountPrompt();$("manualRateLabel").textContent=tr("manualRate");
 updateCurrencyButtons();updateTradeLabels();calc();pl();
 status(reversed?tr("ratePairReversed"):tr("ratePairChanged"),reversed?"ok":"");
}

["amount","manualRate"].forEach(id=>$(id).addEventListener("input",calc));
$("from").onchange=$("to").onchange=handlePairChange;
$("saveRate").onclick=()=>{
 const r=mode==="manual"?Number($("manualRate").value):liveRate;
 if(!(r>0)){status(tr("rateNoValid"),"error");return}
 const effectiveRate=mode==="manual"&&manualRateReversed?1/r:r;
 const h=read();h.push({date:new Date().toISOString(),from:$("from").value,to:$("to").value,rate:effectiveRate,source:mode==="manual"?(manualRateReversed?"Manual (reverse)":"Manual"):"Live"});
 if(!write(h.slice(-500))){status(tr("storageUnavailable"),"error");return}render();status(tr("rateSaved"),"ok");
};
const WEIGHT_SETTINGS_KEY="orbit-weight-price-settings-v6";
function loadWeightSettings(){
 let saved={};try{saved=readStoredJson(WEIGHT_SETTINGS_KEY,{})||{}}catch(error){console.warn("ORBIT could not read weight settings",error)}
 $("weightUnitPrice").value="";$("weightGrams").value="";$("weightCurrency").value=saved.currency==="INR"||saved.currency==="MMK"?saved.currency:"MMK";$("weightUnit").value=["kg","g","lb","oz","viss"].includes(saved.unit)?saved.unit:"kg";
 $("weightManualRate").value=typeof saved.rate==="string"?saved.rate:"";
 updateWeightCurrencyChoice();
}
function saveWeightSettings(){try{writeStoredJson(WEIGHT_SETTINGS_KEY,{rate:$("weightManualRate").value,currency:$("weightCurrency").value,unit:$("weightUnit").value})}catch(error){console.warn("ORBIT could not save weight settings",error)}}
function updateWeightUnitCopy(){
 const unit=$("weightUnit").value,unitName=tr("weightUnitName_"+unit),apply=key=>tr(key).replaceAll("{unit}",unitName);
 $("weightUnitPriceLabel").textContent=apply("weightPriceLabel");$("weightUnitPrice").placeholder=apply("weightPricePlaceholder");
 $("weightAmountLabel").textContent=apply("weightAmountLabel");$("weightGrams").placeholder=apply("weightAmountPlaceholder");
 $("weightIntro").textContent=apply("weightIntro");$("weightHelp").textContent=apply("weightHelp");$("weightUnitPrice").title=apply("weightPriceLabel");$("weightGrams").title=apply("weightAmountLabel");
 $("weightUnit").querySelectorAll("option").forEach(option=>{option.textContent=tr("weightUnitName_"+option.value)});
}
function updateWeightCurrencyChoice(){}
function calcWeight(){
 const rateRaw=$("weightManualRate").value,rate=Number(rateRaw),fx=rateRaw!==""&&Number.isFinite(rate)&&rate>0?rate:null;
 const priceRaw=$("weightUnitPrice").value,kilogramsRaw=$("weightGrams").value;
 const price=Number(priceRaw),kilograms=Number(kilogramsRaw),currency=$("weightCurrency").value;
 const hasPrice=priceRaw!==""&&Number.isFinite(price)&&price>=0,hasGrams=kilogramsRaw!==""&&Number.isFinite(kilograms)&&kilograms>=0;
 if(!hasPrice||!hasGrams){
  $("weightINR").textContent="—";$("weightMMK").textContent="—";$("weightINRWords").textContent="";$("weightMMKWords").textContent="";const formula=$("weightCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}
  $("weightStatus").textContent=!hasPrice?tr("weightEnterPrice"):!hasGrams?tr("weightEnterGrams"):tr("weightInvalid");const explanation=$("weightExplanation");if(explanation){explanation.hidden=true;explanation.open=false;}return;
 }
 const total=calculateWeightTotal(price,kilograms);
 if(total===null){
  $("weightINR").textContent="—";$("weightMMK").textContent="—";$("weightMMKWords").textContent="";$("weightStatus").textContent=tr("weightInvalid");const formula=$("weightCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}hideWeightExplanation();return;
 }
 const inr=currency==="INR"?total:(fx===null?null:convertByManualRate(total,"MMK","INR","INR","MMK",fx));
 const mmk=currency==="MMK"?total:(fx===null?null:convertByManualRate(total,"INR","MMK","INR","MMK",fx));
 if((fx!==null&&(inr===null||mmk===null))||(inr!==null&&!Number.isFinite(inr))||(mmk!==null&&!Number.isFinite(mmk))){
  $("weightINR").textContent="—";$("weightMMK").textContent="—";$("weightMMKWords").textContent="";$("weightStatus").textContent=tr("weightInvalid");const formula=$("weightCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}hideWeightExplanation();return;
 }
 $("weightINR").textContent=inr===null?"—":fmt(inr)+(language==="my"?" အိန္ဒိယရူပီး (INR)":" INR");
 $("weightINRWords").textContent=inr===null?"":amountWords(inr,"INR");
 $("weightMMK").textContent=mmk===null?"—":fmt(mmk)+(language==="my"?" မြန်မာကျပ် (MMK)":" MMK");
 $("weightMMKWords").textContent=mmk===null?"":amountWords(mmk,"MMK");
 $("weightStatus").textContent=fx===null?tr("weightNeedFx"):tr("weightCalculatedStatus");const formula=$("weightCalculationSummary");if(formula){let summary=tr("weightWhyBase");const values={price:fmt(price),quantity:fmt(kilograms),total:fmt(total),currency,unit:tr("weightUnitName_"+$("weightUnit").value)};for(const [key,value] of Object.entries(values))summary=summary.replaceAll("{"+key+"}",value);if(fx!==null){const template=currency==="INR"?tr("weightWhyInrToMmk"):tr("weightWhyMmkToInr");const conversion={rate:fmt(fx),inr:fmt(inr),mmk:fmt(mmk)};summary+=" "+Object.entries(conversion).reduce((text,[key,value])=>text.replaceAll("{"+key+"}",value),template);}formula.textContent=summary;formula.hidden=false;}const explanation=$("weightExplanation"),explanationText=$("weightExplanationText");if(explanation&&explanationText){const unitName=tr("weightUnitName_"+$("weightUnit").value),format=number=>fmt(number);let message=tr("weightWhyBase");const values={price:format(price),quantity:format(kilograms),total:format(total),currency,unit:unitName};for(const [key,value] of Object.entries(values))message=message.replaceAll("{"+key+"}",value);if(fx===null){message+=" "+tr("weightWhyNeedFx");}else{const template=currency==="INR"?tr("weightWhyInrToMmk"):tr("weightWhyMmkToInr");const conversion={rate:format(fx),inr:format(inr),mmk:format(mmk)};message+=" "+Object.entries(conversion).reduce((text,[key,value])=>text.replaceAll("{"+key+"}",value),template);}explanationText.textContent=message;explanation.hidden=false;}
}
["weightUnitPrice","weightGrams","weightManualRate"].forEach(id=>$(id).addEventListener("input",()=>{saveWeightSettings();calcWeight()}));
$("weightCurrency").addEventListener("change",()=>{saveWeightSettings();calcWeight()});$("weightUnit").addEventListener("change",()=>{updateWeightUnitCopy();saveWeightSettings();calcWeight()});
$("weightReset").onclick=()=>{$("weightUnitPrice").value="";$("weightGrams").value="";$("weightManualRate").value="";saveWeightSettings();calcWeight();$("weightStatus").textContent=tr("weightResetDone")};
loadWeightSettings();applyLanguage();
let currentScreen=null;
function updateLocalDateTime(){
 const now=new Date(),locale=language==="my"?"my-MM":"en-IN";
 $("localClock").textContent=new Intl.DateTimeFormat(locale,{hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(now);
 $("localDate").textContent=new Intl.DateTimeFormat(locale,{weekday:"long",year:"numeric",month:"long",day:"numeric"}).format(now);
 const parts=new Intl.DateTimeFormat(locale,{timeZoneName:"long"}).formatToParts(now);
 $("localTimeZone").textContent=parts.find(part=>part.type==="timeZoneName")?.value||Intl.DateTimeFormat().resolvedOptions().timeZone||"—";
}
function goScreen(name){const next=$("screen-"+name);if(!next)return;if(currentScreen===name&&next.classList.contains("active"))return;document.querySelectorAll(".screen").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});next.classList.add("active");next.setAttribute("aria-current","page");document.querySelectorAll(".nav-item").forEach(x=>{const active=x.dataset.go===name;x.classList.toggle("active",active);if(active)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});currentScreen=name;if(name==="datetime")updateLocalDateTime();if(name==="calendar"){renderCalendar();refreshCalendarDifference()}if(name==="history")render();else if(name==="weight")calcWeight();else if(name==="converter")calc();else if(name==="trade")pl();const heading=next.querySelector("h2");if(heading){if(!heading.hasAttribute("tabindex"))heading.setAttribute("tabindex","-1");heading.focus({preventScroll:true})}window.scrollTo({top:0,behavior:"auto"});}
function chooseLanguage(code,returnHome=true){if(!["en","my"].includes(code))return;const previous=currentScreen;language=code;try{writeStoredValue("orbit-language",code);writeStoredValue("orbit-onboarded","1")}catch(error){console.warn("Could not persist language preference",error)}const onboarding=$("onboarding"),shell=$("appShell"),nav=$("appNav");if(onboarding){onboarding.style.display="none";onboarding.setAttribute("aria-hidden","true")}if(shell)shell.classList.add("ready");if(nav)nav.classList.add("ready");try{applyLanguage()}catch(error){console.error("Language UI update failed",error)}goScreen(returnHome?"home":(previous||"home"));try{calcWeight()}catch(error){console.error("Weight refresh failed",error)}}
window.chooseLanguage=chooseLanguage;
window.setInterval(()=>{if(currentScreen==="datetime"&&document.visibilityState==="visible")updateLocalDateTime()},1000);
document.addEventListener("visibilitychange",()=>{if(currentScreen==="datetime"&&document.visibilityState==="visible")updateLocalDateTime()});
// Language buttons use the independent onboarding bridge above.
document.querySelectorAll("[data-go]").forEach(x=>x.onclick=()=>goScreen(x.dataset.go));
$("languageToggle").onclick=()=>goScreen("settings");
$("settingsLanguage").onchange=e=>chooseLanguage(e.target.value,false);
try{if(readStoredValue("orbit-onboarded")==="1"&&["en","my"].includes(language))chooseLanguage(language);else{const ob=$("onboarding"),shell=$("appShell"),nav=$("appNav");if(ob){ob.style.display="grid";ob.removeAttribute("aria-hidden")}if(shell)shell.classList.remove("ready");if(nav)nav.classList.remove("ready")}}catch(error){console.warn("ORBIT onboarding state could not be restored",error)}

function updateTradeLabels(){
 const from=$("from").value,to=$("to").value;
 $("tradePairHint").textContent="1 "+from+" → "+to;
 $("buyRateLabel").textContent=tr("buyRate")+" ("+to+" / "+from+")";
 $("sellRateLabel").textContent=tr("sellRate")+" ("+to+" / "+from+")";
 $("tradeAmountLabel").textContent=tr("baseAmount")+" ("+from+")";
}
function pl(){
 const buyRaw=$("buyRate").value,sellRaw=$("sellRate").value,quantityRaw=$("tradeAmount").value;
 const result=calculateProfitLoss(buyRaw,sellRaw,quantityRaw);
 const explanation=$("tradeExplanation"),explanationText=$("tradeExplanationText");
 if(!result){
  $("plAmount").textContent="—";$("plAmount").className="amount";$("plWords").textContent="";const formula=$("tradeCalculationSummary");if(formula){formula.textContent="";formula.hidden=true;}
  $("plPercent").textContent=buyRaw===""||sellRaw===""?tr("tradeEnterRates"):tr("tradeEnterAmount");
  $("spreadLine").textContent=tr("beforeFees");if(explanation){explanation.hidden=true;explanation.open=false;}return;
 }
 const to=$("to").value;
 $("plAmount").textContent=(result.profit>0?"+":"")+fmt(result.profit)+" "+to;
 $("plAmount").className="amount "+(result.profit>=0?"positive":"negative");
 $("plWords").textContent=amountWords(result.profit,to);
 $("plPercent").textContent=result.percent.toFixed(2)+"% · "+tr("beforeFees");
 $("spreadLine").textContent=tr("spreadLabel")+": "+fmt(result.spread)+" "+to;const formula=$("tradeCalculationSummary");if(formula){formula.textContent=tr("tradeFormulaText").replaceAll("{sell}",fmt(Number(sellRaw))).replaceAll("{buy}",fmt(Number(buyRaw))).replaceAll("{quantity}",fmt(Number(quantityRaw))).replaceAll("{profit}",(result.profit>0?"+":"")+fmt(result.profit)).replaceAll("{currency}",to);formula.hidden=false;}
 if(explanation&&explanationText){
  explanationText.textContent=tr("tradeWhyText").replaceAll("{sell}",fmt(Number(sellRaw))).replaceAll("{buy}",fmt(Number(buyRaw))).replaceAll("{quantity}",fmt(Number(quantityRaw))).replaceAll("{profit}",(result.profit>0?"+":"")+fmt(result.profit)).replaceAll("{currency}",to).replaceAll("{spread}",fmt(result.spread)).replaceAll("{percent}",result.percent.toFixed(2));
  explanation.hidden=false;
 }
 
}
["buyRate","sellRate","tradeAmount"].forEach(id=>$(id).addEventListener("input",pl));
$("history").onclick=e=>{const button=e.target.closest("[data-del]");if(!button)return;const index=Number(button.dataset.del);if(!Number.isInteger(index)||index<0)return;const history=read();if(index>=history.length)return;history.splice(index,1);if(!write(history)){$("historyStatus").textContent=tr("historyStorageError");return}$("historyStatus").textContent="";render()};$("historySearch").oninput=()=>{ $("historyStatus").textContent="";render()};$("clearHistory").onclick=()=>{if(confirm(tr("clearHistoryConfirm"))){if(!write([])){$("historyStatus").textContent=tr("historyStorageError");return}$("historyStatus").textContent="";render()}};
function csvSafeCell(value){
 const raw=String(value??"");
 const safe=typeof value==="string"&&/^[\s]*[=+@\-\t\r]/.test(raw)?"'"+raw:raw;
 return '"'+safe.replaceAll('"','""')+'"';
}
$("exportCsv").onclick=()=>{const rows=[["date","from","to","rate","source"],...read().map(x=>[x.date,x.from,x.to,x.rate,x.source])],csv=rows.map(r=>r.map(csvSafeCell).join(",")).join("\r\n"),blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="orbit-rate-history.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function localDateInputValue(){const now=new Date();return now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");}
function refreshAge(){
 const birth=$("ageBirth").value,asOf=$("ageAsOf").value,result=calculateAgeParts(birth,asOf);
 if(!birth||!asOf){$("ageOutput").textContent="—";$("ageStatus").textContent=tr("ageInvalid");return}
 if(!result){$("ageOutput").textContent="—";$("ageStatus").textContent=tr("ageFuture");return}
 const words=language==="my"?["နှစ်","လ","ရက်"]:["years","months","days"];
 $("ageOutput").textContent=result.years+" "+words[0]+", "+result.months+" "+words[1]+", "+result.days+" "+words[2];
 $("ageStatus").textContent="";
}
$("ageBirth").addEventListener("input",refreshAge);
$("ageAsOf").addEventListener("input",refreshAge);
$("ageToday").onclick=()=>{$("ageAsOf").value=localDateInputValue();refreshAge()};
$("ageReset").onclick=()=>{$("ageBirth").value="";$("ageAsOf").value=localDateInputValue();refreshAge()};
$("ageAsOf").value=localDateInputValue();
let calendarViewDate=new Date();
function renderCalendar(){
 const locale=language==="my"?"my-MM":"en-IN";
 const year=calendarViewDate.getFullYear(),month=calendarViewDate.getMonth();
 $("calendarMonthTitle").textContent=new Intl.DateTimeFormat(locale,{month:"long",year:"numeric"}).format(new Date(year,month,1));
 const weekdays=$("calendarWeekdays"),days=$("calendarDays");
 weekdays.replaceChildren();days.replaceChildren();
 const headerRow=document.createElement("div");headerRow.className="calendar-weekday-row";headerRow.setAttribute("role","row");
 for(let i=0;i<7;i++){
  const day=new Date(Date.UTC(2024,0,7+i)),cell=document.createElement("div");
  cell.className="calendar-weekday";cell.setAttribute("role","columnheader");
  cell.textContent=new Intl.DateTimeFormat(locale,{weekday:"short"}).format(day);headerRow.appendChild(cell);
 }
 weekdays.appendChild(headerRow);
 const offset=new Date(year,month,1).getDay(),count=new Date(year,month+1,0).getDate(),today=localDateInputValue();
 for(let week=0;week<6;week++){
  const row=document.createElement("div");row.className="calendar-week";row.setAttribute("role","row");
  for(let dayIndex=0;dayIndex<7;dayIndex++){
   const i=week*7+dayIndex,cell=document.createElement("div");cell.className="calendar-day";cell.setAttribute("role","cell");
   const number=i-offset+1;
   if(number>0&&number<=count){
    cell.textContent=new Intl.NumberFormat(locale,{useGrouping:false}).format(number);
    if(year+"-"+String(month+1).padStart(2,"0")+"-"+String(number).padStart(2,"0")===today){cell.classList.add("is-today");cell.setAttribute("aria-current","date")}
   }else{cell.setAttribute("aria-hidden","true")}
   row.appendChild(cell);
  }
  days.appendChild(row);
 }
}
function shiftCalendarMonth(amount){calendarViewDate=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth()+amount,1);renderCalendar()}
$("calendarPrev").addEventListener("click",()=>shiftCalendarMonth(-1));
$("calendarNext").addEventListener("click",()=>shiftCalendarMonth(1));
function refreshCalendarDifference(){
 const from=$("calendarFrom").value,to=$("calendarTo").value;
 if(!from||!to){$("calendarDifferenceOutput").textContent="—";$("calendarDifferenceStatus").textContent=tr("calendarPickBoth");return}
 const days=calculateDateDifferenceDays(from,to);
 if(days===null){$("calendarDifferenceOutput").textContent="—";$("calendarDifferenceStatus").textContent=tr("calendarInvalid");return}
 const locale=language==="my"?"my-MM":"en-IN";
 const formatted=new Intl.NumberFormat(locale).format(days);
 $("calendarDifferenceOutput").textContent=days===1?tr("calendarOneDay"):tr("calendarDays").replace("{days}",formatted);
 $("calendarDifferenceStatus").textContent="";
}
$("calendarFrom").addEventListener("input",refreshCalendarDifference);
$("calendarTo").addEventListener("input",refreshCalendarDifference);

render();setMode();calcWeight();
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

