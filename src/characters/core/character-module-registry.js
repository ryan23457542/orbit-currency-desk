(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root.ORBITCharacterRegistry)root.ORBITCharacterModules=api.createModuleRegistry(root.ORBITCharacterRegistry);})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const MODULE_TYPES=Object.freeze(["behavior","emotionalStates","animationMap","dialogue"]);
 function immutableSnapshot(value,seen=new WeakMap(),active=new WeakSet()){
  if(typeof value==="function")throw new TypeError("Character module data must not contain function values");
  if(value===null||typeof value!=="object")return value;
  if(active.has(value))throw new TypeError("Character module data must not contain circular references");
  if(seen.has(value))return seen.get(value);
  const prototype=Object.getPrototypeOf(value);
  if(!Array.isArray(value)&&prototype!==Object.prototype&&prototype!==null)throw new TypeError("Character module data must use plain objects and arrays");
  if(Reflect.ownKeys(value).some(key=>typeof key==="symbol"))throw new TypeError("Character module data must not contain symbol keys");
  const snapshot=Array.isArray(value)?[]:Object.create(prototype);
  seen.set(value,snapshot);
  active.add(value);
  for(const key of Reflect.ownKeys(value)){
   if(Array.isArray(value)&&key==="length")continue;
   const descriptor=Object.getOwnPropertyDescriptor(value,key);
   if(!descriptor||!("value" in descriptor))throw new TypeError("Character module data must not contain accessor properties");
   if(!descriptor.enumerable)throw new TypeError("Character module data must not contain non-enumerable properties");
   Object.defineProperty(snapshot,key,{value:immutableSnapshot(descriptor.value,seen,active),enumerable:true,writable:false,configurable:false});
  }
  if(Array.isArray(value))snapshot.length=value.length;
  active.delete(value);
  return Object.freeze(snapshot);
 }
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
    // Top-level functions are executable application code. Data modules are copied
    // into deeply immutable snapshots and cannot smuggle executable function values.
    const value=typeof module==="function"?module:immutableSnapshot(module);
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
