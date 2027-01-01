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

  const finalLine = song.lines[song.lines.length - 1];
  const finalBarId = finalLine?.bars?.[finalLine.bars.length - 1]?.id;

  song.lines.forEach((line, lIdx) => {
    const lineKeySet = new Set();
    line.bars.forEach((bar) => {
      if (bar.split) {
        for (const br of ['v1', 'v2']) {
          const sum = bar.split[br].reduce((s, n) => s + n.d, 0);
          if (Math.abs(sum - expectedBeats) > 1e-6) {
            fail(`Line ${lIdx + 1} Bar ${bar.id} (${br}): beats=${sum}, expected=${expectedBeats}`);
          }
          bar.split[br].forEach((_, idx) => lineKeySet.add(`${bar.id}_${br}_${idx}`));
        }
      } else if (bar.splitBeat1) {
        const tailSum = bar.tailNotes.reduce((s, n) => s + n.d, 0);
        bar.tailNotes.forEach((_, idx) => lineKeySet.add(`${bar.id}_tail_${idx}`));
        for (const br of ['v1', 'v2']) {
          const headSum = bar.splitBeat1[br].reduce((s, n) => s + n.d, 0);
          if (Math.abs(headSum + tailSum - expectedBeats) > 1e-6) {
            fail(`Line ${lIdx + 1} Bar ${bar.id} (${br}): beats=${headSum + tailSum}, expected=${expectedBeats}`);
          }
          bar.splitBeat1[br].forEach((_, idx) => lineKeySet.add(`${bar.id}_${br}_${idx}`));
        }
      } else {
        const sum = bar.notes.reduce((s, n) => s + n.d, 0);
        if (Math.abs(sum - expectedBeats) > 1e-6) {
          fail(`Line ${lIdx + 1} Bar ${bar.id}: beats=${sum}, expected=${expectedBeats}`);
        }
        bar.notes.forEach((_, idx) => lineKeySet.add(`${bar.id}_n_${idx}`));
        (bar.slurs || []).forEach(([i0, i1]) => {
          if (i0 < 0 || i1 >= bar.notes.length || i0 >= i1) {
            fail(`Line ${lIdx + 1} Bar ${bar.id}: invalid slur [${i0}, ${i1}]`);
          }
        });
      }
      if (Array.isArray(bar.accompNotes) && bar.accompNotes.length > 0) {
        const aSum = bar.accompNotes.reduce((s, n) => s + n.d, 0);
        if (Math.abs(aSum - expectedBeats) > 1e-6) {
          fail(`Line ${lIdx + 1} Bar ${bar.id}: accompNotes beats=${aSum}, expected=${expectedBeats}`);
        }
      }
      if (Array.isArray(bar.leftNotes) && bar.leftNotes.length > 0) {
        const lSum = bar.leftNotes.reduce((s, n) => s + n.d, 0);
        if (Math.abs(lSum - expectedBeats) > 1e-6) {
          fail(`Line ${lIdx + 1} Bar ${bar.id}: leftNotes beats=${lSum}, expected=${expectedBeats}`);
        }
      }
    });
    (line.crossSlurs || []).forEach((cs) => {
      const k1 = `${cs.fromBar}_${cs.fromKey}`;
      const k2 = `${cs.toBar}_${cs.toKey}`;
      if (!lineKeySet.has(k1) || !lineKeySet.has(k2)) {
        fail(`Line ${lIdx + 1}: invalid crossSlur ${k1} -> ${k2}`);
      }
    });
  });

  // Validate all playback structure modes compile cleanly
  song.modes.forEach((mode, mIdx) => {
    const tl = compileSongTimeline(song, mode.id, 0);
    if (!tl.steps.length || !tl.soundEvents.length) {
      fail(`Mode "${mode.id}" compiled to empty timeline`);
      return;
    }
    const lastStep = tl.steps[tl.steps.length - 1];
    if (mIdx === 0) {
      const visitedBars = new Set(tl.barBeats.map((b) => b.barId));
      if (visitedBars.size !== totalBars) {
        fail(`Default mode "${mode.id}" only covers ${visitedBars.size}/${totalBars} bars`);
      }
      if (lastStep.barId !== finalBarId) {
        fail(`Default mode "${mode.id}" ends on Bar ${lastStep.barId} (Line ${lastStep.lineIdx + 1}), expected final Bar ${finalBarId} (Line ${song.lines.length})`);
      }
      if (meta.durationLabel) {
        const match = meta.durationLabel.match(/(\d+):(\d{2})/);
        if (match) {
          const labelSec = Number(match[1]) * 60 + Number(match[2]);
          const actualSec = Math.round((tl.totalBeats * 60) / (song.defaultBpm || 60));
          if (Math.abs(labelSec - actualSec) > 3) {
            fail(`Catalog durationLabel="${meta.durationLabel}" (${labelSec}s) differs from default mode duration ${actualSec}s`);
          }
        }
      }
    }
    console.log(`  [OK] mode="${mode.id}" -> ${tl.totalBars} bars, ${tl.totalBeats} beats, ${tl.soundEvents.length} notes, ends Line ${lastStep.lineIdx + 1} Bar ${lastStep.barId}`);
  });
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
}
console.log(`\nAll ${SONG_CATALOG.length} song(s) validated cleanly!`);
