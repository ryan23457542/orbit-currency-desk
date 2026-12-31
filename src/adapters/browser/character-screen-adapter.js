(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root.ORBITCharacterRegistry)root.ORBITCharacterBrowserAdapter=api.create(root.ORBITCharacterRegistry);})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const SCREENS=Object.freeze({
  home:{characterId:"orbi",dialogueKey:"characterHome"},
  converter:{characterId:"milo",dialogueKey:"characterConverter"},
  weight:{characterId:"milo",dialogueKey:"characterWeight"},
  trade:{characterId:"tiko",dialogueKey:"characterTrade"},
  success:{characterId:"nora",dialogueKey:"characterSuccess"},
  history:{characterId:"tiko",dialogueKey:"characterHistory"},
  market:{characterId:"tiko",dialogueKey:"characterMarket"},
  age:{characterId:"milo",dialogueKey:"characterAge"},
  datetime:{characterId:"tiko",dialogueKey:"characterDateTime"},
  calendar:{characterId:"milo",dialogueKey:"characterCalendar"},
  settings:{characterId:"tiko",dialogueKey:"characterSettings"}
 });
 function create(registry){
  if(!registry||typeof registry.get!=="function")throw new TypeError("A character registry is required");
  return Object.freeze({resolve(screen){
   const route=SCREENS[screen];if(!route)return null;
   const profile=registry.get(route.characterId);if(!profile)throw new Error("Missing registered character: "+route.characterId);
   return Object.freeze({profile,speaker:profile.speaker,dialogueKey:route.dialogueKey});
  },screens(){return SCREENS;}});
 }
 return Object.freeze({create,SCREENS});
});