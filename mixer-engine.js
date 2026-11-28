/* Bachata Trainer v1.2 — Web Audio on GitHub Pages, HTMLAudioElement on file://. */
(function(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BachataMixerEngine = api;
})(typeof window !== 'undefined' ? window : null, function() {
  'use strict';
  const STEMS = [
    {key:'bass', label:'Бас', symbol:'🎸', color:'#5be0bb'},
    {key:'bongo', label:'Бонго', symbol:'🥁', color:'#fdad75'},
    {key:'guira', label:'Гуира', symbol:'✧', color:'#f4d57d'},
    {key:'other', label:'Остальные инструменты', symbol:'🎼', color:'#b39afa'},
    {key:'vocals', label:'Вокал', symbol:'🎤', color:'#ff91aa'},
    {key:'guitar', label:'Гитара', symbol:'🎸', color:'#a0c8ff'},
    {key:'piano', label:'Пианино', symbol:'🎹', color:'#a8d7ef'}
  ];
  function activeStems(track, variant='short') {
    const group = variant==='full' ? track?.stems_full : track?.stems;
    if (!group || typeof group!=='object' || Array.isArray(group))return [];
    return STEMS.filter(s=>typeof group[s.key]==='string'&&group[s.key].trim())
      .map(s=>({...s, file:group[s.key].trim()}));
  }
  function countPosition(track, t, settings) {
    const bpm=Number(settings?.bpm??track?.bpm), offset=Number(settings?.offset??track?.offset);
    if(!Number.isFinite(bpm)||bpm<=0||!Number.isFinite(offset)||t<offset)return null;
    const beat=Math.floor((t-offset)*bpm/60+1e-8);
    let remain=beat, square=1;
    const segments=Array.isArray(settings?.segments)?settings.segments:(Array.isArray(track?.segments)?track.segments:[]);
    for (const s of segments) {
      if(!s||!['normal','appendix'].includes(s.type)||!Number.isInteger(s.beats)||s.beats<=0)continue;
      if(remain<s.beats){
        if(s.type==='appendix')return {appendix:true,count:remain%4+1,beat};
        return {appendix:false,count:remain%8+1,beat,square:square+Math.floor(remain/32),eighth:Math.floor(remain%32/8)+1,eighthCount:Math.ceil(Math.min(s.beats-Math.floor(remain/32)*32,32)/8)};
      }
      remain-=s.beats;
      if(s.type==='normal')square+=Math.ceil(s.beats/32);
    }
    return {appendix:false,count:remain%8+1,beat,square:square+Math.floor(remain/32),eighth:Math.floor(remain%32/8)+1,eighthCount:4};
  }
  class Mixer {
    constructor(contextFactory) {
      this.contextFactory=contextFactory||(()=>new (window.AudioContext||window.webkitAudioContext)());
      this.ctx=null;this.master=null;this.buffers=new Map();this.gains=new Map();this.sources=[];
      this.levels={};this.muted=new Set();this.solo=new Set();this.duration=0;
      this.pausedAt=0;this.startedAt=0;this.startPosition=0;this.playing=false;this.generation=0;
    }
    context() {
      if(!this.ctx){this.ctx=this.contextFactory();this.master=this.ctx.createGain();this.master.gain.value=.65;this.master.connect(this.ctx.destination)}
      return this.ctx;
    }
    async load(stems, reader, progress) {
      this.pause();this.generation++;const generation=this.generation;
      this.buffers.clear();this.gains.clear();this.solo.clear();this.muted.clear();this.levels={};this.pausedAt=0;
      const entries=Object.entries(stems);if(!entries.length)throw Error('Для этой песни ещё не добавлены дорожки.');
      const ctx=this.context();
      let complete=0;
      await Promise.all(entries.map(async ([key,file])=>{
        const bytes=await reader(file,key);
        const buffer=await ctx.decodeAudioData(bytes.slice(0));
        if(this.generation!==generation) return;
        this.buffers.set(key,buffer);
        complete++;if(progress)progress(complete,entries.length);
      }));
      if(this.generation!==generation)return false;
      this.duration=Math.min(...[...this.buffers.values()].map(b=>b.duration));
      for(const key of this.buffers.keys()){
        const node=ctx.createGain();node.connect(this.master);this.gains.set(key,node);this.levels[key]=.85;
      }
      this.updateGains();return true;
    }
    currentTime() {
      if(!this.playing)return this.pausedAt;
      return Math.min(this.duration,Math.max(0,this.startPosition+(this.ctx.currentTime-this.startedAt)));
    }
    async play() {
      if(this.playing||!this.buffers.size)return;
      const ctx=this.context();await ctx.resume();
      if(this.pausedAt>=this.duration-.01)this.pausedAt=0;
      this.startPosition=this.pausedAt;
      this.startedAt=ctx.currentTime+.035;
      for(const [key,buffer] of this.buffers){
        const source=ctx.createBufferSource();source.buffer=buffer;source.connect(this.gains.get(key));
        source.start(this.startedAt,this.startPosition);this.sources.push(source);
      }
      this.playing=true;
    }
    pause() {
      if(this.playing)this.pausedAt=this.currentTime();
      this.playing=false;
      for(const source of this.sources){try{source.stop()}catch(_){}try{source.disconnect()}catch(_){}}
      this.sources=[];
    }
    async seek(time) {
      const was=this.playing;this.pause();this.pausedAt=Math.max(0,Math.min(this.duration,Number(time)||0));
      if(was)await this.play();
    }
    setMaster(value){this.context();this.master.gain.setTargetAtTime(Math.max(0,Math.min(1,Number(value)||0)),this.ctx.currentTime,.015)}
    setLevel(key,value){this.levels[key]=Math.max(0,Math.min(1,Number(value)||0));this.updateGains()}
    toggleMute(key){this.muted.has(key)?this.muted.delete(key):this.muted.add(key);this.updateGains()}
    toggleSolo(key){this.solo.has(key)?this.solo.delete(key):this.solo.add(key);this.updateGains()}
    updateGains(){
      if(!this.ctx)return;
      for(const [key,gain] of this.gains){
        const enabled=!this.muted.has(key) && (!this.solo.size||this.solo.has(key));
        gain.gain.setTargetAtTime(enabled?(this.levels[key]??.85):0,this.ctx.currentTime,.015);
      }
    }
    close(){this.pause();this.buffers.clear();this.gains.clear();this.generation++;this.duration=0;this.pausedAt=0;}
  }

  // file:// cannot use fetch() for neighboring MP3 in normal browser security settings.
  // HTMLAudioElement can play file:// URLs directly. We synchronize each element
  // against the first one; hosted (HTTPS) sites keep sample-accurate Web Audio.
  class MediaMixer {
    constructor() {
      this.elements=new Map();this.levels={};this.muted=new Set();this.solo=new Set();
      this.masterLevel=.65;this.duration=0;this.pausedAt=0;this.playing=false;this.generation=0;
      this.lastSync=0;
    }
    async load(stems, urlForFile, progress) {
      this.close();const generation=this.generation;
      const entries=Object.entries(stems);if(!entries.length)throw Error('Для этой песни нет настроенных инструментов.');
      let complete=0;
      const created=[];
      try {
        await Promise.all(entries.map(async ([key,file])=>{
          const el=new Audio();el.preload='auto';el.volume=0;
          el.src=urlForFile(file,key);
          created.push(el);
          await new Promise((resolve,reject)=>{
            let finished=false;
            const tidy=()=>{el.removeEventListener('loadedmetadata',ok);el.removeEventListener('error',bad);clearTimeout(timeout)};
            const done=err=>{if(finished)return;finished=true;tidy();err?reject(err):resolve()};
            const ok=()=>done(null);
            const bad=()=>done(new Error('Не удалось открыть '+file+'. Проверь путь и название файла в tracks.js.'));
            const timeout=setTimeout(()=>done(new Error('Файл долго не загружается: '+file)),20000);
            el.addEventListener('loadedmetadata',ok);el.addEventListener('error',bad);
            el.load();
            if(el.readyState>=1)ok();
          });
          if(generation!==this.generation)return;
          if(!Number.isFinite(el.duration)||el.duration<=0)throw Error('Неизвестная длительность: '+file);
          this.elements.set(key,el);this.levels[key]=.85;
          complete++;progress?.(complete,entries.length);
        }));
        if(generation!==this.generation)return false;
        this.duration=Math.min(...[...this.elements.values()].map(el=>el.duration));
        this.updateGains();return true;
      } catch(err){created.forEach(el=>{el.pause();el.removeAttribute('src');el.load()});if(generation===this.generation)this.close();throw err}
    }
    currentTime(){const lead=this.elements.values().next().value;return lead?Math.min(this.duration,lead.currentTime):this.pausedAt}
    async play(){
      if(this.playing||!this.elements.size)return;
      if(this.currentTime()>=this.duration-.06)await this.seek(0);
      const pos=this.currentTime();const elements=[...this.elements.values()];
      for(const el of elements){if(Math.abs(el.currentTime-pos)>.03)el.currentTime=pos}
      try{
        const results=await Promise.allSettled(elements.map(el=>el.play()));
        const failure=results.find(r=>r.status==='rejected');
        if(failure)throw failure.reason;
        this.playing=true;
        this.lastSync=0;
      }catch(err){elements.forEach(el=>el.pause());this.playing=false;throw err}
    }
    pause(){for(const el of this.elements.values())el.pause();this.playing=false;this.pausedAt=this.currentTime()}
    async seek(time){const pos=Math.max(0,Math.min(this.duration-.01,Number(time)||0));for(const el of this.elements.values())el.currentTime=pos;this.pausedAt=pos}
    sync(){
      if(!this.playing)return;
      const arr=[...this.elements.values()];const lead=arr[0];if(!lead)return;
      const pos=lead.currentTime;
      if(pos-this.lastSync<.08 && pos<this.duration-.2)return;
      this.lastSync=pos;
      for(const follower of arr.slice(1)){
        if(Math.abs(follower.currentTime-pos)>.065 && pos<follower.duration-.1)follower.currentTime=pos;
      }
      if(lead.paused&&pos>=this.duration-.07)this.playing=false;
    }
    setMaster(value){this.masterLevel=Math.max(0,Math.min(1,Number(value)||0));this.updateGains()}
    setLevel(key,value){this.levels[key]=Math.max(0,Math.min(1,Number(value)||0));this.updateGains()}
    toggleMute(key){this.muted.has(key)?this.muted.delete(key):this.muted.add(key);this.updateGains()}
    toggleSolo(key){this.solo.has(key)?this.solo.delete(key):this.solo.add(key);this.updateGains()}
    updateGains(){
      for(const [key,el] of this.elements){
        const enabled=!this.muted.has(key)&&(!this.solo.size||this.solo.has(key));
        el.volume=enabled?Math.min(1,(this.levels[key]??.85)*this.masterLevel):0;
      }
    }
    close(){this.pause();this.generation++;for(const el of this.elements.values()){el.removeAttribute('src');el.load()};this.elements.clear();this.levels={};this.solo.clear();this.muted.clear();this.duration=0;this.pausedAt=0;this.playing=false}
  }
  return {STEMS,activeStems,countPosition,Mixer,MediaMixer};
});
