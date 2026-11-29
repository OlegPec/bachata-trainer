window.registerBachataSong('el_merengue', {
    id: 'el_merengue',
    title: 'DJ Tronky, Manny Rod — El Merengue (Bachata Version)',
    file: 'DJ Tronky, Manny Rod — El Merengue (Bachata Version) (90s).mp3',
    file_full: 'DJ Tronky, Manny Rod — El Merengue (Bachata Version).mp3',
    bpm: 124.1,
    offset: 0.12,
    ready: true,
    segments: [],
	accents: [
		{
		  startBeat: 92,
		  beats: 4
		}
	],
	sections: [
	  { startBeat: 0, type: 'derecho' },
	  { startBeat: 96, type: 'majao' },
	  { startBeat: 160, type: 'derecho' },
	  { startBeat: 192,  type: 'majao' },
	  { startBeat: 384, type: 'outro' }
	],
	stems: {
		bass: 'stems/Bass.mp3',
		bongo: 'stems/Bongo.mp3',
		guira: 'stems/Guira.mp3',
		other: 'stems/Other.mp3',
		vocals: 'stems/Vocals.mp3'
	},
	instrument_patterns: {
	  bass: [
      // Бас не вступил: первые два полных квадрата полностью размечены тишиной.
      { startBeat: 0, beats: 8, hits: [] },
      { startBeat: 8, beats: 8, hits: [] },
      { startBeat: 16, beats: 8, hits: [] },
      { startBeat: 24, beats: 8, hits: [] },
      { startBeat: 32, beats: 8, hits: [] },
      { startBeat: 40, beats: 8, hits: [] },
      { startBeat: 48, beats: 8, hits: [] },
      { startBeat: 56, beats: 8, hits: [] },
      // Третий квадрат, первые три восьмёрки: нота на 1, потом затухание.
      { startBeat: 64, beats: 8, hits: [1], sustain: [2,3,4,5,6,7,8] },
      { startBeat: 72, beats: 8, hits: [1], sustain: [2,3,4,5,6,7,8] },
      { startBeat: 80, beats: 8, hits: [1], sustain: [2,3,4,5,6,7,8] },
	  { startBeat: 88, beats: 8, hits: [1,5,7,8], sustain: [2,3,4] },
	  { startBeat: 96, beats: 288, hits: [1,2,3,4,5,6,7,8] },
	  { startBeat: 384, beats: 8, hits: [1] }
    ]
	}
});