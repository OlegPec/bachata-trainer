/* Bachata Trainer v1.8 — instrument patterns.
 * hits = note attacks; sustain = lingering sound; other counts in a marked range = silence.
 * A range of N beats repeats the same 8-count pattern every eight beats.
 * A 4-beat range is also supported for appendix fragments.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.BachataInstrumentPatterns=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const KEYS=['bass','bongo','guira','other','vocals','guitar','piano'];
 const MAX_BEATS=100000;
 function validNumbers(list,max){
  return [...new Set((Array.isArray(list)?list:[]).map(Number)
   .filter(n=>Number.isInteger(n)&&n>=1&&n<=max))].sort((a,b)=>a-b);
 }
 function validDuration(beats){
  // Allow 4-beat appendix windows and normal multiples of eight.
  // Multiples of four also occur when a user overrides part of a range.
  return Number.isInteger(beats)&&beats>=4&&beats<=MAX_BEATS&&beats%4===0;
 }
 function normalize(input){
  const result={};if(!input||typeof input!=='object'||Array.isArray(input))return result;
  for(const key of KEYS){
   if(!Array.isArray(input[key]))continue;
   const rows=new Map();
   for(const v of input[key]){
    const startBeat=Number(v?.startBeat),beats=Number(v?.beats);
    if(!Number.isInteger(startBeat)||startBeat<0||!validDuration(beats)||!Array.isArray(v.hits))continue;
    const max=Math.min(8,beats),hits=validNumbers(v.hits,max);
    const sustain=validNumbers(v.sustain,max).filter(n=>!hits.includes(n));
    const row={startBeat,beats,hits};if(sustain.length)row.sustain=sustain;
    rows.set(startBeat,row);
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
 function rotated(list,shift,max){
  return validNumbers((list||[]).map(x=>(x-1-shift%8+16)%8+1),max);
 }
 function view(row,startBeat){
  const shift=startBeat-row.startBeat,remaining=row.startBeat+row.beats-startBeat;
  if(shift<0||remaining<=0)return null;
  const max=Math.min(8,remaining);
  return {startBeat,beats:max,hits:rotated(row.hits,shift,max),
   sustain:rotated(row.sustain,shift,max),rangeStartBeat:row.startBeat,rangeBeats:row.beats};
 }
 function find(data,key,startBeat){
  const rows=data?.[key];if(!Array.isArray(rows)||!Number.isInteger(startBeat))return null;
  // Latest starting interval wins when manually authored ranges overlap.
  let selected=null;
  for(const row of rows){
   if(row.startBeat<=startBeat&&startBeat<row.startBeat+row.beats &&
      (!selected||row.startBeat>=selected.startBeat)) selected=row;
  }
  return selected?view(selected,startBeat):null;
 }
 function slice(row,start,end){
  const beats=end-start;if(beats<=0)return null;
  const max=Math.min(8,beats),shift=start-row.startBeat;
  const hits=rotated(row.hits,shift,max),sustain=rotated(row.sustain,shift,max)
    .filter(n=>!hits.includes(n));
  return {startBeat:start,beats,hits,...(sustain.length?{sustain}:{})};
 }
 function cut(rows,start,end){
  const result=[];
  for(const row of rows){
   const a=row.startBeat,b=a+row.beats;
   if(b<=start||a>=end){result.push(row);continue;}
   if(a<start)result.push(slice(row,a,start));
   if(b>end)result.push(slice(row,end,b));
  }
  return result;
 }
 function put(data,key,startBeat,beats,hits,sustain=[]){
  if(!KEYS.includes(key)||!Number.isInteger(startBeat)||startBeat<0||!validDuration(beats))return normalize(data);
  const clone=normalize(data),max=Math.min(8,beats),hh=validNumbers(hits,max),
   ss=validNumbers(sustain,max).filter(n=>!hh.includes(n));
  const row={startBeat,beats,hits:hh};if(ss.length)row.sustain=ss;
  const rest=cut(clone[key]||[],startBeat,startBeat+beats);
  rest.push(row);rest.sort((a,b)=>a.startBeat-b.startBeat);
  clone[key]=rest;return clone;
 }
 function remove(data,key,startBeat,beats=8){
  const clone=normalize(data);
  if(!KEYS.includes(key)||!clone[key]||!Number.isInteger(startBeat)||startBeat<0||!validDuration(beats))return clone;
  const current=find(clone,key,startBeat);
  if(!current)return clone;
  clone[key]=cut(clone[key],startBeat,startBeat+beats);
  if(!clone[key].length)delete clone[key];return clone;
 }
 function equivalent(a,b){
  const eq=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
  return eq(a.hits,b.hits)&&eq(a.sustain||[],b.sustain||[]);
 }
 function compact(data,onlyKey=null){
  const clone=normalize(data);
  for(const key of Object.keys(clone)){
   if(onlyKey&&key!==onlyKey)continue;
   const sorted=clone[key].slice().sort((a,b)=>a.startBeat-b.startBeat),merged=[];
   for(const row of sorted){
    const prev=merged[merged.length-1];
    // Only combine complete 8-count periods: a partial final phrase can be different.
    if(prev&&prev.beats%8===0&&row.beats%8===0&&
       prev.startBeat+prev.beats===row.startBeat&&equivalent(prev,row)){
      prev.beats+=row.beats;
    }else merged.push({...row,hits:row.hits.slice(),...(row.sustain?{sustain:row.sustain.slice()}:{})});
   }
   clone[key]=merged;
  }
  return clone;
 }
 function stateFor(data,key,position){const w=windowAt(position);return w?find(data,key,w.startBeat):null;}
 function stateAt(row,beat){
  if(!row)return 'unmarked';
  if(row.hits.includes(beat))return 'attack';
  if((row.sustain||[]).includes(beat))return 'sustain';
  return 'silence';
 }
 return {KEYS,normalize,windowAt,find,put,remove,compact,stateFor,stateAt};
});
