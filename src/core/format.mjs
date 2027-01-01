export function formatNumber(value, language = "en") {
  const locale = language === "my" ? "my-MM" : language === "hi" ? "hi-IN" : "en-IN";
  return Number(value).toLocaleString(locale, { maximumFractionDigits: 7 });
}

function myanmarUnder100(n){const d=["","တစ်","နှစ်","သုံး","လေး","ငါး","ခြောက်","ခုနစ်","ရှစ်","ကိုး"];if(n<10)return d[n];const t=Math.floor(n/10),u=n%10,base=t===1?"ဆယ်":d[t]+"ဆယ်";return u?(t===1?"ဆယ့်"+d[u]:base+"့"+d[u]):base}function myanmarNumberWords(value){let n=Math.floor(Math.abs(Number(value)));if(!Number.isFinite(n))return "";if(n===0)return "သုည";const units=[{v:10000000,n:"ကုဋေ"},{v:100000,n:"သိန်း"},{v:10000,n:"သောင်း"},{v:1000,n:"ထောင်"},{v:100,n:"ရာ"}];let out="";for(const unit of units){if(n>=unit.v){const q=Math.floor(n/unit.v);out+=myanmarNumberWords(q)+unit.n;n%=unit.v}}if(n>0)out+=myanmarUnder100(n);return out}function mmkWords(amount,currency,language){return currency==="MMK"&&language==="my"&&Number.isFinite(Number(amount))?myanmarNumberWords(Math.round(Number(amount)))+"ကျပ်":""}
const EN_NUMBER_WORDS={0:"zero",1:"one",2:"two",3:"three",4:"four",5:"five",6:"six",7:"seven",8:"eight",9:"nine",10:"ten",11:"eleven",12:"twelve",13:"thirteen",14:"fourteen",15:"fifteen",16:"sixteen",17:"seventeen",18:"eighteen",19:"nineteen"};
const EN_TENS_WORDS={2:"twenty",3:"thirty",4:"forty",5:"fifty",6:"sixty",7:"seventy",8:"eighty",9:"ninety"};
const EN_SCALES=[["trillion",1000000000000],["billion",1000000000],["million",1000000],["thousand",1000]];
const EN_TO_MY_PRONUNCIATION={zero:"ဇီးရိုး",one:"ဝမ်း",two:"တူး",three:"သရီး",four:"ဖော်",five:"ဖိုင်ဗ်",six:"ဆစ်ခ်စ်",seven:"ဆဲဗင်",eight:"အိတ်",nine:"နိုင်း",ten:"တဲန်",eleven:"အီလဲဗင်",twelve:"တွဲလ်ဗ်",thirteen:"သာတင်း",fourteen:"ဖော်တင်း",fifteen:"ဖစ်ဖ်တင်း",sixteen:"ဆစ်ခ်စ်တင်း",seventeen:"ဆဲဗင်တင်း",eighteen:"အိတ်တင်း",nineteen:"နိုင်းတင်း",twenty:"တွဲန်တီ",thirty:"သာတီ",forty:"ဖော်တီ",fifty:"ဖစ်ဖ်တီ",sixty:"ဆစ်ခ်စ်တီ",seventy:"ဆဲဗင်တီ",eighty:"အိတ်တီ",ninety:"နိုင်းတီ",hundred:"ဟန်ဒရက်",thousand:"သောင်ဇန်",million:"မီလျံ",billion:"ဘီလျံ",trillion:"ထရီလျံ",minus:"မိုင်နပ်စ်",point:"ပွိုင့်"};
const CURRENCY_UNIT_PRONUNCIATION={INR:"ရူပီး",NPR:"ရူပီး",PKR:"ရူပီး",LKR:"ရူပီး",USD:"ဒေါ်လာ",CAD:"ကနေဒါ ဒေါ်လာ",AUD:"ဩစတြေးလျ ဒေါ်လာ",SGD:"စင်္ကာပူ ဒေါ်လာ",NZD:"နယူးဇီလန် ဒေါ်လာ",HKD:"ဟောင်ကောင် ဒေါ်လာ",EUR:"ယူရို",GBP:"ပေါင်",JPY:"ယန်း",CNY:"ယွမ်",THB:"ဘတ်",KRW:"ဝမ်",AED:"ဒါရမ်",SAR:"ရီယယ်",QAR:"ရီယယ်",BDT:"တာကာ",IDR:"ရူပီယာ",MYR:"ရင်းဂစ်",VND:"ဒေါင်",PHP:"ပီဆို",CHF:"ဆွစ်ဖရန့်",KWD:"ဒီနာ",BHD:"ဒီနာ",OMR:"ရီယယ်",ZAR:"ရန်း",TRY:"လီရာ",RUB:"ရူဘယ်",BRL:"ရီးယယ်"};
export function englishNumberWords(value){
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
export function formatAmountWords(amount,currency,language){
 if(language!=="my"||!Number.isFinite(Number(amount)))return "";
 if(currency==="MMK")return mmkWords(amount,currency,language);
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
