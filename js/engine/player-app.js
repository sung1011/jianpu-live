// ============================================================================
// Generic Multi-Song Dynamic Jianpu Player Controller
// ============================================================================

import { SONG_CATALOG, loadSongById } from '../../songs/index.js';
import {
  SOLFEGE_NAME,
  keyNameFromRoot,
  compileSongTimeline,
  computeSongMidiRange,
} from './music-theory.js';
import { renderSongScore, renderPianoKeyboard } from './score-renderer.js';
import {
  ScoreAudioEngine,
  TIMBRE_OPTIONS,
  synthesizeTimelineWavBlob,
} from './audio-engine.js';
import {
  checkVideoExportCapability,
  exportSongToMp4,
  getActiveDocumentTheme,
} from './video-exporter.js';
import { initTheme } from '../theme.js';
import { initPWA } from '../pwa.js';

const HISTORY_KEY = 'jianpu_live_recent';
const LAST_OPENED_KEY = 'jianpu_live_last_opened';

function recordPracticeHistory(songId) {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[songId] = Date.now();
    localStorage.setItem(HISTORY_KEY, JSON.stringify(map));
    localStorage.setItem(LAST_OPENED_KEY, songId);
  } catch (_) {}
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function wallNowSec() {
  return performance.now() / 1000;
}

async function bootPlayer() {
  initTheme(document.getElementById('themeToggleBtn'));
  initPWA();

  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get('song') || SONG_CATALOG[0].id;
  const song = await loadSongById(requestedId);
  recordPracticeHistory(song.id);

  // Update page title & meta
  document.title = `《${song.title}》动态简谱 · 韵谱馆`;

  // Populate Song Switcher dropdown in header
  const songSwitcher = document.getElementById('songSwitcher');
  if (songSwitcher) {
    songSwitcher.innerHTML = SONG_CATALOG.map(
      (item) => `<option value="${item.id}" ${item.id === song.id ? 'selected' : ''}>《${item.title}》· ${item.composer}</option>`
    ).join('');
    songSwitcher.addEventListener('change', (e) => {
      const nextId = e.target.value;
      if (nextId !== song.id) {
        window.location.href = `player.html?song=${encodeURIComponent(nextId)}`;
      }
    });
  }

  // Populate static song metadata on page
  document.getElementById('headerSongTitle').textContent = song.title;
  document.getElementById('headerSongSub').textContent = `${song.composer}曲 · ${song.timeSignature.beats}/${song.timeSignature.beatValue}`;
  document.getElementById('sheetTitle').textContent = song.title;
  document.getElementById('sheetSubtitle').textContent = song.subtitle || '';
  document.getElementById('sheetComposer').textContent = `${song.composer} 曲`;
  document.getElementById('sheetLyricist').textContent = song.lyricist ? `${song.lyricist} 词` : (song.arranger ? `${song.arranger} 改编` : '');
  document.getElementById('sheetTimeNum').textContent = String(song.timeSignature.beats);
  document.getElementById('sheetTimeDen').textContent = String(song.timeSignature.beatValue);
  document.getElementById('sheetPreludeLabel').textContent = song.preludeText || '乐谱';

  const notesCard = document.getElementById('practiceNotesCard');
  if (song.notesHint && notesCard) {
    document.getElementById('practiceNotesText').textContent = song.notesHint;
    notesCard.classList.remove('hidden');
  }

  // Build dynamic beat indicator dots based on song's time signature (2/4, 3/4, 4/4, etc.)
  const beatHud = document.getElementById('beatIndicator');
  const beatCount = song.timeSignature.beats || 2;
  const beatLabels = song.beatLabels || (beatCount === 2 ? ['板', '眼'] : Array.from({ length: beatCount }, (_, i) => String(i + 1)));
  beatHud.innerHTML = '';
  const beatDotEls = [];
  for (let i = 0; i < beatCount; i++) {
    const lbl = document.createElement('span');
    lbl.style.color = 'var(--fg-muted)';
    if (i > 0) lbl.style.marginLeft = '4px';
    lbl.textContent = beatLabels[i] || String(i + 1);
    const dot = document.createElement('span');
    dot.className = `beat-dot ${i === 0 ? '' : 'weak'}`;
    beatHud.appendChild(lbl);
    beatHud.appendChild(dot);
    beatDotEls.push(dot);
  }

  // Populate settings selects from song schema
  const modeSelect = document.getElementById('modeSelect');
  modeSelect.innerHTML = song.modes.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');

  const timbreSelect = document.getElementById('timbreSelect');
  timbreSelect.innerHTML = TIMBRE_OPTIONS.map(
    (t) => `<option value="${t.id}" ${t.id === (song.defaultTimbre || 'jinghu') ? 'selected' : ''}>${t.label}</option>`
  ).join('');

  const TRANSPOSE_MIN = -12;
  const TRANSPOSE_MAX = 12;
  const transposeSelect = document.getElementById('transposeSelect');
  const transposeDownBtn = document.getElementById('transposeDownBtn');
  const transposeUpBtn = document.getElementById('transposeUpBtn');
  const transposeResetBtn = document.getElementById('transposeResetBtn');

  const presetHintMap = new Map();
  for (const p of song.transposePresets || []) {
    if (typeof p.value === 'number' && p.label) {
      const short = p.label.split('（')[0].trim();
      if (short && !short.includes('原谱')) {
        presetHintMap.set(p.value, short);
      }
    }
  }

  const bpmSlider = document.getElementById('bpmSlider');
  const [minBpm, maxBpm] = song.bpmRange || [40, 120];
  bpmSlider.min = String(minBpm);
  bpmSlider.max = String(maxBpm);
  bpmSlider.value = String(song.defaultBpm || 60);
  document.getElementById('bpmValue').textContent = `${song.defaultBpm || 60} BPM`;

  // State
  const state = {
    mode: song.modes[0].id,
    timbre: song.defaultTimbre || 'jinghu',
    transpose: 0,
    bpm: song.defaultBpm || 60,
    metronome: false,
    accompaniment: true,
    showBall: true,
    countIn: false,
    showKeyboard: false,
    loopLineIdx: null,
    isPlaying: false,
    currentBeat: 0,
  };

  function formatTransposeOptionLabel(semitones) {
    const modeObj = song.modes.find((m) => m.id === state.mode) || song.modes[0];
    const baseRoot = song.baseRootMidi ?? 60;
    const offsets = [...new Set((modeObj?.sections || []).map((s) => s.keyOffset || 0))];
    if (!offsets.length) offsets.push(0);
    const keyNames = [...new Set(offsets.map((ko) => keyNameFromRoot(baseRoot + ko + semitones)))];
    const keyStr = keyNames.length > 1 ? `1=${keyNames.join('→')}` : `1=${keyNames[0]}`;
    const hint = presetHintMap.get(semitones);
    if (semitones === 0) {
      const strHint = song.stringHint ? ` · ${song.stringHint}` : '';
      return `${keyStr}（原调${strHint}）`;
    }
    const deltaStr = semitones > 0 ? `升${semitones}` : `降${Math.abs(semitones)}`;
    const octaveTag = semitones === -12 ? '低八度' : (semitones === 12 ? '高八度' : '');
    const extra = hint || octaveTag;
    return extra ? `${keyStr}（${deltaStr} · ${extra}）` : `${keyStr}（${deltaStr}半音）`;
  }

  function syncTransposeControlUI() {
    transposeSelect.value = String(state.transpose);
    if (transposeDownBtn) transposeDownBtn.disabled = state.transpose <= TRANSPOSE_MIN;
    if (transposeUpBtn) transposeUpBtn.disabled = state.transpose >= TRANSPOSE_MAX;
    if (transposeResetBtn) transposeResetBtn.classList.toggle('hidden', state.transpose === 0);
  }

  function populateTransposeSelect() {
    const groups = [
      { label: '标准 12 调门（近原调音区）', from: -6, to: 5 },
      { label: '低音区 / 低八度（降 7–12 半音）', from: -12, to: -7 },
      { label: '高音区 / 高八度（升 6–12 半音）', from: 6, to: 12 },
    ];
    transposeSelect.innerHTML = groups.map((g) => {
      const opts = [];
      for (let v = g.from; v <= g.to; v++) {
        opts.push(`<option value="${v}">${formatTransposeOptionLabel(v)}</option>`);
      }
      return `<optgroup label="${g.label}">${opts.join('')}</optgroup>`;
    }).join('');
    syncTransposeControlUI();
  }

  populateTransposeSelect();

  const audio = new ScoreAudioEngine();
  let timeline = compileSongTimeline(song, state.mode, state.transpose);

  // Playback engine internals
  let schedulerTimer = null;
  let fallbackCheckTimer = null;
  let rafId = null;
  let anchorWallTime = 0;
  let anchorBeat = 0;
  let countInUntilWall = 0;
  let nextSoundIdx = 0;
  let nextAccompIdx = 0;
  let nextBarIdx = 0;
  let nextMetroBeat = 0;

  let usingFallbackAudio = false;
  let fallbackBlobUrl = null;
  let fallbackSignature = '';

  const accompBtn = document.getElementById('accompToggle');
  if (accompBtn && song.grandStaff) {
    accompBtn.textContent = '左手伴奏';
    accompBtn.title = '开启/关闭左手声部伴奏（方便单手练习右手）';
  }

  let activeStepIdx = -1;
  let activeLeftStepIdx = -1;
  let activeLineIdx = -1;
  let activeBranch = '';
  let lastLyricEl = null;
  let lastNoteEl = null;
  let lastLeftNoteEl = null;

  // Render SVG Score & Live Keyboard (dynamically matched to song pitch range)
  const { noteGeom, lineUIs } = renderSongScore(song, document.getElementById('scoreContainer'), {
    onNoteClick: (domKey) => seekToDomKey(domKey),
    onToggleLoop: (lineIdx) => toggleLineLoop(lineIdx),
  });

  const kbdRange = computeSongMidiRange(song, state.transpose);
  let keyboard = renderPianoKeyboard(document.getElementById('pianoSvg'), {
    minMidi: kbdRange.minMidi,
    maxMidi: kbdRange.maxMidi,
    onKeyClick: (midi) => {
      keyboard.highlight(midi, document.getElementById('kbdNoteInfo'));
      const ctx = audio.ensureContext();
      if (ctx && ctx.state === 'running') {
        try { audio.triggerMelodyNote(state.timbre, midi, null, ctx.currentTime + 0.01, 0.55, 0.34); } catch (_) {}
      }
    },
  });

  audio.onResumeCallback = () => {
    if (state.isPlaying && !usingFallbackAudio) {
      syncSchedulerIndices(getNowBeat());
    }
  };

  function rebuildTimeline() {
    timeline = compileSongTimeline(song, state.mode, state.transpose);
    clearAllHighlights();
    renderProgressMarkers();
    updateTimeDisplays();
    updateSheetKeyDisplay();
  }

  function getLoopBounds() {
    if (state.loopLineIdx === null) return null;
    const runs = [];
    let cur = null;
    timeline.steps.forEach((st) => {
      if (st.lineIdx === state.loopLineIdx) {
        // Merge adjacent steps on the same visual line even across a section boundary
        // (e.g., Saima Line 6/11/13), while keeping separate passes distinct.
        if (!cur || Math.abs(st.startBeat - cur.endBeat) > 1e-4) {
          cur = { startBeat: st.startBeat, endBeat: st.endBeat };
          runs.push(cur);
        } else {
          cur.endBeat = st.endBeat;
        }
      }
    });
    if (!runs.length) return null;
    for (const r of runs) {
      if (state.currentBeat >= r.startBeat - 0.001 && state.currentBeat < r.endBeat - 0.0005) return r;
    }
    return runs[0];
  }

  function getNowBeat() {
    if (!state.isPlaying) return state.currentBeat;
    const audioEl = document.getElementById('fallbackAudioEl');
    if (usingFallbackAudio && audioEl && !audioEl.paused && !isNaN(audioEl.currentTime)) {
      return Math.max(0, audioEl.currentTime * (state.bpm / 60));
    }
    const nowW = wallNowSec();
    if (nowW < countInUntilWall) return anchorBeat;
    return anchorBeat + (nowW - anchorWallTime) * (state.bpm / 60);
  }

  function syncSchedulerIndices(fromBeat) {
    nextSoundIdx = timeline.soundEvents.findIndex((ev) => ev.startBeat >= fromBeat - 0.001);
    if (nextSoundIdx === -1) nextSoundIdx = timeline.soundEvents.length;
    const accompEvents = timeline.accompEvents || [];
    nextAccompIdx = accompEvents.findIndex((ev) => ev.startBeat >= fromBeat - 0.001);
    if (nextAccompIdx === -1) nextAccompIdx = accompEvents.length;
    nextBarIdx = timeline.barBeats.findIndex((b) => b.beat >= fromBeat - 0.001);
    if (nextBarIdx === -1) nextBarIdx = timeline.barBeats.length;
    nextMetroBeat = Math.ceil(fromBeat - 0.001);
  }

  function getFallbackSig() {
    return `${song.id}|${state.mode}|${state.timbre}|${state.transpose}|${state.bpm}|${state.accompaniment}|${state.metronome}`;
  }

  function invalidateFallbackAudio() {
    const audioEl = document.getElementById('fallbackAudioEl');
    if (audioEl && !audioEl.paused) {
      try { audioEl.pause(); } catch (_) {}
    }
    fallbackSignature = '';
  }

  function activateFallbackAudio(seekBeat, autoPlay = true) {
    try {
      const bar = document.getElementById('fallbackAudioBar');
      const audioEl = document.getElementById('fallbackAudioEl');
      const msg = document.getElementById('fallbackAudioMsg');
      const sig = getFallbackSig();
      if (sig !== fallbackSignature || !fallbackBlobUrl) {
        if (fallbackBlobUrl) {
          try { URL.revokeObjectURL(fallbackBlobUrl); } catch (_) {}
        }
        const wavBlob = synthesizeTimelineWavBlob(timeline, {
          bpm: state.bpm,
          timbre: state.timbre,
          accompaniment: state.accompaniment,
          metronome: state.metronome,
        });
        fallbackBlobUrl = URL.createObjectURL(wavBlob);
        fallbackSignature = sig;
        audioEl.src = fallbackBlobUrl;
      }
      usingFallbackAudio = true;
      bar.classList.remove('hidden');
      const targetSec = Math.max(0, seekBeat * (60 / state.bpm));
      const applySeek = () => {
        try { audioEl.currentTime = targetSec; } catch (_) {}
      };
      if (audioEl.readyState >= 1) {
        applySeek();
      } else {
        audioEl.addEventListener('loadedmetadata', applySeek, { once: true });
        applySeek();
      }
      if (autoPlay) {
        const p = audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            msg.textContent = '已切换兼容音频轨同步播放：';
          }).catch(() => {
            msg.textContent = '当前环境限制自动发声（游标已运行），请点击右侧播放器 ▶ 出声：';
          });
        }
      }
    } catch (_) {}
  }

  function startPlayback(useCountIn = false) {
    const ctx = audio.ensureContext();
    const audioStartTime = ctx ? ctx.currentTime : 0;

    const loopBounds = getLoopBounds();
    if (loopBounds) {
      if (state.currentBeat < loopBounds.startBeat || state.currentBeat >= loopBounds.endBeat - 0.01) {
        state.currentBeat = loopBounds.startBeat;
      }
    } else if (state.currentBeat >= timeline.totalBeats - 0.02) {
      state.currentBeat = 0;
    }

    const secPerBeat = 60 / state.bpm;
    const nowW = wallNowSec() + 0.03;

    if (useCountIn && state.countIn && state.currentBeat < 0.01) {
      if (ctx && ctx.state === 'running') {
        for (let b = 0; b < timeline.beatsPerBar; b++) {
          try { audio.triggerWoodblock(ctx.currentTime + 0.03 + b * secPerBeat, b === 0); } catch (_) {}
        }
      }
      countInUntilWall = nowW + timeline.beatsPerBar * secPerBeat;
      anchorWallTime = countInUntilWall;
    } else {
      countInUntilWall = 0;
      anchorWallTime = nowW;
    }

    anchorBeat = state.currentBeat;
    syncSchedulerIndices(anchorBeat);

    state.isPlaying = true;
    updatePlayButtonUI();

    clearInterval(schedulerTimer);
    clearTimeout(fallbackCheckTimer);

    if (usingFallbackAudio || !ctx) {
      activateFallbackAudio(state.currentBeat, true);
    } else {
      runScheduler();
      schedulerTimer = setInterval(runScheduler, 25);
      fallbackCheckTimer = setTimeout(() => {
        if (!state.isPlaying || usingFallbackAudio) return;
        const stuck = !audio.ctx || audio.ctx.state !== 'running' || (audio.ctx.currentTime <= audioStartTime + 0.01);
        if (stuck) {
          clearInterval(schedulerTimer);
          activateFallbackAudio(getNowBeat(), true);
        }
      }, 280);
    }

    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(animationLoop);
  }

  function pausePlayback() {
    if (!state.isPlaying) return;
    state.currentBeat = Math.min(timeline.totalBeats, Math.max(0, getNowBeat()));
    state.isPlaying = false;
    clearInterval(schedulerTimer);
    clearTimeout(fallbackCheckTimer);
    cancelAnimationFrame(rafId);
    const audioEl = document.getElementById('fallbackAudioEl');
    if (audioEl && !audioEl.paused) {
      try { audioEl.pause(); } catch (_) {}
    }
    updatePlayButtonUI();
    renderVisualAtBeat(state.currentBeat, false);
  }

  function stopPlayback() {
    state.isPlaying = false;
    clearInterval(schedulerTimer);
    clearTimeout(fallbackCheckTimer);
    cancelAnimationFrame(rafId);
    const audioEl = document.getElementById('fallbackAudioEl');
    if (audioEl) {
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (_) {}
    }
    const loopBounds = getLoopBounds();
    state.currentBeat = loopBounds ? loopBounds.startBeat : 0;
    clearAllHighlights();
    updatePlayButtonUI();
    renderVisualAtBeat(state.currentBeat, false);
  }

  function seekToBeat(beat, autoPlay = null) {
    const clamped = Math.max(0, Math.min(timeline.totalBeats - 0.01, beat));
    const wasPlaying = state.isPlaying;
    if (wasPlaying) {
      clearInterval(schedulerTimer);
      clearTimeout(fallbackCheckTimer);
      cancelAnimationFrame(rafId);
      state.isPlaying = false;
      const audioEl = document.getElementById('fallbackAudioEl');
      if (audioEl && !audioEl.paused) {
        try { audioEl.pause(); } catch (_) {}
      }
    }
    state.currentBeat = clamped;
    if (state.loopLineIdx !== null) {
      const hitIdx = findStepAtBeat(clamped);
      const hitStep = timeline.steps[hitIdx];
      if (!hitStep || hitStep.lineIdx !== state.loopLineIdx) {
        state.loopLineIdx = null;
        updateLoopUI();
      }
    }
    renderVisualAtBeat(clamped, true);
    if (autoPlay === true || (autoPlay === null && wasPlaying)) {
      startPlayback(false);
    }
  }

  function seekToDomKey(domKey) {
    const findMatchesIn = (tl) => {
      const rh = tl.steps.filter((st) => st.domKey === domKey);
      if (rh.length) return rh;
      return (tl.leftSteps || []).filter((st) => st.domKey === domKey);
    };
    let matches = findMatchesIn(timeline);
    if (!matches.length) {
      // Auto-switch to a mode containing this note (covers v1/v2 split branches and partial practice modes)
      const targetMode = song.modes.find((m) =>
        findMatchesIn(compileSongTimeline(song, m.id, state.transpose)).length > 0
      );
      if (!targetMode) return;
      stopPlayback();
      state.mode = targetMode.id;
      modeSelect.value = state.mode;
      state.loopLineIdx = null;
      invalidateFallbackAudio();
      rebuildTimeline();
      updateLoopUI();
      matches = findMatchesIn(timeline);
      if (!matches.length) return;
    }

    let chosen = matches[0];
    if (matches.length > 1) {
      const atEndOrStart = !state.isPlaying && (state.currentBeat <= 0.01 || state.currentBeat >= timeline.totalBeats - 0.05);
      const curStep = timeline.steps[activeStepIdx];
      if (!atEndOrStart && curStep) {
        const sameSec = matches.find((m) => m.secIdx === curStep.secIdx);
        if (sameSec) chosen = sameSec;
      }
    }
    if (state.loopLineIdx !== null && chosen.lineIdx !== state.loopLineIdx) {
      state.loopLineIdx = null;
      updateLoopUI();
    }
    seekToBeat(chosen.startBeat, true);
  }

  function runScheduler() {
    if (!state.isPlaying || usingFallbackAudio || !audio.ctx || audio.ctx.state !== 'running') return;
    const lookAheadSec = 0.16;
    const secPerBeat = 60 / state.bpm;
    const nowBeat = getNowBeat();
    const audioNow = audio.ctx.currentTime;
    const loopBounds = getLoopBounds();
    const maxScheduleBeat = loopBounds ? loopBounds.endBeat : timeline.totalBeats;
    const horizonBeat = nowBeat + lookAheadSec / secPerBeat;

    while (nextSoundIdx < timeline.soundEvents.length) {
      const ev = timeline.soundEvents[nextSoundIdx];
      if (ev.startBeat >= maxScheduleBeat - 0.001) break;
      if (ev.startBeat > horizonBeat) break;
      const deltaSec = (ev.startBeat - nowBeat) * secPerBeat;
      if (deltaSec >= -0.05) {
        const durSec = Math.min(ev.durBeats, maxScheduleBeat - ev.startBeat) * secPerBeat;
        const vel = ev.isInterlude ? 0.27 : 0.38;
        try {
          audio.triggerMelodyNote(
            state.timbre,
            ev.midi,
            ev.graceMidi,
            audioNow + Math.max(0.002, deltaSec),
            durSec,
            vel,
            { staccato: ev.staccato, pizz: ev.pizz, trill: ev.trill }
          );
        } catch (_) {}
      }
      nextSoundIdx++;
    }

    const accompEvents = timeline.accompEvents || [];
    while (nextAccompIdx < accompEvents.length) {
      const ae = accompEvents[nextAccompIdx];
      if (ae.startBeat >= maxScheduleBeat - 0.001) break;
      if (ae.startBeat > horizonBeat) break;
      const deltaSec = (ae.startBeat - nowBeat) * secPerBeat;
      if (state.accompaniment && deltaSec >= -0.05) {
        try {
          const when = audioNow + Math.max(0.002, deltaSec);
          const durSec = Math.min(ae.durBeats, maxScheduleBeat - ae.startBeat) * secPerBeat;
          if (ae.timbre === 'hand') {
            audio.triggerMelodyNote(state.timbre, ae.midi, null, when, durSec, ae.vel ?? 0.26, {
              staccato: !!ae.staccato,
            });
          } else {
            audio.triggerYangqinNote(ae.midi, when, durSec, ae.vel ?? 0.16);
          }
        } catch (_) {}
      }
      nextAccompIdx++;
    }

    while (nextBarIdx < timeline.barBeats.length) {
      const b = timeline.barBeats[nextBarIdx];
      if (b.beat >= maxScheduleBeat - 0.001) break;
      if (b.beat > horizonBeat) break;
      const deltaSec = (b.beat - nowBeat) * secPerBeat;
      if (state.accompaniment && b.chord && b.chord.length > 0 && deltaSec >= -0.05) {
        try {
          audio.triggerAccompChord(b.keyRootMidi, b.chord, audioNow + Math.max(0.002, deltaSec), timeline.beatsPerBar * secPerBeat);
        } catch (_) {}
      }
      nextBarIdx++;
    }

    while (nextMetroBeat < maxScheduleBeat - 0.001) {
      if (nextMetroBeat > horizonBeat) break;
      const deltaSec = (nextMetroBeat - nowBeat) * secPerBeat;
      if (state.metronome && deltaSec >= -0.05) {
        const isStrong = (nextMetroBeat % timeline.beatsPerBar) === 0;
        try {
          audio.triggerWoodblock(audioNow + Math.max(0.002, deltaSec), isStrong);
        } catch (_) {}
      }
      nextMetroBeat++;
    }
  }

  function animationLoop() {
    if (!state.isPlaying) return;
    let nowBeat = getNowBeat();
    const loopBounds = getLoopBounds();

    if (loopBounds && nowBeat >= loopBounds.endBeat - 0.002) {
      anchorBeat = loopBounds.startBeat;
      anchorWallTime = wallNowSec();
      nowBeat = loopBounds.startBeat;
      syncSchedulerIndices(anchorBeat);
      const audioEl = document.getElementById('fallbackAudioEl');
      if (usingFallbackAudio && audioEl && !audioEl.paused) {
        try { audioEl.currentTime = loopBounds.startBeat * (60 / state.bpm); } catch (_) {}
      }
    }

    if (!loopBounds && nowBeat >= timeline.totalBeats) {
      state.currentBeat = timeline.totalBeats;
      state.isPlaying = false;
      clearInterval(schedulerTimer);
      clearTimeout(fallbackCheckTimer);
      const audioEl = document.getElementById('fallbackAudioEl');
      if (audioEl && !audioEl.paused) {
        try { audioEl.pause(); } catch (_) {}
      }
      updatePlayButtonUI();
      renderVisualAtBeat(timeline.totalBeats, false);
      return;
    }

    const displayBeat = loopBounds
      ? Math.min(loopBounds.endBeat - 0.001, Math.max(loopBounds.startBeat, nowBeat))
      : Math.min(timeline.totalBeats, Math.max(0, nowBeat));

    state.currentBeat = displayBeat;
    renderVisualAtBeat(displayBeat, true);
    rafId = requestAnimationFrame(animationLoop);
  }

  function clearAllHighlights() {
    noteGeom.forEach((g) => {
      g.el.classList.remove('note-is-active');
      const dash = g.el.querySelector('[data-is-dash="1"]');
      if (dash) dash.setAttribute('stroke', 'var(--fg)');
      if (g.lyricEl) g.lyricEl.classList.remove('lyric-is-active');
    });
    lineUIs.forEach((ui) => {
      ui.card.classList.remove('is-playing-line');
      ui.cursorLine.setAttribute('visibility', 'hidden');
      ui.cursorBand.setAttribute('visibility', 'hidden');
      ui.ball.setAttribute('visibility', 'hidden');
    });
    activeStepIdx = -1;
    activeLeftStepIdx = -1;
    activeLineIdx = -1;
    activeBranch = '';
    lastLyricEl = null;
    lastNoteEl = null;
    lastLeftNoteEl = null;
    keyboard.highlight(null, document.getElementById('kbdNoteInfo'));
    updateBeatDots(-1);
  }

  function findStepInList(steps, beat) {
    if (!steps || !steps.length) return -1;
    let lo = 0;
    let hi = steps.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (beat < steps[mid].startBeat) hi = mid - 1;
      else if (beat >= steps[mid].endBeat) lo = mid + 1;
      else return mid;
    }
    return Math.min(steps.length - 1, Math.max(0, lo));
  }

  function findStepAtBeat(beat) {
    return findStepInList(timeline.steps, beat);
  }

  function updateBeatDots(beatInBar) {
    beatDotEls.forEach((dot, i) => {
      dot.classList.remove('lit-strong', 'lit-weak');
      if (i === beatInBar) {
        dot.classList.add(i === 0 ? 'lit-strong' : 'lit-weak');
      }
    });
  }

  function updateLiveLyricStrip(step, idx) {
    const strip = document.getElementById('liveLyricStrip');
    const lineLyricSteps = timeline.steps.filter((s) => s.lineIdx === step.lineIdx && s.secIdx === step.secIdx && s.ly);
    if (!lineLyricSteps.length) {
      if (step.isInterlude) {
        strip.textContent = `（${step.branch === 'v2' ? '2段长音过门' : '1段过门'}）`;
        return;
      }
      const lineLabel = song.lines[step.lineIdx]?.label || `第 ${step.lineIdx + 1} 行`;
      const stacLabel = song.grandStaff ? '顿音' : '跳弓 / 顿音';
      const techBadge = step.pizz
        ? '<span class="tag tag-accent" style="margin-right:8px;">拨奏</span>'
        : (step.staccato ? `<span class="tag tag-gold" style="margin-right:8px;">${stacLabel}</span>` : '');
      strip.innerHTML = `${techBadge}<span style="color: var(--fg); font-weight: 600;">${lineLabel}</span>`;
      return;
    }
    let activeLyricStep = null;
    for (const ls of lineLyricSteps) {
      if (ls.stepIdx <= idx) activeLyricStep = ls;
    }
    const prefix = step.isInterlude
      ? `<span class="tag tag-accent" style="margin-right:8px;">${step.branch === 'v1' ? '过门' : '延音'}</span>`
      : '';
    const html = lineLyricSteps.map((ls) => {
      const isCur = activeLyricStep && ls.stepIdx === activeLyricStep.stepIdx && !step.isInterlude;
      const isPast = ls.stepIdx < idx && !isCur;
      if (isCur) {
        return `<span style="color: var(--primary); font-weight: 700; display: inline-block; transform: scale(1.08);">${ls.ly}</span>`;
      }
      if (isPast) {
        return `<span style="color: var(--fg); opacity: 0.72;">${ls.ly}</span>`;
      }
      return `<span style="color: var(--fg-faint);">${ls.ly}</span>`;
    }).join(' ');
    strip.innerHTML = prefix + html;
  }

  function renderVisualAtBeat(beat, allowAutoScroll) {
    const pct = timeline.totalBeats > 0 ? Math.min(100, Math.max(0, (beat / timeline.totalBeats) * 100)) : 0;
    document.getElementById('progressFill').style.width = `${pct}%`;
    document.getElementById('progressThumb').style.left = `${pct}%`;
    updateTimeDisplays(beat);

    const idx = findStepAtBeat(beat);
    if (idx < 0 || !timeline.steps[idx]) return;
    const step = timeline.steps[idx];
    const geom = noteGeom.get(step.domKey);
    const ui = lineUIs[step.lineIdx];

    if (step.lineIdx !== activeLineIdx) {
      if (activeLineIdx >= 0 && lineUIs[activeLineIdx]) {
        const prevUi = lineUIs[activeLineIdx];
        prevUi.card.classList.remove('is-playing-line');
        prevUi.cursorLine.setAttribute('visibility', 'hidden');
        prevUi.cursorBand.setAttribute('visibility', 'hidden');
        prevUi.ball.setAttribute('visibility', 'hidden');
      }
      activeLineIdx = step.lineIdx;
      ui.card.classList.add('is-playing-line');
      if (allowAutoScroll) {
        const rect = ui.card.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.top < 155 || rect.bottom > vh - 30) {
          ui.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }

    if (step.branch !== activeBranch) {
      activeBranch = step.branch;
      lineUIs.forEach((l) => {
        l.branchV1Els.forEach((el) => {
          el.classList.toggle('branch-active', activeBranch === 'v1');
          el.classList.toggle('branch-dimmed', activeBranch !== 'v1');
        });
        l.branchV2Els.forEach((el) => {
          el.classList.toggle('branch-active', activeBranch === 'v2');
          el.classList.toggle('branch-dimmed', activeBranch !== 'v2');
        });
      });
    }

    const leftSteps = timeline.leftSteps || [];
    const lIdx = leftSteps.length ? findStepInList(leftSteps, beat) : -1;
    const lStep = lIdx >= 0 ? leftSteps[lIdx] : null;
    const leftChanged = lIdx !== activeLeftStepIdx;

    if (leftChanged) {
      if (lastLeftNoteEl) {
        lastLeftNoteEl.classList.remove('note-is-active');
        const dash = lastLeftNoteEl.querySelector('[data-is-dash="1"]');
        if (dash) dash.setAttribute('stroke', 'var(--fg)');
        lastLeftNoteEl = null;
      }
      if (lStep && state.accompaniment) {
        const lGeom = noteGeom.get(lStep.domKey);
        if (lGeom) {
          lGeom.el.classList.add('note-is-active');
          const dash = lGeom.el.querySelector('[data-is-dash="1"]');
          if (dash) dash.setAttribute('stroke', 'var(--primary)');
          lastLeftNoteEl = lGeom.el;
        }
      }
      activeLeftStepIdx = lIdx;
    }

    if (idx !== activeStepIdx || leftChanged) {
      if (idx !== activeStepIdx) {
        if (lastNoteEl) {
          lastNoteEl.classList.remove('note-is-active');
          const dash = lastNoteEl.querySelector('[data-is-dash="1"]');
          if (dash) dash.setAttribute('stroke', 'var(--fg)');
        }
        if (geom) {
          geom.el.classList.add('note-is-active');
          const dash = geom.el.querySelector('[data-is-dash="1"]');
          if (dash) dash.setAttribute('stroke', 'var(--primary)');
          lastNoteEl = geom.el;

          let targetLyricEl = geom.lyricEl;
          if (!targetLyricEl) {
            for (let k = idx - 1; k >= 0; k--) {
              const prevStep = timeline.steps[k];
              if (prevStep.secIdx !== step.secIdx) break;
              if (prevStep.ly) {
                const pg = noteGeom.get(prevStep.domKey);
                if (pg && pg.lyricEl) targetLyricEl = pg.lyricEl;
                break;
              }
            }
          }
          if (lastLyricEl && lastLyricEl !== targetLyricEl) {
            lastLyricEl.classList.remove('lyric-is-active');
          }
          if (targetLyricEl && !step.isInterlude) {
            targetLyricEl.classList.add('lyric-is-active');
            lastLyricEl = targetLyricEl;
          } else {
            if (lastLyricEl) lastLyricEl.classList.remove('lyric-is-active');
            lastLyricEl = null;
          }
        }

        document.getElementById('keyBadge').textContent = step.keyLabel;
        document.getElementById('sectionBadge').textContent = `${step.secName}（${step.keyLabel}）`;
        document.getElementById('measureBadge').textContent = `第 ${step.barId} / ${timeline.totalBars} 小节`;
        updateLiveLyricStrip(step, idx);
        activeStepIdx = idx;
      }

      let soundingMidi = step.midi;
      let soundingDeg = step.p;
      let soundingOct = step.oct;
      const activeMidis = [];
      if (step.p === '-' || step.tieFromPrev) {
        for (let k = idx - 1; k >= 0; k--) {
          if (timeline.steps[k].midi !== null) {
            soundingMidi = timeline.steps[k].midi;
            soundingDeg = timeline.steps[k].p;
            soundingOct = timeline.steps[k].oct;
            activeMidis.push(soundingMidi, ...(timeline.steps[k].extraMidis || []));
            break;
          }
        }
      } else if (soundingMidi !== null && step.p !== '0') {
        activeMidis.push(soundingMidi, ...(step.extraMidis || []));
      }

      if (lStep && state.accompaniment && lStep.p !== '0') {
        if (lStep.p === '-' || lStep.tieFromPrev) {
          for (let k = lIdx - 1; k >= 0; k--) {
            if (leftSteps[k].midi !== null) {
              activeMidis.push(leftSteps[k].midi, ...(leftSteps[k].extraMidis || []));
              break;
            }
          }
        } else if (lStep.midi !== null) {
          activeMidis.push(lStep.midi, ...(lStep.extraMidis || []));
        }
      }

      const pitchEl = document.getElementById('pitchReadout');
      if (soundingMidi !== null && step.p !== '0') {
        const octMark = soundingOct <= -2 ? '̤' : (soundingOct === -1 ? '̣' : (soundingOct === 1 ? '̇' : (soundingOct >= 2 ? '̈' : '')));
        pitchEl.textContent = `${soundingDeg}${octMark} ${SOLFEGE_NAME[soundingDeg] || ''}`;
      } else if (activeMidis.length > 0 && lStep) {
        const lOctMark = lStep.oct <= -2 ? '̤' : (lStep.oct === -1 ? '̣' : (lStep.oct === 1 ? '̇' : (lStep.oct >= 2 ? '̈' : '')));
        pitchEl.textContent = `左 ${lStep.p}${lOctMark}`;
      } else {
        pitchEl.textContent = '休止 0';
      }
      keyboard.highlight(activeMidis.length ? activeMidis : null, document.getElementById('kbdNoteInfo'));
    }

    if (state.isPlaying) {
      updateBeatDots(Math.floor(beat) % timeline.beatsPerBar);
    } else {
      updateBeatDots(-1);
    }

    if (geom && ui) {
      const frac = Math.min(1, Math.max(0, (beat - step.startBeat) / Math.max(0.001, step.d)));
      const xPos = geom.xStart + (geom.xEnd - geom.xStart) * frac;

      ui.cursorLine.setAttribute('x1', xPos);
      ui.cursorLine.setAttribute('x2', xPos);
      ui.cursorLine.setAttribute('y1', geom.yBandTop - 2);
      ui.cursorLine.setAttribute('y2', geom.yBandBot + 2);
      ui.cursorLine.setAttribute('visibility', 'visible');

      ui.cursorBand.setAttribute('x', geom.xStart);
      ui.cursorBand.setAttribute('y', geom.yBandTop);
      ui.cursorBand.setAttribute('width', Math.max(16, geom.xEnd - geom.xStart));
      ui.cursorBand.setAttribute('height', Math.max(24, geom.yBandBot - geom.yBandTop));
      ui.cursorBand.setAttribute('visibility', 'visible');

      if (state.showBall) {
        const nextStep = timeline.steps[idx + 1];
        const nextGeom = (nextStep && nextStep.lineIdx === step.lineIdx && nextStep.branch === step.branch)
          ? noteGeom.get(nextStep.domKey)
          : null;
        const bx0 = geom.x;
        const bx1 = nextGeom ? nextGeom.x : geom.xEnd;
        const bx = bx0 + (bx1 - bx0) * frac;
        const arcH = step.p === '0' ? 8 : Math.min(geom.ballArcMax, 10 + step.d * 9);
        const by = geom.yBallBase - Math.sin(Math.PI * frac) * arcH;
        ui.ball.setAttribute('cx', bx);
        ui.ball.setAttribute('cy', Math.max(8, by));
        ui.ball.setAttribute('visibility', 'visible');
      } else {
        ui.ball.setAttribute('visibility', 'hidden');
      }

      if (ui.scrollWrap.scrollWidth > ui.scrollWrap.clientWidth + 8 && state.isPlaying) {
        const scale = ui.svg.getBoundingClientRect().width / 920;
        const targetScroll = xPos * scale - ui.scrollWrap.clientWidth * 0.45;
        ui.scrollWrap.scrollLeft = Math.max(0, targetScroll);
      }
    }
  }

  function renderProgressMarkers() {
    const el = document.getElementById('progressMarkers');
    el.innerHTML = '';
    if (timeline.totalBeats <= 0) return;
    timeline.sections.forEach((sec, i) => {
      if (i === 0) return;
      const pct = (sec.startBeat / timeline.totalBeats) * 100;
      const m = document.createElement('div');
      m.style.cssText = `position:absolute;top:0;bottom:0;width:2px;left:${pct}%;background:var(--bg-elevated);`;
      m.title = `${sec.name} (${sec.keyLabel})`;
      el.appendChild(m);
    });
  }

  function updateTimeDisplays(beat = state.currentBeat) {
    const secPerBeat = 60 / state.bpm;
    document.getElementById('timeCurrent').textContent = formatTime(beat * secPerBeat);
    document.getElementById('timeTotal').textContent = formatTime(timeline.totalBeats * secPerBeat);
  }

  function updatePlayButtonUI() {
    document.getElementById('playIcon').style.display = state.isPlaying ? 'none' : 'block';
    document.getElementById('pauseIcon').style.display = state.isPlaying ? 'block' : 'none';
    document.getElementById('playBtnLabel').textContent = state.isPlaying ? '暂停' : '播放';
  }

  function toggleLineLoop(lineIdx) {
    if (state.loopLineIdx === lineIdx) {
      state.loopLineIdx = null;
      updateLoopUI();
      return;
    }
    state.loopLineIdx = lineIdx;
    let bounds = getLoopBounds();
    if (!bounds && song.modes.length > 0) {
      // Line is outside current partial practice mode — switch to a mode containing it
      const targetMode = song.modes.find((m) =>
        compileSongTimeline(song, m.id, state.transpose).steps.some((st) => st.lineIdx === lineIdx)
      );
      if (targetMode) {
        stopPlayback();
        state.mode = targetMode.id;
        modeSelect.value = state.mode;
        invalidateFallbackAudio();
        rebuildTimeline();
        bounds = getLoopBounds();
      }
    }
    if (bounds) {
      seekToBeat(bounds.startBeat, true);
    } else {
      state.loopLineIdx = null;
    }
    updateLoopUI();
  }

  function updateLoopUI() {
    const notice = document.getElementById('loopNotice');
    const label = document.getElementById('loopLabel');
    lineUIs.forEach((ui) => {
      const on = state.loopLineIdx === ui.lineIdx;
      ui.card.classList.toggle('is-looped-line', on);
      ui.loopBtn.classList.toggle('active', on);
      ui.loopBtn.querySelector('span').textContent = on ? '循环中' : '循环本行';
    });
    if (state.loopLineIdx !== null) {
      notice.classList.remove('hidden');
      label.textContent = `单行循环：第 ${state.loopLineIdx + 1} 行`;
    } else {
      notice.classList.add('hidden');
    }
  }

  function updateSheetKeyDisplay() {
    const keys = [...new Set(timeline.sections.map((s) => keyNameFromRoot(s.keyRootMidi)))];
    const baseText = keys.length > 1 ? `1=${keys.join('–')}` : `1=${keys[0]}`;
    const suffix = (state.transpose === 0 && song.stringHint) ? ` (${song.stringHint})` : '';
    document.getElementById('sheetKeyLabel').textContent = baseText + suffix;

    const bracketEls = document.querySelectorAll('#scoreContainer .score-bracket-label');
    if (bracketEls.length) {
      const bracketText = keys.length > 1
        ? `1段${keys[0]} · 2段${keys[1]}`
        : `全曲 1=${keys[0]}`;
      bracketEls.forEach((el) => {
        el.textContent = bracketText;
      });
    }
  }

  function exportWavFile() {
    const btn = document.getElementById('exportWavBtn');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>生成中...</span>';
    setTimeout(() => {
      try {
        const wavBlob = synthesizeTimelineWavBlob(timeline, {
          bpm: state.bpm,
          timbre: state.timbre,
          accompaniment: state.accompaniment,
          metronome: state.metronome,
        });
        const keys = [...new Set(timeline.sections.map((s) => keyNameFromRoot(s.keyRootMidi)))];
        const keyTag = state.transpose
          ? `_${(keys.length > 1 ? `1=${keys.join('-')}` : `1=${keys[0]}`).replace(/[♯]/g, '#').replace(/[♭]/g, 'b')}`
          : '';
        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${song.title}${keyTag}_${state.timbre}_${state.bpm}bpm.wav`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } finally {
        btn.disabled = false;
        btn.innerHTML = orig;
      }
    }, 20);
  }

  // Bind UI events
  document.getElementById('playBtn').addEventListener('click', () => {
    if (state.isPlaying) pausePlayback();
    else startPlayback(true);
  });
  document.getElementById('stopBtn').addEventListener('click', stopPlayback);
  document.getElementById('prevBarBtn').addEventListener('click', () => {
    const bpb = timeline.beatsPerBar;
    const nowB = getNowBeat();
    seekToBeat(Math.max(0, Math.floor((nowB - 0.15) / bpb) * bpb));
  });
  document.getElementById('nextBarBtn').addEventListener('click', () => {
    const bpb = timeline.beatsPerBar;
    const nowB = getNowBeat();
    seekToBeat(Math.min(timeline.totalBeats - bpb, (Math.floor((nowB + 1e-4) / bpb) + 1) * bpb));
  });

  // Fallback <audio> bidirectional sync
  const fallbackEl = document.getElementById('fallbackAudioEl');
  fallbackEl.addEventListener('play', () => {
    if (!state.isPlaying) {
      state.currentBeat = fallbackEl.currentTime * (state.bpm / 60);
      anchorBeat = state.currentBeat;
      anchorWallTime = wallNowSec();
      state.isPlaying = true;
      updatePlayButtonUI();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(animationLoop);
    }
  });
  fallbackEl.addEventListener('pause', () => {
    if (usingFallbackAudio && state.isPlaying && !fallbackEl.ended) pausePlayback();
  });
  fallbackEl.addEventListener('seeked', () => {
    if (usingFallbackAudio) {
      state.currentBeat = Math.min(timeline.totalBeats, Math.max(0, fallbackEl.currentTime * (state.bpm / 60)));
      anchorBeat = state.currentBeat;
      anchorWallTime = wallNowSec();
      renderVisualAtBeat(state.currentBeat, true);
    }
  });

  // Progress bar scrub
  const pBar = document.getElementById('progressBar');
  const scrubAtEvent = (e) => {
    const rect = pBar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    seekToBeat(ratio * timeline.totalBeats);
  };
  let isDraggingProgress = false;
  pBar.addEventListener('mousedown', (e) => { isDraggingProgress = true; scrubAtEvent(e); });
  window.addEventListener('mousemove', (e) => { if (isDraggingProgress) scrubAtEvent(e); });
  window.addEventListener('mouseup', () => { isDraggingProgress = false; });
  pBar.addEventListener('touchstart', (e) => { if (e.touches[0]) scrubAtEvent(e.touches[0]); }, { passive: true });

  // BPM slider
  const setBpm = (val) => {
    const newBpm = Math.max(minBpm, Math.min(maxBpm, Number(val)));
    const curB = getNowBeat();
    if (state.isPlaying) {
      anchorBeat = curB;
      anchorWallTime = wallNowSec();
    }
    state.bpm = newBpm;
    bpmSlider.value = String(newBpm);
    document.getElementById('bpmValue').textContent = `${newBpm} BPM`;
    updateTimeDisplays(curB);
    if (usingFallbackAudio) {
      invalidateFallbackAudio();
      if (state.isPlaying) activateFallbackAudio(curB, true);
    }
  };
  bpmSlider.addEventListener('input', (e) => setBpm(e.target.value));

  // Settings drawer toggle
  const toggleBtn = document.getElementById('toggleSettingsBtn');
  const settingsPanel = document.getElementById('settingsPanel');
  const setSettingsOpen = (open) => {
    settingsPanel.classList.toggle('hidden', !open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.classList.toggle('active', open);
  };
  toggleBtn.addEventListener('click', () => {
    setSettingsOpen(settingsPanel.classList.contains('hidden'));
  });

  // Clicking top keyBadge or sheet header key signature opens settings drawer & focuses transpose selector
  ['keyBadge', 'sheetKeyLabel'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => {
        setSettingsOpen(true);
        transposeSelect.focus();
      });
    }
  });

  modeSelect.addEventListener('change', (e) => {
    const wasPlaying = state.isPlaying;
    stopPlayback();
    state.mode = e.target.value;
    state.loopLineIdx = null;
    invalidateFallbackAudio();
    populateTransposeSelect();
    rebuildTimeline();
    updateLoopUI();
    renderVisualAtBeat(0, true);
    if (wasPlaying) startPlayback(false);
  });

  timbreSelect.addEventListener('change', (e) => {
    state.timbre = e.target.value;
    if (usingFallbackAudio) {
      const curB = getNowBeat();
      invalidateFallbackAudio();
      if (state.isPlaying) activateFallbackAudio(curB, true);
    }
  });

  const setTranspose = (val) => {
    const nextVal = Math.max(TRANSPOSE_MIN, Math.min(TRANSPOSE_MAX, Math.round(Number(val) || 0)));
    if (nextVal === state.transpose) {
      syncTransposeControlUI();
      return;
    }
    const wasPlaying = state.isPlaying;
    const curB = getNowBeat();
    if (wasPlaying) pausePlayback();
    state.transpose = nextVal;
    syncTransposeControlUI();
    const nextRange = computeSongMidiRange(song, state.transpose);
    keyboard = renderPianoKeyboard(document.getElementById('pianoSvg'), {
      minMidi: nextRange.minMidi,
      maxMidi: nextRange.maxMidi,
      onKeyClick: (midi) => {
        keyboard.highlight(midi, document.getElementById('kbdNoteInfo'));
        const ctx = audio.ensureContext();
        if (ctx && ctx.state === 'running') {
          try { audio.triggerMelodyNote(state.timbre, midi, null, ctx.currentTime + 0.01, 0.55, 0.34); } catch (_) {}
        }
      },
    });
    invalidateFallbackAudio();
    rebuildTimeline();
    renderVisualAtBeat(curB, false);
    if (wasPlaying) startPlayback(false);
  };

  transposeSelect.addEventListener('change', (e) => setTranspose(e.target.value));
  if (transposeDownBtn) transposeDownBtn.addEventListener('click', () => setTranspose(state.transpose - 1));
  if (transposeUpBtn) transposeUpBtn.addEventListener('click', () => setTranspose(state.transpose + 1));
  if (transposeResetBtn) transposeResetBtn.addEventListener('click', () => setTranspose(0));

  const bindToggle = (id, key, onChange) => {
    const btn = document.getElementById(id);
    btn.addEventListener('click', () => {
      state[key] = !state[key];
      btn.classList.toggle('active', state[key]);
      if (onChange) onChange(state[key]);
    });
  };
  bindToggle('metroToggle', 'metronome', () => {
    if (usingFallbackAudio) {
      const curB = getNowBeat();
      invalidateFallbackAudio();
      if (state.isPlaying) activateFallbackAudio(curB, true);
    }
  });
  bindToggle('accompToggle', 'accompaniment', () => {
    activeLeftStepIdx = -1;
    renderVisualAtBeat(getNowBeat(), false);
    if (usingFallbackAudio) {
      const curB = getNowBeat();
      invalidateFallbackAudio();
      if (state.isPlaying) activateFallbackAudio(curB, true);
    }
  });
  bindToggle('ballToggle', 'showBall', () => renderVisualAtBeat(getNowBeat(), false));
  bindToggle('countInToggle', 'countIn');
  bindToggle('kbdToggle', 'showKeyboard', (on) => {
    document.getElementById('keyboardPanel').classList.toggle('hidden', !on);
  });

  document.getElementById('clearLoopBtn').addEventListener('click', () => {
    state.loopLineIdx = null;
    updateLoopUI();
  });

  document.getElementById('exportWavBtn').addEventListener('click', exportWavFile);

  // MP4 Dynamic Video Export Modal Controller
  const mp4Modal = document.getElementById('mp4ExportModal');
  const mp4SummaryText = document.getElementById('mp4SummaryText');
  const mp4CapWarning = document.getElementById('mp4CapWarning');
  const mp4PresetSelect = document.getElementById('mp4PresetSelect');
  const mp4ThemeSelect = document.getElementById('mp4ThemeSelect');
  const mp4FpsSelect = document.getElementById('mp4FpsSelect');
  const mp4WatermarkInput = document.getElementById('mp4WatermarkInput');
  const mp4BallCheck = document.getElementById('mp4BallCheck');
  const mp4KeyboardCheck = document.getElementById('mp4KeyboardCheck');
  const mp4CountInCheck = document.getElementById('mp4CountInCheck');
  const mp4ProgressArea = document.getElementById('mp4ProgressArea');
  const mp4ProgressMsg = document.getElementById('mp4ProgressMsg');
  const mp4ProgressPct = document.getElementById('mp4ProgressPct');
  const mp4ProgressFill = document.getElementById('mp4ProgressFill');
  const mp4ErrorBox = document.getElementById('mp4ErrorBox');
  const mp4ResultArea = document.getElementById('mp4ResultArea');
  const mp4ResultInfo = document.getElementById('mp4ResultInfo');
  const mp4RedownloadLink = document.getElementById('mp4RedownloadLink');
  const mp4PreviewVideo = document.getElementById('mp4PreviewVideo');
  const mp4StartBtn = document.getElementById('mp4StartBtn');
  const mp4CancelBtn = document.getElementById('mp4CancelBtn');
  const mp4CloseBtn = document.getElementById('mp4CloseBtn');

  let mp4AbortController = null;
  let mp4Exporting = false;
  let lastMp4Url = null;

  const mp4FormControls = [
    mp4PresetSelect,
    mp4ThemeSelect,
    mp4FpsSelect,
    mp4WatermarkInput,
    mp4BallCheck,
    mp4KeyboardCheck,
    mp4CountInCheck,
  ];

  function setMp4FormDisabled(disabled) {
    mp4FormControls.forEach((el) => { el.disabled = disabled; });
  }

  function updateMp4Summary() {
    const modeObj = song.modes.find((m) => m.id === state.mode) || song.modes[0];
    const timbreObj = TIMBRE_OPTIONS.find((t) => t.id === state.timbre);
    const timbreShort = timbreObj ? timbreObj.label.split('（')[0] : state.timbre;
    const keys = [...new Set(timeline.sections.map((s) => keyNameFromRoot(s.keyRootMidi)))];
    const keyStr = keys.length > 1 ? `1=${keys.join('–')}` : `1=${keys[0]}`;
    const totalSec = timeline.totalBeats * (60 / state.bpm) + 1.95;
    mp4SummaryText.textContent = `《${song.title}》· ${modeObj.label} · ${timbreShort} · ${keyStr} · ${state.bpm} BPM · 约 ${formatTime(totalSec)}`;
  }

  function openMp4Modal() {
    if (state.isPlaying) pausePlayback();
    mp4BallCheck.checked = state.showBall;
    mp4KeyboardCheck.checked = state.showKeyboard;
    mp4CountInCheck.checked = state.countIn;
    updateMp4Summary();

    mp4ErrorBox.classList.add('hidden');
    const cap = checkVideoExportCapability();
    if (!cap.supported) {
      mp4CapWarning.textContent = '当前浏览器暂不支持 WebCodecs 硬件视频编码，请升级至最新版 Chrome、Edge、Firefox 桌面端或 Safari 26+ 后使用 MP4 导出。';
      mp4CapWarning.classList.remove('hidden');
      mp4StartBtn.disabled = true;
    } else {
      mp4CapWarning.classList.add('hidden');
      mp4StartBtn.disabled = false;
    }

    mp4Modal.classList.remove('hidden');
  }

  function closeMp4Modal() {
    if (mp4Exporting) return;
    try { mp4PreviewVideo.pause(); } catch (_) {}
    mp4Modal.classList.add('hidden');
  }

  async function startMp4Export() {
    if (mp4Exporting) return;
    mp4Exporting = true;
    mp4AbortController = new AbortController();

    mp4ErrorBox.classList.add('hidden');
    mp4ResultArea.classList.add('hidden');
    mp4ProgressArea.classList.remove('hidden');
    mp4ProgressFill.style.width = '2%';
    mp4ProgressPct.textContent = '2%';
    mp4ProgressMsg.textContent = '初始化 MP4 编码引擎…';

    setMp4FormDisabled(true);
    mp4StartBtn.disabled = true;
    mp4StartBtn.textContent = '导出中…';
    mp4CancelBtn.textContent = '取消导出';
    mp4CloseBtn.disabled = true;

    const chosenTheme = mp4ThemeSelect.value === 'auto' ? getActiveDocumentTheme() : mp4ThemeSelect.value;

    try {
      const result = await exportSongToMp4({
        song,
        timeline,
        noteGeom,
        lineUIs,
        playbackState: { ...state },
        options: {
          preset: mp4PresetSelect.value,
          theme: chosenTheme,
          fps: Number(mp4FpsSelect.value) || 30,
          showBall: mp4BallCheck.checked,
          showKeyboard: mp4KeyboardCheck.checked,
          countIn: mp4CountInCheck.checked,
          watermark: mp4WatermarkInput.value,
        },
        signal: mp4AbortController.signal,
        onProgress: ({ progress, message }) => {
          const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
          mp4ProgressFill.style.width = `${pct}%`;
          mp4ProgressPct.textContent = `${pct}%`;
          mp4ProgressMsg.textContent = message;
        },
      });

      if (lastMp4Url) URL.revokeObjectURL(lastMp4Url);
      lastMp4Url = URL.createObjectURL(result.blob);

      // Trigger automatic file download
      const a = document.createElement('a');
      a.href = lastMp4Url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      // Show instant video preview & redownload button
      const mb = (result.sizeBytes / (1024 * 1024)).toFixed(2);
      const aacNote = result.usedWasmAac ? ' · 兼容AAC' : '';
      mp4ResultInfo.textContent = `已生成 ${result.width}×${result.height} · ${result.fps}fps · ${formatTime(result.durationSec)} · ${mb} MB${aacNote}`;
      mp4RedownloadLink.href = lastMp4Url;
      mp4RedownloadLink.download = result.filename;
      mp4PreviewVideo.src = lastMp4Url;
      mp4ResultArea.classList.remove('hidden');
      mp4ResultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        mp4ProgressMsg.textContent = '已取消导出';
      } else {
        mp4ErrorBox.textContent = `导出失败：${err?.message || String(err)}`;
        mp4ErrorBox.classList.remove('hidden');
      }
    } finally {
      mp4Exporting = false;
      mp4AbortController = null;
      setMp4FormDisabled(false);
      mp4StartBtn.disabled = false;
      mp4StartBtn.textContent = '开始生成 MP4';
      mp4CancelBtn.textContent = '关闭';
      mp4CloseBtn.disabled = false;
    }
  }

  document.getElementById('exportMp4Btn').addEventListener('click', openMp4Modal);
  const mp4HeaderBtn = document.getElementById('exportMp4HeaderBtn');
  if (mp4HeaderBtn) mp4HeaderBtn.addEventListener('click', openMp4Modal);

  mp4StartBtn.addEventListener('click', startMp4Export);
  mp4CloseBtn.addEventListener('click', closeMp4Modal);
  mp4CancelBtn.addEventListener('click', () => {
    if (mp4Exporting && mp4AbortController) {
      mp4CancelBtn.disabled = true;
      mp4ProgressMsg.textContent = '正在中止编码…';
      mp4AbortController.abort();
      setTimeout(() => { mp4CancelBtn.disabled = false; }, 300);
    } else {
      closeMp4Modal();
    }
  });
  mp4Modal.addEventListener('click', (e) => {
    if (e.target === mp4Modal && !mp4Exporting) closeMp4Modal();
  });

  window.addEventListener('keydown', (e) => {
    if (!mp4Modal.classList.contains('hidden')) {
      if (e.key === 'Escape' && !mp4Exporting) closeMp4Modal();
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.isPlaying) pausePlayback();
      else startPlayback(true);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      document.getElementById('prevBarBtn').click();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      document.getElementById('nextBarBtn').click();
    } else if (e.key === 'r' || e.key === 'R') {
      stopPlayback();
    } else if (e.key === '[') {
      setBpm(state.bpm - 4);
    } else if (e.key === ']') {
      setBpm(state.bpm + 4);
    } else if ((e.key === '-' || e.key === '_') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setTranspose(state.transpose - 1);
    } else if ((e.key === '=' || e.key === '+') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setTranspose(state.transpose + 1);
    }
  });

  rebuildTimeline();
  renderVisualAtBeat(0, false);
}

bootPlayer();
