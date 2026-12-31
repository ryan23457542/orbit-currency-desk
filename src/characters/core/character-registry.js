(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;root.ORBITCharacterRegistryCore=api;if(root.ORBITCharacterProfiles)root.ORBITCharacterRegistry=api.createRegistry(Object.values(root.ORBITCharacterProfiles));})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 function createRegistry(profiles){
  if(!Array.isArray(profiles)||profiles.length===0)throw new TypeError("At least one character profile is required");
  const entries=new Map();
  for(const profile of profiles){
   if(!profile||typeof profile.id!=="string")throw new TypeError("Invalid character profile");
   if(entries.has(profile.id))throw new Error("Duplicate character id: "+profile.id);
   entries.set(profile.id,profile);
  }
  return Object.freeze({get(id){return entries.get(id)||null;},list(){return Object.freeze([...entries.values()]);},has(id){return entries.has(id);}});
 }
 return Object.freeze({createRegistry});
});