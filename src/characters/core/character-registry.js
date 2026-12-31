(function(root,factory){const core=typeof module==="object"&&module.exports?require("./character-contract.js"):root.ORBITCharacterCore;const api=factory(core);if(typeof module==="object"&&module.exports)module.exports=api;root.ORBITCharacterRegistryCore=api;if(root.ORBITCharacterProfiles)root.ORBITCharacterRegistry=api.createRegistry(Object.values(root.ORBITCharacterProfiles));})(typeof globalThis!=="undefined"?globalThis:this,function(core){
 "use strict";
 function createRegistry(profiles){
  if(!Array.isArray(profiles)||profiles.length===0)throw new TypeError("At least one character profile is required");
  const entries=new Map();
  for(const source of profiles){
   if(!source||typeof source!=="object")throw new TypeError("Invalid character profile");
   // Rebuild through the shared contract so the registry owns a frozen snapshot.
   const profile=core.defineCharacter(source);
   if(entries.has(profile.id))throw new Error("Duplicate character id: "+profile.id);
   entries.set(profile.id,profile);
  }
  return Object.freeze({get(id){return entries.get(id)||null;},list(){return Object.freeze([...entries.values()]);},has(id){return entries.has(id);}});
 }
 return Object.freeze({createRegistry});
});