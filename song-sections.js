/* Bachata song sections — independent of BPM, squares and appendices.
   Markers are zero-based global beat indices, including appendix beats. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BachataSongSections=api;})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const TYPES=Object.freeze({intro:'Intro',derecho:'Derecho',majao:'Majao',mambo:'Mambo',outro:'Outro'});
 function normalize(input){
  if(!Array.isArray(input))return [];
  const entries=new Map();
  for(const marker of input){
   const startBeat=Number(marker?.startBeat),type=marker?.type;
   if(!Number.isInteger(startBeat)||startBeat<0||!Object.hasOwn(TYPES,type))continue;
   entries.set(startBeat,{startBeat,type});
  }
  return [...entries.values()].sort((a,b)=>a.startBeat-b.startBeat);
 }
 function at(markers,beat){
  if(!Number.isFinite(beat)||beat<0)return null;
  const list=normalize(markers);let result=null;
  for(const marker of list){if(marker.startBeat>beat)break;result=marker;}
  return result;
 }
 function put(markers,startBeat,type){
  if(!Number.isInteger(startBeat)||startBeat<0||!Object.hasOwn(TYPES,type))return normalize(markers);
  return normalize([...normalize(markers).filter(m=>m.startBeat!==startBeat),{startBeat,type}]);
 }
 function remove(markers,startBeat){return normalize(markers).filter(m=>m.startBeat!==startBeat)}
 function label(type){return TYPES[type]||'Не размечено'}
 return {TYPES,normalize,at,put,remove,label};
});
