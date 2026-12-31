(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root.ORBITCharacterRegistry)root.ORBITCharacterModules=api.createModuleRegistry(root.ORBITCharacterRegistry);})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const MODULE_TYPES=Object.freeze(["behavior","emotionalStates","animationMap","dialogue"]);
 function createModuleRegistry(characterRegistry){
  if(!characterRegistry||typeof characterRegistry.get!=="function")throw new TypeError("A character registry is required");
  const modules=new Map();
  for(const profile of characterRegistry.list())modules.set(profile.id,new Map());
  function requireCharacter(characterId){
   const slots=modules.get(characterId);
   if(!slots)throw new Error("Unknown character: "+characterId);
   return slots;
  }
  return Object.freeze({
   register(characterId,type,module){
    const slots=requireCharacter(characterId);
    if(!MODULE_TYPES.includes(type))throw new TypeError("Unsupported character module type: "+type);
    if(module===null||module===undefined||(typeof module!=="object"&&typeof module!=="function"))throw new TypeError("Character module must be an object or function");
    if(slots.has(type))throw new Error("Character module already registered: "+characterId+"/"+type);
    const value=typeof module==="function"||Object.isFrozen(module)?module:Object.freeze({...module});
    slots.set(type,value);
    return value;
   },
   get(characterId,type){
    const slots=requireCharacter(characterId);
    if(!MODULE_TYPES.includes(type))throw new TypeError("Unsupported character module type: "+type);
    return slots.get(type)||null;
   },
   list(characterId){
    const slots=requireCharacter(characterId);
    return Object.freeze(Object.fromEntries(slots));
   },
   has(characterId,type){
    const slots=requireCharacter(characterId);
    if(!MODULE_TYPES.includes(type))throw new TypeError("Unsupported character module type: "+type);
    return slots.has(type);
   },
   types(){return MODULE_TYPES;}
  });
 }
 return Object.freeze({createModuleRegistry,MODULE_TYPES});
});