// ============================================================================
// Music Theory, Pitch Mapping & Multi-Song Timeline Compiler
// ============================================================================

export const MAJOR_SEMITONES = {
  '1': 0,
  '2': 2,
  '3': 4,
  '4': 5,
  '5': 7,
  '6': 9,
  '7': 11,
};

export const SOLFEGE_NAME = {
  '1': 'Do',
  '2': 'Re',
  '3': 'Mi',
  '4': 'Fa',
  '5': 'Sol',
  '6': 'La',
  '7': 'Si',
};

export const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export function degreeToMidi(p, oct = 0, keyRootMidi = 60, acc = '') {
  if (!Object.prototype.hasOwnProperty.call(MAJOR_SEMITONES, p)) return null;
  let shift = 0;
  if (acc === '#' || acc === '♯') shift = 1;
  else if (acc === 'b' || acc === '♭') shift = -1;
  return keyRootMidi + MAJOR_SEMITONES[p] + oct * 12 + shift;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToName(midi) {
  const n = NOTE_NAMES[((midi % 12) + 12) % 12];
  const o = Math.floor(midi / 12) - 1;
  return n + o;
}

export function keyNameFromRoot(rootMidi) {
  return NOTE_NAMES[((rootMidi % 12) + 12) % 12];
}

export function expandBarRange(spec) {
  const out = [];
  if (Array.isArray(spec)) {
    for (const item of spec) {
      if (Array.isArray(item) && item.length === 2) {
        for (let b = item[0]; b <= item[1]; b++) out.push(b);
      } else if (typeof item === 'number') {
        out.push(item);
      }
    }
  }
  return out;
}

export function getBarNotesForBranch(bar, branch = 'v1') {
  if (bar.split) {
    const seq = bar.split[branch] || bar.split.v1;
    return seq.map((n, idx) => ({ ...n, domKey: `b${bar.id}_${branch}_${idx}`, branch }));
  }
  if (bar.splitBeat1) {
    const firstSeq = bar.splitBeat1[branch] || bar.splitBeat1.v1;
    const first = firstSeq.map((n, idx) => ({ ...n, domKey: `b${bar.id}_${branch}_${idx}`, branch }));
    const tail = bar.tailNotes.map((n, idx) => ({ ...n, domKey: `b${bar.id}_tail_${idx}`, branch: 'shared' }));
    return [...first, ...tail];
  }
  return bar.notes.map((n, idx) => ({ ...n, domKey: `b${bar.id}_n_${idx}`, branch: 'shared' }));
}

export function indexSongBars(song) {
  const barMap = new Map();
  let totalBars = 0;
  song.lines.forEach((line, lineIdx) => {
    line.bars.forEach((bar) => {
      barMap.set(bar.id, { line, lineIdx, bar });
      totalBars++;
    });
  });
  return { barMap, totalBars };
}

export function computeSongMidiRange(song, transposeSemitones = 0) {
  const baseRoot = song.baseRootMidi ?? 60;
  let minM = Infinity;
  let maxM = -Infinity;
  const keyOffsets = [...new Set((song.modes || []).flatMap((m) => m.sections.map((s) => s.keyOffset || 0)))];
  if (!keyOffsets.length) keyOffsets.push(0);

  const visitNotes = (notes) => {
    for (const n of notes || []) {
      if (n.p === '0' || n.p === '-') continue;
      for (const ko of keyOffsets) {
        const m = degreeToMidi(n.p, n.oct || 0, baseRoot + ko + transposeSemitones, n.acc || '');
        if (m !== null) {
          if (m < minM) minM = m;
          if (m > maxM) maxM = m;
        }
      }
    }
  };

  for (const line of song.lines || []) {
    for (const bar of line.bars || []) {
      if (bar.split) {
        visitNotes(bar.split.v1);
        visitNotes(bar.split.v2);
      } else if (bar.splitBeat1) {
        visitNotes(bar.splitBeat1.v1);
        visitNotes(bar.splitBeat1.v2);
        visitNotes(bar.tailNotes);
      } else {
        visitNotes(bar.notes);
      }
    }
  }

  if (!Number.isFinite(minM) || !Number.isFinite(maxM)) {
    return { minMidi: 57, maxMidi: 81 };
  }
  const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  let lo = Math.min(minM - 2, maxM - 24);
  let hi = Math.max(maxM + 2, lo + 24);
  while (isBlack(lo)) lo--;
  while (isBlack(hi)) hi++;
  return { minMidi: Math.max(36, lo), maxMidi: Math.min(96, hi) };
}

export function compileSongTimeline(song, modeId, transposeSemitones = 0) {
  const { barMap, totalBars } = indexSongBars(song);
  const mode = (song.modes || []).find((m) => m.id === modeId) || song.modes[0];
  const baseRoot = song.baseRootMidi ?? 60;
  const beatsPerBar = song.timeSignature?.beats || 2;

  const steps = [];
  const soundEvents = [];
  const accompEvents = [];
  const sections = [];
  const barBeats = [];
  let cursorBeat = 0;
  let lastSoundEvent = null;

  mode.sections.forEach((sec, secIdx) => {
    const secStart = cursorBeat;
    const branch = sec.branch || 'v1';
    const keyRootMidi = baseRoot + (sec.keyOffset || 0) + transposeSemitones;
    const keyLabel = `1=${keyNameFromRoot(keyRootMidi)}`;
    const barIds = expandBarRange(sec.bars);

    barIds.forEach((barId) => {
      const entry = barMap.get(barId);
      if (!entry) return;
      const { lineIdx, bar } = entry;
      const notes = getBarNotesForBranch(bar, branch);
      const barStartBeat = cursorBeat;

      barBeats.push({
        beat: barStartBeat,
        barId,
        lineIdx,
        secIdx,
        secName: sec.name,
        branch,
        keyRootMidi,
        keyLabel,
        chord: bar.chord || [0, 4, 7],
      });

      // Optional accompaniment melodic counterpoint (e.g. Yangqin melody during Erhu pizzicato)
      if (Array.isArray(bar.accompNotes) && bar.accompNotes.length > 0) {
        let aCursor = barStartBeat;
        bar.accompNotes.forEach((an) => {
          if (an.p !== '0' && an.p !== '-') {
            const aMidi = degreeToMidi(an.p, an.oct || 0, keyRootMidi, an.acc || '');
            if (aMidi !== null) {
              accompEvents.push({
                startBeat: aCursor,
                durBeats: an.d,
                midi: aMidi,
                vel: an.vel ?? 0.16,
              });
            }
          }
          aCursor += an.d;
        });
      }

      notes.forEach((n) => {
        const stepStart = cursorBeat;
        const stepEnd = cursorBeat + n.d;
        const midi = (n.p !== '0' && n.p !== '-') ? degreeToMidi(n.p, n.oct || 0, keyRootMidi, n.acc || '') : null;

        const step = {
          stepIdx: steps.length,
          secIdx,
          secName: sec.name,
          branch,
          keyRootMidi,
          keyLabel,
          lineIdx,
          barId,
          domKey: n.domKey,
          p: n.p,
          oct: n.oct || 0,
          acc: n.acc || '',
          d: n.d,
          ly: n.ly || '',
          gr: n.gr || null,
          isInterlude: !!n.isInterlude,
          tieFromPrev: !!n.tieFromPrev,
          staccato: !!n.staccato,
          pizz: !!n.pizz,
          trill: !!n.trill,
          mark: n.mark || '',
          startBeat: stepStart,
          endBeat: stepEnd,
          midi,
        };
        steps.push(step);

        if (n.p === '-' || n.tieFromPrev) {
          if (lastSoundEvent) {
            lastSoundEvent.durBeats += n.d;
            lastSoundEvent.endBeat += n.d;
          }
        } else if (n.p === '0') {
          lastSoundEvent = null;
        } else {
          const graceMidi = n.gr ? degreeToMidi(n.gr.p, n.gr.oct || 0, keyRootMidi, n.gr.acc || '') : null;
          const ev = {
            startBeat: stepStart,
            endBeat: stepEnd,
            durBeats: n.d,
            midi,
            graceMidi,
            isInterlude: !!n.isInterlude,
            staccato: !!n.staccato,
            pizz: !!n.pizz,
            trill: !!n.trill,
            lineIdx,
            barId,
            secIdx,
            branch,
            keyRootMidi,
            p: n.p,
            oct: n.oct || 0,
          };
          soundEvents.push(ev);
          lastSoundEvent = ev;
        }

        cursorBeat = stepEnd;
      });
    });

    sections.push({
      secIdx,
      name: sec.name,
      branch,
      keyRootMidi,
      keyLabel,
      startBeat: secStart,
      endBeat: cursorBeat,
    });
    lastSoundEvent = null;
  });

  return {
    steps,
    soundEvents,
    accompEvents,
    totalBeats: cursorBeat,
    totalBars,
    beatsPerBar,
    sections,
    barBeats,
  };
}
