const BUILD_ID="__ORBIT_BUILD_ID__";
const CACHE="orbit-currency-desk-"+BUILD_ID;
const CORE_SHELL=["./","./index.html","./styles.css","./manifest.webmanifest","./icons/icon.svg","./src/characters/core/character-contract.js","./src/characters/orbi/profile.js","./src/characters/milo/profile.js","./src/characters/tiko/profile.js","./src/characters/nora/profile.js","./src/characters/core/character-registry.js","./src/characters/core/character-module-registry.js","./src/adapters/browser/character-screen-adapter.js"];
const OPTIONAL_ASSETS=["./assets/characters/Orbi/Orbi.webp","./assets/characters/Milo/Milo.webp","./assets/characters/Nora/Nora.webp","./assets/characters/Tiko/Tiko.webp"];
const APP_SCOPE=new URL(self.registration.scope);
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Core files must be complete before activation; optional artwork must not block installation.
  await cache.addAll(CORE_SHELL);
  await Promise.allSettled(OPTIONAL_ASSETS.map(asset=>cache.add(asset)));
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
