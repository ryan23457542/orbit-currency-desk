(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;root.ORBITCharacterCore=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const STATES=Object.freeze(["idle","listening","thinking","explaining"]);
 const SPEAKERS=Object.freeze(["welcome","guide","help","success"]);
 function defineCharacter(input){
  if(!input||typeof input!=="object")throw new TypeError("Character profile must be an object");
  const {id,name,folder,assetPath,speaker,dialogueKey,presentationStates=STATES,defaultPresentationState="idle"}=input;
  if(!/^[a-z][a-z0-9-]*$/.test(id||""))throw new TypeError("Character id must be a stable lowercase identifier");
  if(typeof name!=="string"||!name.trim())throw new TypeError("Character name is required");
  if(typeof folder!=="string"||!folder.trim())throw new TypeError("Character asset folder is required");
  if(typeof assetPath!=="string"||!assetPath.startsWith("assets/characters/"+folder+"/")||assetPath.includes(".."))throw new TypeError("Character asset must stay inside its approved folder");
  if(!SPEAKERS.includes(speaker))throw new TypeError("Unsupported character speaker role");
  if(typeof dialogueKey!=="string"||!dialogueKey.trim())throw new TypeError("Character dialogue key is required");
  if(!Array.isArray(presentationStates)||presentationStates.length===0||presentationStates.some(state=>!STATES.includes(state)))throw new TypeError("Character presentation states are invalid");
  if(!presentationStates.includes(defaultPresentationState))throw new TypeError("Default presentation state must be supported");
  return Object.freeze({id,name,folder,assetPath,speaker,dialogueKey,presentationStates:Object.freeze([...new Set(presentationStates)]),defaultPresentationState});
 }
 return Object.freeze({defineCharacter,STATES,SPEAKERS});
});