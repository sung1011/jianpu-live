// ============================================================================
// Browser-Side One-Click Dynamic Jianpu MP4 Video Exporter (V1)
// Pipeline:
//   1. High-quality 48kHz stereo offline audio via OfflineAudioContext
//   2. One-time static SVG score line rasterization (transparent ImageBitmap cache)
//   3. Offscreen Canvas 2D compositor (16:9 & 9:16, light/dark themes, smooth camera,
//      live cursor band/line, bouncing beat ball, karaoke lyrics, optional keyboard)
//   4. WebCodecs H.264 + AAC hardware/WASM encoding & Fast-Start MP4 muxing via Mediabunny
// ============================================================================

import { SOLFEGE_NAME, keyNameFromRoot, midiToName, computeSongMidiRange } from './music-theory.js';
import { TIMBRE_OPTIONS, renderTimelineAudioBuffer } from './audio-engine.js';

export const VIDEO_PRESETS = {
  '16:9-1080p': { label: '横屏 1080p (1920×1080 · B站/教学)', width: 1920, height: 1080, bitrate: 3_600_000, orientation: 'landscape' },
  '16:9-720p':  { label: '横屏 720p (1280×720 · 快速轻量)',   width: 1280, height: 720,  bitrate: 2_200_000, orientation: 'landscape' },
  '9:16-1080p': { label: '竖屏 1080p (1080×1920 · 抖音/视频号)', width: 1080, height: 1920, bitrate: 3_600_000, orientation: 'portrait' },
  '9:16-720p':  { label: '竖屏 720p (720×1280 · 竖屏轻量)',    width: 720,  height: 1280, bitrate: 2_200_000, orientation: 'portrait' },
};

const THEME_PALETTES = {
  light: {
    bg: '#f6f2ea',
    bgElevated: '#fffdf8',
    bgSubtle: '#eee7db',
    border: '#dfd6c6',
    borderStrong: '#c9bca6',
    fg: '#1f1c18',
    fgMuted: '#655c50',
    fgFaint: '#8e8476',
    primary: '#b23728',
    primaryFg: '#fffaf5',
    primarySoft: 'rgba(178, 55, 40, 0.14)',
    primaryGlow: 'rgba(178, 55, 40, 0.24)',
    gold: '#b37d2b',
    goldSoft: 'rgba(179, 125, 43, 0.16)',
    vignetteA: 'rgba(179, 125, 43, 0.07)',
    vignetteB: 'rgba(178, 55, 40, 0.06)',
    bgTransparent: 'rgba(246, 242, 234, 0)',
    shadow: 'rgba(45, 34, 20, 0.08)',
  },
  dark: {
    bg: '#141312',
    bgElevated: '#1d1b19',
    bgSubtle: '#282420',
    border: '#322d28',
    borderStrong: '#49413a',
    fg: '#f2ece2',
    fgMuted: '#a69c8e',
    fgFaint: '#786f63',
    primary: '#e0604e',
    primaryFg: '#141312',
    primarySoft: 'rgba(224, 96, 78, 0.19)',
    primaryGlow: 'rgba(224, 96, 78, 0.30)',
    gold: '#dfa852',
    goldSoft: 'rgba(223, 168, 82, 0.20)',
    vignetteA: 'rgba(223, 168, 82, 0.07)',
    vignetteB: 'rgba(224, 96, 78, 0.06)',
    bgTransparent: 'rgba(20, 19, 18, 0)',
    shadow: 'rgba(0, 0, 0, 0.36)',
  },
};

const FONT_SANS = '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif';
const FONT_SERIF = '"Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif';
const FONT_NUM = '"DIN Alternate", "Bahnschrift", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

let aacFallbackRegistered = false;

export function getActiveDocumentTheme() {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function checkVideoExportCapability() {
  const hasVideoEncoder = typeof window !== 'undefined' && typeof window.VideoEncoder === 'function';
  const hasOfflineAudio = typeof window !== 'undefined' &&
    (typeof window.OfflineAudioContext === 'function' || typeof window.webkitOfflineAudioContext === 'function');
  return {
    supported: hasVideoEncoder && hasOfflineAudio,
    hasVideoEncoder,
    hasOfflineAudio,
  };
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function findStepAtBeat(steps, beat) {
  if (!steps.length) return -1;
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

function buildInlineSvgStyle(palette) {
  return `
    svg {
      --bg: ${palette.bg};
      --bg-elevated: ${palette.bgElevated};
      --bg-subtle: ${palette.bgSubtle};
      --border: ${palette.border};
      --border-strong: ${palette.borderStrong};
      --fg: ${palette.fg};
      --fg-muted: ${palette.fgMuted};
      --fg-faint: ${palette.fgFaint};
      --primary: ${palette.primary};
      --primary-fg: ${palette.primaryFg};
      --primary-soft: ${palette.primarySoft};
      --gold: ${palette.gold};
      --font-sans: ${FONT_SANS};
      --font-serif: ${FONT_SERIF};
      --font-num: ${FONT_NUM};
      font-family: ${FONT_SANS};
    }
    .jianpu-num { font-family: ${FONT_NUM}; font-weight: 600; }
    .lyric-text { font-family: ${FONT_SERIF}; }
    .note-hover-bg { opacity: 0; display: none; }
    .branch-active { opacity: 1; }
    .branch-dimmed { opacity: 0.26; }
  `;
}

function rasterizeSvgLine(sourceSvg, palette, targetWidth, targetHeight, branchMode = 'none') {
  return new Promise((resolve, reject) => {
    const clone = sourceSvg.cloneNode(true);
    const vb = (sourceSvg.getAttribute('viewBox') || '0 0 920 134').split(/\s+/).map(Number);
    const vbW = vb[2] || 920;
    const vbH = vb[3] || 134;

    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(targetWidth));
    clone.setAttribute('height', String(targetHeight));
    clone.setAttribute('viewBox', `0 0 ${vbW} ${vbH}`);

    // Clean any interactive/live playback states on the clone so static sheet ink is pure
    clone.querySelectorAll('.note-is-active').forEach((el) => el.classList.remove('note-is-active'));
    clone.querySelectorAll('.lyric-is-active').forEach((el) => el.classList.remove('lyric-is-active'));
    clone.querySelectorAll('[data-is-dash="1"]').forEach((el) => el.setAttribute('stroke', 'var(--fg)'));
    clone.querySelectorAll('.note-hover-bg').forEach((el) => el.remove());

    // Hide dynamic overlay elements (cursor band, cursor line, ball) inside static SVG snapshot
    const layers = clone.children;
    if (layers.length >= 3) {
      // layerUnder (0) holds cursorBand, layerOver (2) holds cursorLine & ball
      layers[0].innerHTML = '';
      layers[2].innerHTML = '';
    }

    // Apply branch dimming state for split lines
    if (branchMode === 'v1' || branchMode === 'v2') {
      const branchGroups = clone.querySelectorAll('g.branch-active, g.branch-dimmed');
      // Each split bar appends v1 group then v2 group in pairs
      branchGroups.forEach((g, idx) => {
        const isV1 = idx % 2 === 0;
        const active = (branchMode === 'v1' && isV1) || (branchMode === 'v2' && !isV1);
        g.setAttribute('class', active ? 'branch-active' : 'branch-dimmed');
      });
    }

    // Inject self-contained CSS classes
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = buildInlineSvgStyle(palette);
    clone.insertBefore(styleEl, clone.firstChild);

    // Resolve var(--...) directly to concrete colors so SVG-as-Image works identically in every browser
    const varMap = {
      'var(--bg-elevated)': palette.bgElevated,
      'var(--bg-subtle)': palette.bgSubtle,
      'var(--bg)': palette.bg,
      'var(--border-strong)': palette.borderStrong,
      'var(--border)': palette.border,
      'var(--fg-muted)': palette.fgMuted,
      'var(--fg-faint)': palette.fgFaint,
      'var(--fg)': palette.fg,
      'var(--primary-soft)': palette.primarySoft,
      'var(--primary-fg)': palette.primaryFg,
      'var(--primary)': palette.primary,
      'var(--gold)': palette.gold,
    };
    let xml = new XMLSerializer().serializeToString(clone);
    for (const [token, val] of Object.entries(varMap)) {
      xml = xml.split(token).join(val);
    }
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      URL.revokeObjectURL(url);
      try {
        if (typeof createImageBitmap === 'function') {
          const bmp = await createImageBitmap(img);
          resolve(bmp);
        } else {
          const off = document.createElement('canvas');
          off.width = targetWidth;
          off.height = targetHeight;
          off.getContext('2d').drawImage(img, 0, 0, targetWidth, targetHeight);
          resolve(off);
        }
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('谱面 SVG 光栅化失败'));
    };
    img.src = url;
  });
}

function drawPianoKeyboardCanvas(ctx, x, y, w, h, activeMidiOrSet, palette, minMidi = 57, maxMidi = 81) {
  const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const hitSet = activeMidiOrSet instanceof Set
    ? activeMidiOrSet
    : new Set(Array.isArray(activeMidiOrSet) ? activeMidiOrSet : (typeof activeMidiOrSet === 'number' ? [activeMidiOrSet] : []));
  const whiteMidis = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (!isBlack(m)) whiteMidis.push(m);
  }
  const kw = w / whiteMidis.length;
  const labelSize = Math.max(8, Math.min(Math.round(h * 0.14), Math.round(kw * 0.42)));
  const whiteX = new Map();

  // White keys
  whiteMidis.forEach((m, i) => {
    const kx = x + i * kw;
    whiteX.set(m, kx);
    const isHit = hitSet.has(m);
    roundRectPath(ctx, kx + 0.8, y, kw - 1.6, h, 4);
    ctx.fillStyle = isHit ? palette.primary : palette.bgElevated;
    ctx.fill();
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = isHit ? palette.primaryFg : palette.fgFaint;
    ctx.font = `600 ${labelSize}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(midiToName(m), kx + kw / 2, y + h - Math.max(6, h * 0.1));
  });

  // Black keys
  const bh = h * 0.6;
  const bw = kw * 0.62;
  for (let m = minMidi; m <= maxMidi; m++) {
    if (!isBlack(m)) continue;
    const prevX = whiteX.get(m - 1);
    if (prevX === undefined) continue;
    const bx = prevX + kw - bw / 2;
    const isHit = hitSet.has(m);
    roundRectPath(ctx, bx, y, bw, bh, 3);
    ctx.fillStyle = isHit ? palette.primary : palette.fg;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

function createVideoLayout(width, height, song, lineUIs, options) {
  const isPortrait = height > width;
  const s = isPortrait ? width / 1080 : width / 1920; // Normalized scale factor

  const padX = Math.round((isPortrait ? 44 : 64) * s);
  const padTop = Math.round((isPortrait ? 52 : 34) * s);
  const padBot = Math.round((isPortrait ? 44 : 28) * s);
  const contentW = width - padX * 2;

  const headerH = Math.round((isPortrait ? 204 : 112) * s);
  const lyricBarH = Math.round((isPortrait ? 92 : 60) * s);
  const gap = Math.round((isPortrait ? 22 : 16) * s);
  const keyboardH = options.showKeyboard ? Math.round((isPortrait ? 136 : 96) * s) : 0;
  const footerH = Math.round((isPortrait ? 78 : 54) * s);

  const headerY = padTop;
  const lyricY = headerY + headerH + gap;
  const vpY = lyricY + lyricBarH + gap;
  const bottomStackH = footerH + (keyboardH ? keyboardH + gap : 0) + padBot;
  const vpH = height - vpY - bottomStackH - gap;
  const keyboardY = vpY + vpH + gap;
  const footerY = height - padBot - footerH;

  // Compute virtual stacked layout for all score line cards
  const cardPadX = Math.round((isPortrait ? 20 : 28) * s);
  const cardPadTop = Math.round((isPortrait ? 14 : 12) * s);
  const cardPadBot = Math.round((isPortrait ? 10 : 8) * s);
  const cardLabelH = Math.round((isPortrait ? 26 : 22) * s);
  const cardGap = Math.round((isPortrait ? 20 : 16) * s);

  const svgDrawW = contentW - cardPadX * 2;

  let stackY = 0;
  const lineCards = song.lines.map((line, idx) => {
    const svgElRef = lineUIs[idx]?.svg;
    const vbAttr = svgElRef ? svgElRef.getAttribute('viewBox') : '';
    const vbParts = vbAttr ? vbAttr.trim().split(/\s+/).map(Number) : [];
    const hasLyrics = line.bars.some((bar) => (bar.notes || bar.tailNotes || []).some((n) => !!n.ly));
    const vbW = (vbParts.length === 4 && vbParts[2] > 0) ? vbParts[2] : 920;
    const vbH = (vbParts.length === 4 && vbParts[3] > 0) ? vbParts[3] : (line.hasSplit ? 182 : (hasLyrics ? 138 : 120));
    const svgScale = svgDrawW / vbW;
    const svgDrawH = Math.round(vbH * svgScale);
    const cardH = cardPadTop + cardLabelH + svgDrawH + cardPadBot;
    const entry = {
      lineIdx: idx,
      label: line.label || `第 ${idx + 1} 行`,
      hasSplit: !!line.hasSplit,
      vbW,
      vbH,
      y: stackY,
      h: cardH,
      svgX: padX + cardPadX,
      svgOffsetY: cardPadTop + cardLabelH,
      svgDrawW,
      svgDrawH,
      svgScale,
    };
    stackY += cardH + cardGap;
    return entry;
  });

  const totalStackH = Math.max(0, stackY - cardGap);

  return {
    width,
    height,
    isPortrait,
    s,
    padX,
    contentW,
    headerY,
    headerH,
    lyricY,
    lyricBarH,
    vpX: padX,
    vpY,
    vpW: contentW,
    vpH,
    keyboardY,
    keyboardH,
    footerY,
    footerH,
    cardPadX,
    cardPadTop,
    cardLabelH,
    lineCards,
    totalStackH,
  };
}

/**
 * Exports the current song timeline as a standard H.264 + AAC MP4 Blob inside the browser.
 */
export async function exportSongToMp4({
  song,
  timeline,
  noteGeom,
  lineUIs,
  playbackState,
  options = {},
  onProgress = () => {},
  signal = null,
}) {
  const cap = checkVideoExportCapability();
  if (!cap.supported) {
    throw new Error('当前浏览器不支持 WebCodecs 视频编码，请使用最新版 Chrome、Edge、Firefox 桌面端或 Safari 26+');
  }

  const presetKey = options.preset || '16:9-1080p';
  const preset = VIDEO_PRESETS[presetKey] || VIDEO_PRESETS['16:9-1080p'];
  const fps = options.fps === 60 ? 60 : 30;
  const theme = options.theme === 'dark' ? 'dark' : 'light';
  const palette = THEME_PALETTES[theme];
  const showBall = options.showBall !== undefined ? !!options.showBall : !!playbackState.showBall;
  const showKeyboard = options.showKeyboard !== undefined ? !!options.showKeyboard : !!playbackState.showKeyboard;
  const countIn = options.countIn !== undefined ? !!options.countIn : !!playbackState.countIn;
  const watermarkText = typeof options.watermark === 'string'
    ? options.watermark.trim()
    : '韵谱 · 动态简谱馆';

  const checkAbort = () => {
    if (signal && signal.aborted) {
      const err = new Error('导出已取消');
      err.name = 'AbortError';
      throw err;
    }
  };

  // Phase 1: Load Mediabunny & ensure codec support
  onProgress({ phase: 'init', progress: 0.02, message: '初始化 MP4 编码引擎…' });
  const mediabunny = await import('mediabunny');
  const {
    Output,
    Mp4OutputFormat,
    BufferTarget,
    CanvasSource,
    AudioBufferSource,
    canEncodeVideo,
    canEncodeAudio,
  } = mediabunny;

  checkAbort();

  const videoBitrate = fps === 60 ? Math.round(preset.bitrate * 1.35) : preset.bitrate;
  const canH264 = await canEncodeVideo('avc', {
    width: preset.width,
    height: preset.height,
    bitrate: videoBitrate,
  });
  if (!canH264) {
    throw new Error(`当前设备不支持 ${preset.width}×${preset.height} H.264 编码，请尝试切换 720p 或更新浏览器`);
  }

  const audioBitrate = 192_000;
  const audioSampleRate = 48000;
  const nativeAac = await canEncodeAudio('aac', {
    numberOfChannels: 2,
    sampleRate: audioSampleRate,
    bitrate: audioBitrate,
  });
  if (!nativeAac && !aacFallbackRegistered) {
    onProgress({ phase: 'init', progress: 0.05, message: '加载兼容 AAC 音频编码器…' });
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
    aacFallbackRegistered = true;
  }

  checkAbort();

  // Ensure web fonts are loaded before rasterizing SVG score lines
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (_) {}
  }

  // Phase 2: Offline 48kHz stereo audio rendering
  onProgress({ phase: 'audio', progress: 0.08, message: '离线合成高品质立体声音轨…' });
  const audioRender = await renderTimelineAudioBuffer(timeline, {
    bpm: playbackState.bpm,
    timbre: playbackState.timbre,
    accompaniment: playbackState.accompaniment,
    metronome: playbackState.metronome,
    countIn,
    leadInSec: 0.45,
    tailSec: 1.5,
    sampleRate: audioSampleRate,
  });
  checkAbort();

  // Phase 3: Compute video layout & pre-rasterize static SVG score lines
  onProgress({ phase: 'raster', progress: 0.14, message: '高清光栅化矢量简谱…' });
  const layout = createVideoLayout(preset.width, preset.height, song, lineUIs, { showKeyboard });
  const rasterCache = [];

  // Determine ideal piano keyboard range from song notes (matches live player keyboard)
  const kbdRange = computeSongMidiRange(song, playbackState.transpose || 0);
  const kbdMinMidi = kbdRange.minMidi;
  const kbdMaxMidi = kbdRange.maxMidi;

  try {
    // Rasterize each score line SVG at exact pixel dimensions (cached once)
    for (let i = 0; i < layout.lineCards.length; i++) {
      checkAbort();
      const lc = layout.lineCards[i];
      const ui = lineUIs[i];
      const rw = Math.max(64, Math.round(lc.svgDrawW));
      const rh = Math.max(32, Math.round(lc.svgDrawH));
      if (lc.hasSplit) {
        const v1 = await rasterizeSvgLine(ui.svg, palette, rw, rh, 'v1');
        const v2 = await rasterizeSvgLine(ui.svg, palette, rw, rh, 'v2');
        rasterCache.push({ v1, v2 });
      } else {
        const bmp = await rasterizeSvgLine(ui.svg, palette, rw, rh, 'none');
        rasterCache.push({ default: bmp });
      }
      onProgress({
        phase: 'raster',
        progress: 0.14 + 0.08 * ((i + 1) / Math.max(1, layout.lineCards.length)),
        message: `光栅化乐谱行 (${i + 1}/${layout.lineCards.length})…`,
      });
    }

    // Prepare offscreen composition canvas
    const canvas = document.createElement('canvas');
    canvas.width = preset.width;
    canvas.height = preset.height;
    const ctx = canvas.getContext('2d', { alpha: false });

    // Pre-build static background canvas for ultra-fast per-frame blit
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = preset.width;
    bgCanvas.height = preset.height;
    const bgCtx = bgCanvas.getContext('2d', { alpha: false });
    bgCtx.fillStyle = palette.bg;
    bgCtx.fillRect(0, 0, preset.width, preset.height);

    const g1 = bgCtx.createRadialGradient(
      preset.width * 0.14, preset.height * 0.1, 0,
      preset.width * 0.14, preset.height * 0.1, Math.max(preset.width, preset.height) * 0.55
    );
    g1.addColorStop(0, palette.vignetteA);
    g1.addColorStop(1, palette.bgTransparent);
    bgCtx.fillStyle = g1;
    bgCtx.fillRect(0, 0, preset.width, preset.height);

    const g2 = bgCtx.createRadialGradient(
      preset.width * 0.86, preset.height * 0.16, 0,
      preset.width * 0.86, preset.height * 0.16, Math.max(preset.width, preset.height) * 0.52
    );
    g2.addColorStop(0, palette.vignetteB);
    g2.addColorStop(1, palette.bgTransparent);
    bgCtx.fillStyle = g2;
    bgCtx.fillRect(0, 0, preset.width, preset.height);

    // Pre-compute key signature display & timbre label
    const uniqueKeys = [...new Set(timeline.sections.map((s) => keyNameFromRoot(s.keyRootMidi)))];
    const stringSuffix = (!playbackState.transpose && song.stringHint) ? ` (${song.stringHint})` : '';
    const songKeySummary = (uniqueKeys.length > 1 ? `1=${uniqueKeys.join('–')}` : `1=${uniqueKeys[0]}`) + stringSuffix;
    const timbreMeta = TIMBRE_OPTIONS.find((t) => t.id === playbackState.timbre);
    const timbreShort = timbreMeta ? timbreMeta.label.split('（')[0] : playbackState.timbre;
    const beatCount = timeline.beatsPerBar || 2;
    const beatLabels = song.beatLabels || (beatCount === 2 ? ['板', '眼'] : Array.from({ length: beatCount }, (_, i) => String(i + 1)));

    // Pre-index lyrics per (secIdx, lineIdx) for fast karaoke strip drawing
    const phraseLyricsMap = new Map();
    timeline.steps.forEach((st) => {
      if (!st.ly) return;
      const k = `${st.secIdx}_${st.lineIdx}`;
      if (!phraseLyricsMap.has(k)) phraseLyricsMap.set(k, []);
      phraseLyricsMap.get(k).push(st);
    });

    // Helper: compute target vertical scroll so active line sits comfortably inside viewport
    const maxScrollY = Math.max(0, layout.totalStackH - layout.vpH);
    const getTargetScrollY = (lineIdx) => {
      if (maxScrollY <= 0) return 0;
      const lc = layout.lineCards[Math.max(0, Math.min(layout.lineCards.length - 1, lineIdx))];
      const anchorRatio = layout.isPortrait ? 0.34 : 0.32;
      const desired = lc.y + lc.h * 0.5 - layout.vpH * anchorRatio;
      return Math.max(0, Math.min(maxScrollY, desired));
    };

    const firstLineIdx = timeline.steps[0]?.lineIdx ?? 0;
    let cameraScrollY = getTargetScrollY(firstLineIdx);

    // Per-frame compositor
    const renderFrame = (timeSec, dt) => {
      const secPerBeat = 60 / playbackState.bpm;
      const songTime = timeSec - audioRender.songStartSec;
      const isLeadIn = timeSec < audioRender.leadInSec;
      const isCountIn = !isLeadIn && songTime < 0 && audioRender.countInBeats > 0;
      const isTail = songTime >= audioRender.songDurSec;
      const rawBeat = songTime / secPerBeat;
      const clampedBeat = Math.max(0, Math.min(timeline.totalBeats, rawBeat));
      const isActiveSong = songTime >= 0 && !isTail;

      const stepIdx = isActiveSong
        ? findStepAtBeat(timeline.steps, Math.min(timeline.totalBeats - 1e-4, clampedBeat))
        : (isTail ? timeline.steps.length - 1 : 0);
      const step = timeline.steps[Math.max(0, stepIdx)] || timeline.steps[0];
      const geom = step ? noteGeom.get(step.domKey) : null;

      // Determine active sounding pitches for piano keyboard & HUD (supports stacked chords + LH grand staff)
      let soundingMidi = null;
      let soundingDeg = null;
      let soundingOct = 0;
      const activeKbdMidis = new Set();
      if (isActiveSong && step) {
        if (step.p === '-' || step.tieFromPrev) {
          for (let k = stepIdx - 1; k >= 0; k--) {
            if (timeline.steps[k].midi !== null) {
              soundingMidi = timeline.steps[k].midi;
              soundingDeg = timeline.steps[k].p;
              soundingOct = timeline.steps[k].oct;
              activeKbdMidis.add(soundingMidi);
              (timeline.steps[k].extraMidis || []).forEach((m) => activeKbdMidis.add(m));
              break;
            }
          }
        } else if (step.p !== '0' && step.midi !== null) {
          soundingMidi = step.midi;
          soundingDeg = step.p;
          soundingOct = step.oct;
          activeKbdMidis.add(soundingMidi);
          (step.extraMidis || []).forEach((m) => activeKbdMidis.add(m));
        }

        if (playbackState.accompaniment && timeline.leftSteps && timeline.leftSteps.length) {
          const lIdx = findStepAtBeat(timeline.leftSteps, Math.min(timeline.totalBeats - 1e-4, clampedBeat));
          const lStep = lIdx >= 0 ? timeline.leftSteps[lIdx] : null;
          if (lStep && lStep.p !== '0') {
            if (lStep.p === '-' || lStep.tieFromPrev) {
              for (let k = lIdx - 1; k >= 0; k--) {
                if (timeline.leftSteps[k].midi !== null) {
                  activeKbdMidis.add(timeline.leftSteps[k].midi);
                  (timeline.leftSteps[k].extraMidis || []).forEach((m) => activeKbdMidis.add(m));
                  break;
                }
              }
            } else if (lStep.midi !== null) {
              activeKbdMidis.add(lStep.midi);
              (lStep.extraMidis || []).forEach((m) => activeKbdMidis.add(m));
            }
          }
        }
      }

      // Smoothly update camera scroll towards current line
      const targetScroll = getTargetScrollY(step ? step.lineIdx : 0);
      const alpha = 1 - Math.exp(-8.5 * dt);
      cameraScrollY += (targetScroll - cameraScrollY) * alpha;
      if (Math.abs(targetScroll - cameraScrollY) < 0.25) cameraScrollY = targetScroll;

      // 1. Blit pre-rendered Xuan Paper / Ink background
      ctx.drawImage(bgCanvas, 0, 0);

      const s = layout.s;

      // 2. Top Header Card
      ctx.save();
      roundRectPath(ctx, layout.padX, layout.headerY, layout.contentW, layout.headerH, Math.round(16 * s));
      ctx.fillStyle = palette.bgElevated;
      ctx.shadowColor = palette.shadow;
      ctx.shadowBlur = Math.round(16 * s);
      ctx.shadowOffsetY = Math.round(4 * s);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = Math.max(1, 1.5 * s);
      ctx.stroke();
      ctx.restore();

      // Header contents
      const hPadX = Math.round(28 * s);
      const hLeft = layout.padX + hPadX;
      const hRight = layout.padX + layout.contentW - hPadX;
      const hCenterX = layout.width / 2;

      if (layout.isPortrait) {
        // Portrait Header: Title centered top, Seal + Key + Credits + Beat dots on row 2
        const sealSize = Math.round(46 * s);
        const sealX = hLeft;
        const sealY = layout.headerY + Math.round(26 * s);
        roundRectPath(ctx, sealX, sealY, sealSize, sealSize, Math.round(9 * s));
        ctx.fillStyle = palette.primary;
        ctx.fill();
        ctx.fillStyle = palette.primaryFg;
        ctx.font = `700 ${Math.round(26 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('韵', sealX + sealSize / 2, sealY + sealSize / 2 + 1 * s);

        // Song Title
        ctx.fillStyle = palette.fg;
        ctx.font = `700 ${Math.round(46 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const spacedTitle = song.title.length <= 5 ? song.title.split('').join(' ') : song.title;
        ctx.fillText(spacedTitle, hCenterX, layout.headerY + Math.round(52 * s));

        // Subtitle
        ctx.fillStyle = palette.fgMuted;
        ctx.font = `500 ${Math.round(21 * s)}px ${FONT_SANS}`;
        ctx.fillText(song.subtitle || `${song.composer} 曲`, hCenterX, layout.headerY + Math.round(102 * s));

        // Hairline divider
        const divY = layout.headerY + Math.round(134 * s);
        ctx.beginPath();
        ctx.moveTo(hLeft, divY);
        ctx.lineTo(hRight, divY);
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = Math.max(1, 1.2 * s);
        ctx.stroke();

        // Bottom metadata row inside header
        const rowY = layout.headerY + Math.round(169 * s);
        ctx.fillStyle = palette.fg;
        ctx.font = `700 ${Math.round(22 * s)}px ${FONT_NUM}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const activeKeyLabel = step ? (step.keyLabel + stringSuffix) : songKeySummary;
        ctx.fillText(`${activeKeyLabel}  ${song.timeSignature.beats}/${song.timeSignature.beatValue}`, hLeft, rowY);

        ctx.fillStyle = palette.fgMuted;
        ctx.font = `500 ${Math.round(20 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        const credits = song.lyricist
          ? `${song.composer} 曲 · ${song.lyricist} 词`
          : (song.arranger ? `${song.composer} 曲 · ${song.arranger} 改编` : `${song.composer} 曲`);
        ctx.fillText(credits, hCenterX, rowY);

        // Beat indicator on right
        let activeBeatInBar = -1;
        if (isActiveSong) activeBeatInBar = Math.floor(clampedBeat) % beatCount;
        else if (isCountIn) activeBeatInBar = Math.floor((timeSec - audioRender.leadInSec) / secPerBeat) % beatCount;
        drawBeatHud(ctx, hRight, rowY, beatCount, beatLabels, activeBeatInBar, palette, s * 1.15);
      } else {
        // Landscape Header: Left (Seal + Key/Time + Section), Center (Title + Subtitle), Right (Credits + Beat HUD)
        const hMidY = layout.headerY + layout.headerH / 2;
        const sealSize = Math.round(48 * s);
        const sealY = hMidY - sealSize / 2;
        roundRectPath(ctx, hLeft, sealY, sealSize, sealSize, Math.round(10 * s));
        ctx.fillStyle = palette.primary;
        ctx.fill();
        ctx.fillStyle = palette.primaryFg;
        ctx.font = `700 ${Math.round(27 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('韵', hLeft + sealSize / 2, hMidY + 1 * s);

        const infoX = hLeft + sealSize + Math.round(18 * s);
        const activeKeyLabel = step ? (step.keyLabel + stringSuffix) : songKeySummary;
        ctx.fillStyle = palette.fg;
        ctx.font = `700 ${Math.round(23 * s)}px ${FONT_NUM}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(`${activeKeyLabel}   ${song.timeSignature.beats}/${song.timeSignature.beatValue}`, infoX, hMidY - Math.round(4 * s));

        ctx.fillStyle = palette.fgMuted;
        ctx.font = `500 ${Math.round(17 * s)}px ${FONT_SANS}`;
        const secMeta = step ? `${step.secName} · 第 ${step.barId}/${timeline.totalBars} 小节` : `${timeline.totalBars} 小节`;
        ctx.fillText(secMeta, infoX, hMidY + Math.round(24 * s));

        // Center Title & Subtitle
        ctx.fillStyle = palette.fg;
        ctx.font = `700 ${Math.round(38 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const spacedTitle = song.title.length <= 5 ? song.title.split('').join(' ') : song.title;
        ctx.fillText(spacedTitle, hCenterX, hMidY + Math.round(4 * s));

        ctx.fillStyle = palette.fgMuted;
        ctx.font = `500 ${Math.round(16 * s)}px ${FONT_SANS}`;
        ctx.fillText(song.subtitle || '', hCenterX, hMidY + Math.round(32 * s));

        // Right Credits + Beat Dots
        ctx.fillStyle = palette.fgMuted;
        ctx.font = `500 ${Math.round(17 * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        const credits = song.lyricist
          ? `${song.composer} 曲  ·  ${song.lyricist} 词`
          : (song.arranger ? `${song.composer} 曲  ·  ${song.arranger} 改编` : `${song.composer} 曲`);
        ctx.fillText(credits, hRight, hMidY - Math.round(8 * s));

        let activeBeatInBar = -1;
        if (isActiveSong) activeBeatInBar = Math.floor(clampedBeat) % beatCount;
        else if (isCountIn) activeBeatInBar = Math.floor((timeSec - audioRender.leadInSec) / secPerBeat) % beatCount;
        drawBeatHud(ctx, hRight, hMidY + Math.round(20 * s), beatCount, beatLabels, activeBeatInBar, palette, s);
      }

      // 3. Live Karaoke Lyric Strip
      roundRectPath(ctx, layout.padX, layout.lyricY, layout.contentW, layout.lyricBarH, Math.round(12 * s));
      ctx.fillStyle = palette.bgElevated;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = Math.max(1, 1.2 * s);
      ctx.stroke();

      const lyricMidY = layout.lyricY + layout.lyricBarH / 2;
      if (isCountIn) {
        const ciIdx = Math.min(audioRender.countInBeats, Math.floor((timeSec - audioRender.leadInSec) / secPerBeat) + 1);
        ctx.fillStyle = palette.primary;
        ctx.font = `700 ${Math.round((layout.isPortrait ? 30 : 24) * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`预备拍  ${ciIdx} / ${audioRender.countInBeats}`, hCenterX, lyricMidY);
      } else if (isLeadIn) {
        ctx.fillStyle = palette.fgMuted;
        ctx.font = `600 ${Math.round((layout.isPortrait ? 28 : 22) * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`《${song.title}》 · ${timbreShort} · ${playbackState.bpm} BPM`, hCenterX, lyricMidY);
      } else if (isTail) {
        ctx.fillStyle = palette.fgMuted;
        ctx.font = `600 ${Math.round((layout.isPortrait ? 28 : 22) * s)}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('演奏完毕 · 感谢聆听', hCenterX, lyricMidY);
      } else if (step) {
        const phraseSteps = phraseLyricsMap.get(`${step.secIdx}_${step.lineIdx}`) || [];
        if (!phraseSteps.length) {
          ctx.fillStyle = palette.fg;
          ctx.font = `600 ${Math.round((layout.isPortrait ? 26 : 21) * s)}px ${FONT_SERIF}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let label;
          if (step.isInterlude) {
            label = step.branch === 'v2' ? '（2段长音过门）' : '（1段过门伴奏）';
          } else {
            const stacLabel = song.grandStaff ? '【顿音】' : '【跳弓 / 顿音】';
            const techTag = step.pizz ? '【拨奏】' : (step.staccato ? stacLabel : '');
            label = techTag + (song.lines[step.lineIdx]?.label || `${step.secName} · 第 ${step.barId} 小节`);
          }
          ctx.fillText(label, hCenterX, lyricMidY);
        } else {
          // Measure and center karaoke characters
          let activeLyricStep = null;
          for (const ls of phraseSteps) {
            if (ls.stepIdx <= stepIdx) activeLyricStep = ls;
          }
          const baseFontSize = Math.round((layout.isPortrait ? 32 : 24) * s);
          const activeFontSize = Math.round(baseFontSize * 1.12);
          const charGap = Math.round(10 * s);
          const tokens = phraseSteps.map((ls) => {
            const isCur = !step.isInterlude && activeLyricStep && ls.stepIdx === activeLyricStep.stepIdx;
            const isPast = ls.stepIdx < stepIdx && !isCur;
            ctx.font = `${isCur ? 700 : 500} ${isCur ? activeFontSize : baseFontSize}px ${FONT_SERIF}`;
            const w = ctx.measureText(ls.ly).width;
            return { text: ls.ly, w, isCur, isPast };
          });
          const totalW = tokens.reduce((acc, t) => acc + t.w, 0) + Math.max(0, tokens.length - 1) * charGap;
          let drawX = hCenterX - totalW / 2;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          tokens.forEach((tok) => {
            ctx.font = `${tok.isCur ? 700 : 500} ${tok.isCur ? activeFontSize : baseFontSize}px ${FONT_SERIF}`;
            ctx.fillStyle = tok.isCur ? palette.primary : (tok.isPast ? palette.fg : palette.fgFaint);
            ctx.globalAlpha = tok.isPast ? 0.72 : 1;
            ctx.fillText(tok.text, drawX, lyricMidY);
            ctx.globalAlpha = 1;
            drawX += tok.w + charGap;
          });
        }
      }

      // 4. Score Viewport (Clipped Smooth Camera Region)
      ctx.save();
      ctx.beginPath();
      ctx.rect(layout.vpX - Math.round(8 * s), layout.vpY, layout.vpW + Math.round(16 * s), layout.vpH);
      ctx.clip();

      const activeLineIdx = (isActiveSong && step) ? step.lineIdx : -1;
      const activeBranch = step ? step.branch : 'v1';

      for (let i = 0; i < layout.lineCards.length; i++) {
        const lc = layout.lineCards[i];
        const cardY = layout.vpY + lc.y - cameraScrollY;
        if (cardY + lc.h < layout.vpY - 20 || cardY > layout.vpY + layout.vpH + 20) continue;

        const isPlayingLine = i === activeLineIdx;

        // Card container
        roundRectPath(ctx, layout.padX, cardY, layout.contentW, lc.h, Math.round(14 * s));
        ctx.fillStyle = palette.bgElevated;
        ctx.fill();
        ctx.strokeStyle = isPlayingLine ? palette.primary : palette.border;
        ctx.lineWidth = isPlayingLine ? Math.max(2, 2.4 * s) : Math.max(1, 1.2 * s);
        ctx.stroke();

        // Line label
        ctx.fillStyle = isPlayingLine ? palette.primary : palette.fgMuted;
        ctx.font = `${isPlayingLine ? 700 : 500} ${Math.round((layout.isPortrait ? 18 : 15) * s)}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(lc.label, layout.padX + layout.cardPadX, cardY + layout.cardPadTop + Math.round((layout.isPortrait ? 17 : 15) * s));

        const svgTopY = cardY + lc.svgOffsetY;

        // Dynamic Layer UNDER ink: cursorBand highlight pill
        let cursorOverlay = null;
        if (isPlayingLine && geom && step) {
          const frac = Math.min(1, Math.max(0, (clampedBeat - step.startBeat) / Math.max(0.001, step.d)));
          const xPos = geom.xStart + (geom.xEnd - geom.xStart) * frac;

          const bx = lc.svgX + geom.xStart * lc.svgScale;
          const by = svgTopY + geom.yBandTop * lc.svgScale;
          const bw = Math.max(16, geom.xEnd - geom.xStart) * lc.svgScale;
          const bh = Math.max(24, geom.yBandBot - geom.yBandTop) * lc.svgScale;

          roundRectPath(ctx, bx, by, bw, bh, Math.round(7 * lc.svgScale));
          ctx.fillStyle = palette.primarySoft;
          ctx.fill();

          cursorOverlay = { frac, xPos };
        }

        // Static Ink Layer: Blit pre-rasterized transparent SVG bitmap
        const cache = rasterCache[i];
        const bmp = lc.hasSplit
          ? (activeBranch === 'v2' ? cache.v2 : cache.v1)
          : cache.default;
        ctx.drawImage(bmp, lc.svgX, svgTopY, lc.svgDrawW, lc.svgDrawH);

        // Dynamic Layer OVER ink: crisp vermilion sweep line + bouncing beat ball
        if (cursorOverlay && geom && step) {
          const { frac, xPos } = cursorOverlay;
          const lineX = lc.svgX + xPos * lc.svgScale;
          const lineY1 = svgTopY + (geom.yBandTop - 2) * lc.svgScale;
          const lineY2 = svgTopY + (geom.yBandBot + 2) * lc.svgScale;

          // Sweep cursor vertical line
          ctx.beginPath();
          ctx.moveTo(lineX, lineY1);
          ctx.lineTo(lineX, lineY2);
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = Math.max(2.2, 2.6 * lc.svgScale);
          ctx.lineCap = 'round';
          ctx.stroke();

          // Bouncing beat ball
          if (showBall) {
            const nextStep = timeline.steps[stepIdx + 1];
            const nextGeom = (nextStep && nextStep.lineIdx === step.lineIdx && nextStep.branch === step.branch)
              ? noteGeom.get(nextStep.domKey)
              : null;
            const bx0 = geom.x;
            const bx1 = nextGeom ? nextGeom.x : geom.xEnd;
            const ballSvgX = bx0 + (bx1 - bx0) * frac;
            const arcH = step.p === '0' ? 8 : Math.min(geom.ballArcMax, 10 + step.d * 9);
            const ballSvgY = Math.max(8, geom.yBallBase - Math.sin(Math.PI * frac) * arcH);

            const ballX = lc.svgX + ballSvgX * lc.svgScale;
            const ballY = svgTopY + ballSvgY * lc.svgScale;
            const ballR = Math.max(4.5, 5.6 * lc.svgScale);

            // Soft halo
            ctx.beginPath();
            ctx.arc(ballX, ballY, ballR * 1.65, 0, Math.PI * 2);
            ctx.fillStyle = palette.primaryGlow;
            ctx.fill();

            // Solid vermilion orb
            ctx.beginPath();
            ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
            ctx.fillStyle = palette.primary;
            ctx.fill();
            ctx.strokeStyle = palette.bgElevated;
            ctx.lineWidth = Math.max(1.5, 1.8 * lc.svgScale);
            ctx.stroke();
          }
        }
      }

      // Clean alpha-matched fade edge at top/bottom of viewport when scrolled
      const fadeH = Math.round(28 * s);
      if (cameraScrollY > 4) {
        const topFade = ctx.createLinearGradient(0, layout.vpY, 0, layout.vpY + fadeH);
        topFade.addColorStop(0, palette.bg);
        topFade.addColorStop(1, palette.bgTransparent);
        ctx.fillStyle = topFade;
        ctx.fillRect(layout.vpX - 8, layout.vpY, layout.vpW + 16, fadeH);
      }
      if (cameraScrollY < maxScrollY - 4) {
        const botFade = ctx.createLinearGradient(0, layout.vpY + layout.vpH - fadeH, 0, layout.vpY + layout.vpH);
        botFade.addColorStop(0, palette.bgTransparent);
        botFade.addColorStop(1, palette.bg);
        ctx.fillStyle = botFade;
        ctx.fillRect(layout.vpX - 8, layout.vpY + layout.vpH - fadeH, layout.vpW + 16, fadeH);
      }
      ctx.restore();

      // 5. Optional Live Piano Keyboard Strip
      if (showKeyboard && layout.keyboardH > 0) {
        roundRectPath(ctx, layout.padX, layout.keyboardY, layout.contentW, layout.keyboardH, Math.round(12 * s));
        ctx.fillStyle = palette.bgElevated;
        ctx.fill();
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = Math.max(1, 1.2 * s);
        ctx.stroke();

        const kpX = layout.padX + Math.round(18 * s);
        const kpY = layout.keyboardY + Math.round(10 * s);
        const kpW = layout.contentW - Math.round(36 * s);
        const kpH = layout.keyboardH - Math.round(20 * s);
        drawPianoKeyboardCanvas(ctx, kpX, kpY, kpW, kpH, activeKbdMidis, palette, kbdMinMidi, kbdMaxMidi);
      }

      // 6. Footer Progress Bar + Active Pitch + Watermark
      const progress = timeline.totalBeats > 0 ? Math.min(1, Math.max(0, clampedBeat / timeline.totalBeats)) : 0;
      const barY = layout.footerY + Math.round(10 * s);
      const barH = Math.max(5, Math.round(7 * s));
      roundRectPath(ctx, layout.padX, barY, layout.contentW, barH, barH / 2);
      ctx.fillStyle = palette.bgSubtle;
      ctx.fill();

      if (progress > 0) {
        roundRectPath(ctx, layout.padX, barY, Math.max(barH, layout.contentW * progress), barH, barH / 2);
        ctx.fillStyle = palette.primary;
        ctx.fill();
      }

      // Section tick marks on progress bar
      timeline.sections.forEach((sec, idx) => {
        if (idx === 0 || timeline.totalBeats <= 0) return;
        const mx = layout.padX + (sec.startBeat / timeline.totalBeats) * layout.contentW;
        ctx.fillStyle = palette.bgElevated;
        ctx.fillRect(mx - 1, barY, 2, barH);
      });

      const metaY = barY + barH + Math.round((layout.isPortrait ? 34 : 26) * s);
      ctx.font = `600 ${Math.round((layout.isPortrait ? 20 : 16) * s)}px ${FONT_MONO}`;
      ctx.fillStyle = palette.fgMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const elapsedSec = Math.max(0, Math.min(audioRender.songDurSec, songTime));
      ctx.fillText(`${formatClock(elapsedSec)} / ${formatClock(audioRender.songDurSec)}`, layout.padX, metaY);

      // Center pitch / timbre readout
      ctx.textAlign = 'center';
      ctx.font = `600 ${Math.round((layout.isPortrait ? 20 : 16) * s)}px ${FONT_SANS}`;
      let centerInfo = `${timbreShort} · ${playbackState.bpm} BPM`;
      if (soundingMidi !== null && soundingDeg) {
        const octMark = soundingOct <= -2 ? '̤' : (soundingOct === -1 ? '̣' : (soundingOct === 1 ? '̇' : (soundingOct >= 2 ? '̈' : '')));
        centerInfo = `音高 ${soundingDeg}${octMark} ${SOLFEGE_NAME[soundingDeg] || ''} (${midiToName(soundingMidi)})  ·  ${timbreShort}`;
      }
      ctx.fillStyle = palette.fgMuted;
      ctx.fillText(centerInfo, hCenterX, metaY);

      // Right Watermark
      if (watermarkText) {
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.fgFaint;
        ctx.font = `600 ${Math.round((layout.isPortrait ? 20 : 16) * s)}px ${FONT_SERIF}`;
        ctx.fillText(watermarkText, layout.padX + layout.contentW, metaY);
      }
    };

    // Phase 4: Configure Mediabunny Output & Encode Audio + Video
    onProgress({ phase: 'encode', progress: 0.24, message: '封装高品质立体声音轨…' });

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const videoSource = new CanvasSource(canvas, {
      codec: 'avc',
      bitrate: videoBitrate,
      keyFrameInterval: 2,
    });
    const audioSource = new AudioBufferSource({
      codec: 'aac',
      bitrate: audioBitrate,
    });

    output.addVideoTrack(videoSource, { frameRate: fps });
    output.addAudioTrack(audioSource);
    output.setMetadataTags({
      title: song.title,
      artist: song.composer,
      comment: watermarkText || '韵谱 · 动态简谱馆 (Jianpu Live)',
    });

    await output.start();

    try {
      // Encode entire stereo audio buffer upfront
      await audioSource.add(audioRender.audioBuffer);
      audioSource.close();
      checkAbort();

      // Encode video frames deterministically
      const totalFrames = Math.max(1, Math.ceil(audioRender.totalSec * fps));
      const frameDuration = 1 / fps;
      const tStartEncode = performance.now();

      for (let f = 0; f < totalFrames; f++) {
        checkAbort();
        const ts = f * frameDuration;
        renderFrame(ts, frameDuration);
        await videoSource.add(ts, frameDuration);

        // Update progress and yield periodically so UI stays responsive
        if (f % 8 === 0 || f === totalFrames - 1) {
          const frac = (f + 1) / totalFrames;
          const elapsed = (performance.now() - tStartEncode) / 1000;
          const speed = elapsed > 0.25 ? (ts / elapsed) : 0;
          const speedNote = speed > 0.1 ? `（${speed.toFixed(1)}× 实时速度）` : '';
          onProgress({
            phase: 'encode',
            progress: 0.26 + frac * 0.69,
            message: `正在编码视频帧 ${f + 1} / ${totalFrames} ${speedNote}`,
          });
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      videoSource.close();
      onProgress({ phase: 'finalize', progress: 0.96, message: '写入 MP4 封装头（Fast-Start）…' });
      await output.finalize();
    } catch (err) {
      try { await output.cancel(); } catch (_) {}
      throw err;
    }

    onProgress({ phase: 'done', progress: 1, message: 'MP4 导出完成！' });

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const aspectTag = preset.orientation === 'portrait' ? '竖屏' : '横屏';
    const resTag = Math.min(preset.width, preset.height);
    const keyTag = playbackState.transpose
      ? `_${(uniqueKeys.length > 1 ? `1=${uniqueKeys.join('-')}` : `1=${uniqueKeys[0]}`).replace(/[♯]/g, '#').replace(/[♭]/g, 'b')}`
      : '';
    const filename = `${song.title}${keyTag}_${aspectTag}_${resTag}p_${playbackState.bpm}bpm.mp4`;

    return {
      blob,
      filename,
      width: preset.width,
      height: preset.height,
      fps,
      durationSec: audioRender.totalSec,
      sizeBytes: blob.size,
      usedWasmAac: !nativeAac,
    };
  } finally {
    // Release GPU ImageBitmaps cleanly
    rasterCache.forEach((entry) => {
      if (entry.default && typeof entry.default.close === 'function') entry.default.close();
      if (entry.v1 && typeof entry.v1.close === 'function') entry.v1.close();
      if (entry.v2 && typeof entry.v2.close === 'function') entry.v2.close();
    });
  }
}

function drawBeatHud(ctx, rightX, centerY, beatCount, beatLabels, activeBeatInBar, palette, s) {
  const dotR = Math.max(4, 5.5 * s);
  const weakR = Math.max(3.2, 4.4 * s);
  const itemGap = Math.round(14 * s);
  const labelDotGap = Math.round(6 * s);

  ctx.font = `600 ${Math.round(15 * s)}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Measure items left-to-right so we can right-align the whole pill cleanly
  const items = [];
  let totalW = 0;
  for (let i = 0; i < beatCount; i++) {
    const lbl = beatLabels[i] || String(i + 1);
    const lw = ctx.measureText(lbl).width;
    const r = i === 0 ? dotR : weakR;
    const w = lw + labelDotGap + r * 2;
    items.push({ lbl, lw, r, isStrong: i === 0, lit: activeBeatInBar === i });
    totalW += w + (i > 0 ? itemGap : 0);
  }

  const pillPadX = Math.round(14 * s);
  const pillH = Math.round(30 * s);
  const pillW = totalW + pillPadX * 2;
  const pillX = rightX - pillW;

  roundRectPath(ctx, pillX, centerY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = Math.max(1, 1 * s);
  ctx.stroke();

  let cx = pillX + pillPadX;
  items.forEach((it, idx) => {
    if (idx > 0) cx += itemGap;
    ctx.fillStyle = it.lit ? (it.isStrong ? palette.primary : palette.gold) : palette.fgMuted;
    ctx.fillText(it.lbl, cx, centerY);
    cx += it.lw + labelDotGap + it.r;

    const r = it.lit ? it.r * 1.24 : it.r;
    ctx.beginPath();
    ctx.arc(cx, centerY, r, 0, Math.PI * 2);
    ctx.fillStyle = it.lit ? (it.isStrong ? palette.primary : palette.gold) : palette.borderStrong;
    ctx.fill();
    cx += it.r;
  });
}
