/* Bachata Trainer v1.4 — автономный загрузчик настроек песен.
   Работает из обычных <script> как на GitHub Pages, так и при открытии HTML с диска.
   Подключать только при начальной загрузке страницы, без defer/async. */
(function () {
  'use strict';
  if (!Array.isArray(window.BACHATA_TRACKS)) window.BACHATA_TRACKS = [];
  function folderName(input) {
    var f=String(input||'').replace(/\\/g,'/').replace(/^\/+|\/+$/g,'');
    if (!f || f==='.' || f==='..' || f.split('/').includes('..') || f.startsWith('audio/'))
      throw new Error('Папка песни должна быть относительной к audio/: '+f);
    return f;
  }
  function pathInSong(folder, input) {
    if (typeof input!=='string' || !input.trim()) return input;
    var f=input.trim().replace(/\\/g,'/').replace(/^\.\//,'').replace(/^audio\//i,'');
    // Не превращаем абсолютные адреса в относительные без согласия пользователя.
    if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(f) || f.split('/').includes('..'))
      throw new Error('Используй относительное имя MP3 без ../: '+f);
    if (f===folder || f.startsWith(folder+'/')) return f;
    return folder+'/'+f;
  }
  window.registerBachataSong = function (folder, data) {
    folder=folderName(folder);
    if (!data || typeof data!=='object' || Array.isArray(data)) throw new Error('Некорректная запись песни');
    if (!data.id || !data.title || !data.file) throw new Error('Нужны id, title, file');
    var t=Object.assign({},data);
    ['file','file_full','file_guitar','file_full_guitar'].forEach(function(key){
      if (typeof t[key]==='string' && t[key].trim()) t[key]=pathInSong(folder,t[key]);
    });
    ['stems','stems_full'].forEach(function(key){
      if (t[key] && typeof t[key]==='object' && !Array.isArray(t[key])) {
        var copy={}; Object.keys(t[key]).forEach(function(k){copy[k]=pathInSong(folder,t[key][k])}); t[key]=copy;
      }
    });
    // Служебное поле для экспорта в админке, не попадает в JSON.
    Object.defineProperty(t,'__songFolder',{value:folder,configurable:true,enumerable:false});
    var list=window.BACHATA_TRACKS;
    var i=list.findIndex(function(x){return x && x.id===t.id});
    if (i>=0) list[i]=t; else list.push(t);
    return t;
  };
  function encodePath(path) {
    return String(path).replace(/\\/g,'/').split('/').map(encodeURIComponent).join('/');
  }
  var files=Array.isArray(window.BACHATA_SONG_FILES)?window.BACHATA_SONG_FILES:[];
  // document.write здесь намеренно: все текущие страницы сразу после tracks.js
  // читают window.BACHATA_TRACKS синхронно. Вставленные обычные <script> выполняются
  // до кода страницы, в отличие от асинхронно добавленных скриптов.
  if (document.readyState!=='loading' && files.length) {
    console.error('song-loader.js должен подключаться как обычный script при загрузке страницы.');
    return;
  }
  for (var i=0;i<files.length;i++) {
    var file=String(files[i]||'').replace(/\\/g,'/').replace(/^\.\//,'');
    if (!file.startsWith('audio/') || !file.endsWith('.js') || file.split('/').includes('..')) {
      console.warn('Пропущен неверный путь конфигурации:',file); continue;
    }
    document.write('<script src="'+encodePath(file)+'"><'+'/script>');
  }
})();
