/* Bachata Trainer — sections timeline, no server or fetch required.
   sections startBeat is a global zero-based beat index, including appendices. */
(function(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BachataSectionTimeline = api;
})(typeof window !== 'undefined' ? window : null, function() {
  'use strict';
  const NAMES = Object.freeze({intro:'Intro',derecho:'Derecho',majao:'Majao',mambo:'Mambo',outro:'Outro'});
  function clamp(n, low, high) { return Math.min(high, Math.max(low, n)); }
  function fmt(seconds) {
    const n = Math.floor(Math.max(0, seconds) || 0);
    return String(Math.floor(n / 60)).padStart(2,'0') + ':' + String(n % 60).padStart(2,'0');
  }
  function build(raw, duration, bpm, offset) {
    duration=Number(duration); bpm=Number(bpm); offset=Number(offset);
    if (!Number.isFinite(duration) || duration<=0) return {duration:0,parts:[],hasSections:false};
    const sections = new Map();
    if (Number.isFinite(bpm) && bpm > 0 && Number.isFinite(offset) && Array.isArray(raw)) {
      for (const marker of raw) {
        const beat=Number(marker?.startBeat), type=marker?.type;
        if(Number.isInteger(beat) && beat>=0 && Object.prototype.hasOwnProperty.call(NAMES,type)){
          sections.set(beat, {beat,type});
        }
      }
    }
    let markers = [...sections.values()].sort((a,b)=>a.beat-b.beat)
      .map(m=>({ ...m, start:m.beat===0 ? 0 : offset + m.beat*60/bpm }))
      .filter(m=>m.start<duration && m.start>=0);
    const parts=[], add=(type,start,end)=>{
      if(end-start<=.00001)return;
      parts.push({type,label:type?NAMES[type]:'Без разметки',start,end,
        percent:(end-start)*100/duration});
    };
    if(!markers.length) add(null,0,duration);
    else {
      if(markers[0].start>0) add(null,0,markers[0].start);
      for(let i=0;i<markers.length;i++) add(markers[i].type,markers[i].start,i+1<markers.length?markers[i+1].start:duration);
    }
    return {duration,parts,hasSections:markers.length>0};
  }
  function chooseSections(track, variant) {
    if(!track)return [];
    const key=variant==='full' || variant==='file_full' ? 'sections_full' :
      variant==='file_guitar'?'sections_guitar' :
      variant==='file_full_guitar'?'sections_full_guitar':'sections';
    return Array.isArray(track[key])?track[key]:track.sections;
  }
  function create(container) {
    if(!container) throw Error('Timeline container missing');
    container.classList.add('part-timeline');
    const head=document.createElement('div');head.className='part-timeline-head';
    const title=document.createElement('span');title.className='part-timeline-caption';title.textContent='СТРУКТУРА ПЕСНИ';
    const now=document.createElement('span');now.className='part-timeline-now';now.textContent='Части ещё не размечены';
    head.append(title,now);
    const rail=document.createElement('div');rail.className='part-timeline-rail';
    rail.setAttribute('aria-label','Шкала музыкальных частей');
    const pieces=document.createElement('div');pieces.className='part-timeline-pieces';
    const played=document.createElement('div');played.className='part-timeline-played';
    const needle=document.createElement('div');needle.className='part-timeline-needle';
    rail.append(pieces,played,needle);
    const bottom=document.createElement('div');bottom.className='part-timeline-bottom';
    const first=document.createElement('span');first.textContent='0:00';
    const detail=document.createElement('span');detail.className='part-timeline-detail';detail.textContent='Нет данных о секциях';
    const last=document.createElement('span');last.textContent='0:00';
    bottom.append(first,detail,last);
    container.replaceChildren(head,rail,bottom);
    let model={duration:0,parts:[],hasSections:false}, partNodes=[], lastActive=-2;
    function set(raw,duration,bpm,offset) {
      model=build(raw,duration,bpm,offset);partNodes=[];lastActive=-2;pieces.replaceChildren();
      last.textContent=fmt(model.duration);first.textContent='0:00';
      for(const p of model.parts){
        const part=document.createElement('div');part.className='part-timeline-item part-timeline-'+(p.type||'unknown');
        part.style.width=p.percent+'%';
        part.title=p.label+' · '+fmt(p.start)+'–'+fmt(p.end);
        const label=document.createElement('span');label.textContent=p.type?NAMES[p.type]:'?';
        part.append(label);pieces.append(part);partNodes.push(part);
      }
      rail.classList.toggle('part-timeline-empty',!model.hasSections);
      update(0);
    }
    function update(time){
      const sec=Number.isFinite(Number(time))?clamp(Number(time),0,model.duration):0;
      const ratio=model.duration?sec/model.duration:0;
      played.style.width=(ratio*100)+'%';needle.style.left=(ratio*100)+'%';
      let idx=model.parts.findIndex((p,i)=>sec>=p.start && (sec<p.end||i===model.parts.length-1));
      if(idx<0)idx=model.parts.length?0:-1;
      if(idx!==lastActive){
        if(lastActive>=0&&partNodes[lastActive])partNodes[lastActive].classList.remove('part-active');
        if(idx>=0&&partNodes[idx])partNodes[idx].classList.add('part-active');
        lastActive=idx;
        const part=model.parts[idx];
        now.textContent=part?.type ? 'Сейчас · '+part.label : 'Часть не размечена';
        detail.textContent=part?.type ? part.label+' · '+fmt(part.start)+'–'+fmt(part.end) : 'Не размечено';
      }
      rail.setAttribute('aria-label','Позиция '+fmt(sec)+' из '+fmt(model.duration)+'. '+(model.parts[idx]?.label||'Не размечено'));
    }
    set([],0,NaN,0);
    return {set,update,getModel:()=>model};
  }
  return {NAMES,build,chooseSections,create};
});
