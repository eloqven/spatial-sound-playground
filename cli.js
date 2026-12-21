#!/usr/bin/env node
/* CLI for the Spatial Sound engine.
   usage: node cli.js <song.json>        validate + summarize a song
          node cli.js --voices           list available voices */
const fs = require('fs');
const path = require('path');
const Engine = require('./engine.js');

const arg = process.argv[2];

if (!arg || arg === '--voices') {
  console.log('voices:', Engine.VOICES.join(', '));
  if (arg === '--voices') process.exit(0);
  console.log('usage: node cli.js <song.json>');
  process.exit(arg ? 0 : 1);
}

const file = path.resolve(arg);
let song;
try {
  song = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (err) {
  console.error('cannot read song:', err.message);
  process.exit(1);
}

const flat = Engine.flattenSong(song, 8);
console.log(`song:     ${flat.name}`);
console.log(`bpm:      ${song.bpm || 60}`);
console.log(`tracks:   ${(song.tracks || []).length}`);
console.log(`notes:    ${flat.events.length}`);
console.log(`duration: ${flat.duration.toFixed(1)}s`);
console.log('');
(song.tracks || []).forEach((tr, i) => {
  const bad = (tr.notes || []).filter(n => Engine.noteToMidi(n[0]) == null).length;
  console.log(`  orb ${((tr.orb ?? i) % 8) + 1}  [${(tr.role || 'track').padEnd(9)}] voice=${(tr.voice || 'piano').padEnd(8)} notes=${(tr.notes || []).length}${bad ? `  (${bad} unreadable)` : ''}`);
});
console.log('');
console.log('ok - load this file in the playground via "Song JSON"');
