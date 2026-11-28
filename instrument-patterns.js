/* Shared notation for instrument rhythm: one explicitly marked eighth at a time.
   beat indices are zero-based and global since track offset; hits are local counts 1..8 (1..4 in appendix). */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BachataInstrumentPatterns=api;})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const KEYS=['bass','bongo','guira','other','vocals','guitar','piano'];
 function normalize(input){
  const result={}; if(!input||typeof input!=='object'||Array.isArray(input))return result;
  for(const key of KEYS){
   if(!Array.isArray(input[key]))continue;
   const rows=new Map();
   for(const v of input[key]){
    const startBeat=Number(v?.startBeat),beats=Number(v?.beats);
    if(!Number.isInteger(startBeat)||startBeat<0||![4,8].includes(beats)||!Array.isArray(v.hits))continue;
    const hits=[...new Set(v.hits.map(Number).filter(x=>Number.isInteger(x)&&x>=1&&x<=beats))].sort((a,b)=>a-b);
    rows.set(startBeat,{startBeat,beats,hits});
   }
   if(rows.size)result[key]=[...rows.values()].sort((a,b)=>a.startBeat-b.startBeat);
  }
  return result;
 }
 function windowAt(position){
  if(!position||!Number.isInteger(position.beat)||!Number.isInteger(position.count))return null;
  const beats=position.appendix?4:8;
  return {startBeat:position.beat-(position.count-1),beats};
 }
 function find(data,key,startBeat){return (data?.[key]||[]).find(x=>x.startBeat===startBeat)||null}
 function put(data,key,startBeat,beats,hits){
  if(!KEYS.includes(key)||!Number.isInteger(startBeat)||startBeat<0||![4,8].includes(beats))return normalize(data);
  const clone=normalize(data);const arr=(clone[key]||[]).filter(x=>x.startBeat!==startBeat);
  const safe=[...new Set((hits||[]).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=beats))].sort((a,b)=>a-b);
  arr.push({startBeat,beats,hits:safe});arr.sort((a,b)=>a.startBeat-b.startBeat);clone[key]=arr;return clone;
 }
 function remove(data,key,startBeat){const clone=normalize(data);if(clone[key]){clone[key]=clone[key].filter(x=>x.startBeat!==startBeat);if(!clone[key].length)delete clone[key];}return clone}
 function stateFor(data,key,position){const w=windowAt(position);return w?find(data,key,w.startBeat):null;}
 return {KEYS,normalize,windowAt,find,put,remove,stateFor};
});
