const copy={
en:{brandNote:"Everyday tools",languageLabel:"Language",eyebrow:"YOUR SPACE",title:"What would you like to work out?",subtitle:"A clear place for the numbers that matter in your day.",money:"Money & trade",mostUsed:"Everyday essentials",converter:"Currency converter",converterDesc:"Use your own exchange rate",weight:"Weight calculator",weightDesc:"Price by measured weight",trade:"Buy & sell",tradeDesc:"Estimate profit or loss",personal:"Personal & dates",age:"Age calculator",ageDesc:"Years, months and days",calendar:"Calendar & dates",calendarDesc:"Explore dates and days",time:"Time",datetime:"Clock",datetimeDesc:"Your local time and date",support:"Records & references",history:"Rate history",historyDesc:"Rates saved on this device",market:"Market references",marketDesc:"Check external sources",previewNote:"Design preview only. Tools are not connected to the live app.",navHome:"Home",navConvert:"Convert",navWeight:"Weight",navHistory:"History",navSettings:"Settings",notConnected:"This preview does not open the live tool yet."},
my:{brandNote:"နေ့စဉ်အသုံးဝင်သော ကိရိယာများ",languageLabel:"ဘာသာစကား",eyebrow:"သင့်အတွက် နေရာလေး",title:"ဘာကို တွက်ကြည့်ချင်ပါသလဲ။",subtitle:"နေ့စဉ်လိုအပ်တဲ့ ကိန်းဂဏန်းတွေကို ရှင်းရှင်းလင်းလင်း တွက်ချက်နိုင်ဖို့။",money:"ငွေကြေးနှင့် ရောင်း၊ဝယ်",mostUsed:"နေ့စဉ်အတွက် အဓိကကိရိယာများ",converter:"ငွေလဲတွက်စက်",converterDesc:"ကိုယ်ပိုင်ငွေလဲနှုန်းနဲ့ တွက်ရန်",weight:"အလေးချိန်တွက်စက်",weightDesc:"ချိန်ထားတဲ့ အလေးချိန်နဲ့ ဈေးတွက်ရန်",trade:"ရောင်း၊ဝယ်",tradeDesc:"အမြတ်၊ အရှုံး ခန့်မှန်းရန်",personal:"ကိုယ်ရေးနှင့် ရက်စွဲများ",age:"အသက်တွက်စက်",ageDesc:"နှစ်၊ လ၊ ရက်ဖြင့် တွက်ရန်",calendar:"ပြက္ခဒိန်နှင့် ရက်စွဲများ",calendarDesc:"ရက်စွဲများကို ကြည့်ရှုတွက်ချက်ရန်",time:"အချိန်",datetime:"နာရီ",datetimeDesc:"သင့်ဒေသစံတော်ချိန်နှင့် ရက်စွဲ",support:"မှတ်တမ်းနှင့် ကိုးကားချက်များ",history:"နှုန်းထားမှတ်တမ်း",historyDesc:"ဒီစက်ထဲမှာ သိမ်းထားသော နှုန်းထားများ",market:"ဈေးကွက်ရင်းမြစ်များ",marketDesc:"ပြင်ပရင်းမြစ်များကို ကြည့်ရန်",previewNote:"ဒီဇိုင်းနမူနာသာ ဖြစ်ပါတယ်။ လက်ရှိ App နဲ့ မချိတ်ဆက်ထားပါ။",navHome:"ပင်မ",navConvert:"ငွေလဲ",navWeight:"အလေးချိန်",navHistory:"မှတ်တမ်း",navSettings:"ဆက်တင်",notConnected:"ဒီနမူနာက လက်ရှိကိရိယာကို မဖွင့်နိုင်သေးပါ။"},
hi:{brandNote:"रोज़मर्रा के उपयोगी उपकरण",languageLabel:"भाषा",eyebrow:"आपकी जगह",title:"आप क्या गणना करना चाहेंगे?",subtitle:"आपके दिन के ज़रूरी हिसाब के लिए एक स्पष्ट जगह।",money:"पैसा और खरीद-बिक्री",mostUsed:"रोज़मर्रा के ज़रूरी काम",converter:"मुद्रा परिवर्तक",converterDesc:"अपनी विनिमय दर का उपयोग करें",weight:"वज़न कैलकुलेटर",weightDesc:"मापे गए वज़न से मूल्य निकालें",trade:"खरीद और बिक्री",tradeDesc:"लाभ या हानि का अनुमान",personal:"व्यक्तिगत और तारीखें",age:"आयु कैलकुलेटर",ageDesc:"वर्ष, महीने और दिन",calendar:"कैलेंडर और तारीखें",calendarDesc:"तारीखें देखें और गणना करें",time:"समय",datetime:"घड़ी",datetimeDesc:"आपका स्थानीय समय और तारीख",support:"रिकॉर्ड और संदर्भ",history:"दर का इतिहास",historyDesc:"इस डिवाइस पर सहेजी गई दरें",market:"बाज़ार संदर्भ",marketDesc:"बाहरी स्रोत देखें",previewNote:"यह केवल डिज़ाइन पूर्वावलोकन है। उपकरण लाइव ऐप से जुड़े नहीं हैं।",navHome:"होम",navConvert:"बदलें",navWeight:"वज़न",navHistory:"इतिहास",navSettings:"सेटिंग",notConnected:"यह पूर्वावलोकन अभी लाइव उपकरण नहीं खोलता।"}
};
const language=document.querySelector("#language");
const message=document.querySelector("#preview-message");
let messageTimer;
function applyLanguage(code){
 const words=copy[code]||copy.en;
 document.documentElement.lang=code;
 document.querySelectorAll("[data-copy]").forEach(node=>{const value=words[node.dataset.copy];if(value)node.textContent=value});
 language.value=code;
 language.setAttribute("aria-label",words.languageLabel);
 document.querySelector(".tab-bar").setAttribute("aria-label",code==="my"?"ပင်မ လမ်းညွှန်":code==="hi"?"मुख्य नेविगेशन":"Main navigation");
}
function showMessage(){
 const words=copy[document.documentElement.lang]||copy.en;
 message.textContent=words.notConnected;
 message.hidden=false;
 clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>{message.hidden=true},2400);
}
language.addEventListener("change",event=>applyLanguage(event.target.value));
document.querySelectorAll("[data-tool]").forEach(button=>button.addEventListener("click",showMessage));
document.querySelectorAll("[data-tab]").forEach(button=>button.addEventListener("click",()=>{
 if(button.dataset.tab==="home"){
  document.querySelectorAll("[data-tab]").forEach(tab=>{const active=tab===button;tab.classList.toggle("is-active",active);if(active)tab.setAttribute("aria-current","page");else tab.removeAttribute("aria-current")});
  window.scrollTo({top:0,behavior:"auto"});
 }else showMessage();
}));
applyLanguage("en");
