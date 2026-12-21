/* SoundEngine - shared note/voice engine for the Spatial Sound Playground.
   Works in the browser (window.SoundEngine) and in Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SoundEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  const hzToRate = hz => 1 / hz;
  const rateToHz = rate => 1 / rate;

  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NOTE_RE = /^([A-Ga-g])([#b]?)(-?\d)$/;
  function noteToMidi(name) {
    if (typeof name === 'number') return name;
    const m = NOTE_RE.exec(String(name).trim());
    if (!m) return null;
    let pc = BASE[m[1].toUpperCase()];
    if (m[2] === '#') pc++;
    else if (m[2] === 'b') pc--;
    return (parseInt(m[3], 10) + 1) * 12 + pc;
  }

  /* additive helper: specs = [[mult, level, decayFactor], ...] */
  function partials(actx, dest, freq, t, dur, specs, type) {
    specs.forEach(([mult, level, decay]) => {
      const o = actx.createOscillator();
      o.type = type || 'sine';
      o.frequency.value = freq * mult;
      const g = actx.createGain();
      const end = t + Math.max(0.05, dur * decay);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, level), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(end + 0.05);
    });
  }

  function filteredSaws(actx, dest, freq, t, dur, count, detune, cutoff, attack) {
    const f = actx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    f.Q.value = 2;
    f.connect(dest);
    for (let i = 0; i < count; i++) {
      const o = actx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq * (1 + (i - (count - 1) / 2) * detune);
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.05, dur));
      o.connect(g); g.connect(f);
      o.start(t); o.stop(t + Math.max(attack + 0.1, dur) + 0.05);
    }
  }

  const VOICE_FNS = {
    piano: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .5, 1], [2, .25, .8], [3, .12, .6], [4, .06, .5], [5, .03, .4], [6, .02, .35]]),
    epiano: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .4, 1], [3.01, .1, .5], [5.02, .04, .3]]),
    organ: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .35, 1], [2, .18, 1], [3, .1, 1], [4, .06, 1]], 'sine'),
    harp: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .4, 1], [2, .15, .6], [3, .08, .4], [5, .04, .25]]),
    marimba: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .4, 1], [3.9, .08, .3], [9.2, .02, .15]]),
    glass: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .25, 1], [2.7, .1, .7], [4.1, .05, .5], [6.8, .02, .3]]),
    bass: (a, d, fr, t, du) => partials(a, d, fr, t, du, [[1, .5, 1], [2, .1, .6]]),
    chip: (a, d, fr, t, du) => {
      const o = a.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(fr * 1.02, t);
      o.frequency.exponentialRampToValueAtTime(fr, t + 0.05);
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, du));
      o.connect(g); g.connect(d);
      o.start(t); o.stop(t + Math.max(0.1, du) + 0.05);
    },
    pad: (a, d, fr, t, du) => filteredSaws(a, d, fr, t, du, 3, 0.004, 700, 0.4),
    strings: (a, d, fr, t, du) => filteredSaws(a, d, fr, t, du, 3, 0.006, 1800, 0.15),
  };

  function renderVoice(actx, dest, voice, freq, t, dur) {
    const fn = VOICE_FNS[voice] || VOICE_FNS.piano;
    fn(actx, dest, freq, t, Math.max(0.1, dur));
  }

  /* song format:
     { name, bpm, tracks: [ { role, voice, orb?, notes: [[noteName, beat, beats?], ...] } ] } */
  function flattenSong(song, orbCount) {
    const bpm = song.bpm || 60;
    const spb = 60 / bpm;
    const events = [];
    (song.tracks || []).forEach((tr, ti) => {
      (tr.notes || []).forEach(([note, beat, beats = 1]) => {
        const midi = noteToMidi(note);
        if (midi == null) return;
        events.push({
          t: beat * spb,
          midi,
          dur: beats * spb,
          orb: typeof tr.orb === 'number' ? tr.orb : ti % orbCount,
          voice: tr.voice || 'piano',
        });
      });
    });
    events.sort((a, b) => a.t - b.t);
    const duration = events.reduce((m, ev) => Math.max(m, ev.t + ev.dur), 0);
    return { events, duration, name: song.name || 'untitled' };
  }

  return {
    midiToFreq, noteToMidi, hzToRate, rateToHz,
    renderVoice, flattenSong,
    VOICES: Object.keys(VOICE_FNS),
  };
});
