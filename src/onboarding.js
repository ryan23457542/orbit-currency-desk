/* Independent onboarding bridge: language selection must work even if the main app script has a later runtime error. */
window.orbitPickLanguage=function(code){
  if(!["en","my","hi"].includes(code))return false;
  try{localStorage.setItem("orbit-language",code);localStorage.setItem("orbit-onboarded","1")}catch(error){console.warn("ORBIT could not save language preference",error)}
  document.documentElement.lang=code;
  const onboarding=document.getElementById("onboarding");
  const shell=document.getElementById("appShell");
  const nav=document.getElementById("appNav");
  if(onboarding){onboarding.style.display="none";onboarding.setAttribute("aria-hidden","true")}
  if(shell)shell.classList.add("ready");
  if(nav)nav.classList.add("ready");
  document.querySelectorAll(".screen").forEach(screen=>screen.classList.remove("active"));
  const home=document.getElementById("screen-home");
  if(home)home.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(item=>item.classList.toggle("active",item.dataset.go==="home"));
  try{if(typeof window.chooseLanguage==="function")window.chooseLanguage(code,true)}catch(error){console.error("ORBIT language initialization fallback",error)}
  return true;
};
document.addEventListener("click",function(event){
  const button=event.target&&event.target.closest?event.target.closest("[data-language]"):null;
  if(!button)return;
  event.preventDefault();
  window.orbitPickLanguage(button.getAttribute("data-language"));
},true);

