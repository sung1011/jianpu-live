#!/usr/bin/env node
// ============================================================================
// Automated Song Score Validator
// Verifies every song registered in songs/index.js:
//   - Every bar's beat duration matches timeSignature.beats exactly
//   - Both v1/v2 branches of split bars sum accurately
//   - All slur/tie indices and mode bar ranges point to valid bars/notes
//   - Compiled timeline produces valid steps & sound events
// ============================================================================

import { SONG_CATALOG } from '../songs/index.js';
import { compileSongTimeline, indexSongBars } from '../js/engine/music-theory.js';

let errors = 0;

function fail(msg) {
  console.error(`  [FAIL] ${msg}`);
  errors++;
}

for (const meta of SONG_CATALOG) {
  console.log(`Validating song "${meta.id}" (${meta.title})...`);
  const mod = await meta.loader();
  const song = mod.default;

  if (song.id !== meta.id) fail(`id mismatch: catalog="${meta.id}" vs module="${song.id}"`);
  const expectedBeats = song.timeSignature?.beats;
  if (!expectedBeats || expectedBeats <= 0) fail(`invalid timeSignature.beats`);

  const { barMap, totalBars } = indexSongBars(song);
  if (meta.measures && totalBars !== meta.measures) {
    fail(`measures mismatch: catalog=${meta.measures} vs actual=${totalBars}`);
  }

  song.lines.forEach((line, lIdx) => {
    line.bars.forEach((bar) => {
      if (bar.split) {
        for (const br of ['v1', 'v2']) {
          const sum = bar.split[br].reduce((s, n) => s + n.d, 0);
          if (Math.abs(sum - expectedBeats) > 1e-6) {
            fail(`Line ${lIdx + 1} Bar ${bar.id} (${br}): beats=${sum}, expected=${expectedBeats}`);
          }
        }
      } else if (bar.splitBeat1) {
        const tailSum = bar.tailNotes.reduce((s, n) => s + n.d, 0);
        for (const br of ['v1', 'v2']) {
          const headSum = bar.splitBeat1[br].reduce((s, n) => s + n.d, 0);
          if (Math.abs(headSum + tailSum - expectedBeats) > 1e-6) {
            fail(`Line ${lIdx + 1} Bar ${bar.id} (${br}): beats=${headSum + tailSum}, expected=${expectedBeats}`);
          }
        }
      } else {
        const sum = bar.notes.reduce((s, n) => s + n.d, 0);
        if (Math.abs(sum - expectedBeats) > 1e-6) {
          fail(`Line ${lIdx + 1} Bar ${bar.id}: beats=${sum}, expected=${expectedBeats}`);
        }
        (bar.slurs || []).forEach(([i0, i1]) => {
          if (i0 < 0 || i1 >= bar.notes.length || i0 >= i1) {
            fail(`Line ${lIdx + 1} Bar ${bar.id}: invalid slur [${i0}, ${i1}]`);
          }
        });
      }
    });
  });

  // Validate all playback structure modes compile cleanly
  for (const mode of song.modes) {
    const tl = compileSongTimeline(song, mode.id, 0);
    if (!tl.steps.length || !tl.soundEvents.length) {
      fail(`Mode "${mode.id}" compiled to empty timeline`);
    }
    console.log(`  [OK] mode="${mode.id}" -> ${tl.totalBars} bars, ${tl.totalBeats} beats, ${tl.soundEvents.length} notes`);
  }
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
}
console.log(`\nAll ${SONG_CATALOG.length} song(s) validated cleanly!`);
