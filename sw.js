const BUILD_ID="__ORBIT_BUILD_ID__";
const CACHE="orbit-currency-desk-"+BUILD_ID;
const CORE_SHELL=["./","./index.html","./styles.css","./src/onboarding.js","./src/app.js","./src/platform/browser/service-worker.mjs","./src/features/currency/calculation.mjs","./src/features/currency/ui.mjs","./src/features/weight/calculation.mjs","./src/features/weight/ui.mjs","./src/features/history/ui.mjs","./src/features/trade/calculation.mjs","./src/features/trade/ui.mjs","./src/features/age/calculation.mjs","./src/features/age/ui.mjs","./src/features/datetime/ui.mjs","./src/core/local-date.mjs","./src/features/calendar/date-math.mjs","./src/features/calendar/ui.mjs","./src/core/format.mjs","./src/core/storage.mjs","./src/i18n/catalog.mjs","./manifest.webmanifest","./icons/icon.svg"];
const APP_SCOPE=new URL(self.registration.scope);
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE_SHELL);
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(key=>key.startsWith("orbit-currency-desk-")&&key!==CACHE).map(key=>caches.delete(key))
 )).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==APP_SCOPE.origin||!url.pathname.startsWith(APP_SCOPE.pathname))return;
 event.respondWith((async()=>{
  try{
   // Bypass the browser HTTP cache so online visits receive the newest deployed file.
   const response=await fetch(request,{cache:"no-store"});
   if(response.ok&&response.type==="basic"){
    const cache=await caches.open(CACHE);
    await cache.put(request,response.clone());
   }
   return response;
  }catch(error){
   const cached=await caches.match(request);
   if(cached)return cached;
   if(request.mode==="navigate"){
    const shell=await caches.match("./index.html");
    if(shell)return shell;
   }
   return new Response("Offline: this resource is not available on this device.",{
    status:503,statusText:"Service Unavailable",headers:{"Content-Type":"text/plain;charset=utf-8"}
   });
  }
 })());
});
