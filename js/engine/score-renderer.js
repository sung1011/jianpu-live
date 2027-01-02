// ============================================================================
// Precision SVG Jianpu Score Engraving Engine + Mini Motif + Piano Keyboard
// ============================================================================

import { midiToName, midiToFreq } from './music-theory.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== null) el.textContent = text;
  return el;
}

function noteWeight(n) {
  let w = 0.56 + Math.pow(n.d, 0.52) * 0.85;
  if (n.dot) w += 0.36;
  if (n.gr) w += 0.34;
  if (n.acc) w += 0.22;
  if (n.p === '-') w = 0.92;
  return w;
}

function computeBarWeight(bar) {
  if (bar.split) {
    return bar.split.v1.reduce((s, n) => s + noteWeight(n), 0) + 1.05;
  }
  if (bar.splitBeat1) {
    const w1 = bar.splitBeat1.v1.reduce((s, n) => s + noteWeight(n), 0) + 0.75;
    const w2 = bar.tailNotes.reduce((s, n) => s + noteWeight(n), 0);
    return w1 + w2 + 0.45;
  }
  const rhW = bar.notes.reduce((s, n) => s + noteWeight(n), 0) + 0.35;
  if (Array.isArray(bar.leftNotes)) {
    const lhW = bar.leftNotes.reduce((s, n) => s + noteWeight(n), 0) + 0.35;
    const has16th = bar.notes.some((n) => (n.u || 0) >= 2) || bar.leftNotes.some((n) => (n.u || 0) >= 2);
    return Math.max(rhW, lhW, 3.6) + (has16th ? 0.95 : 0);
  }
  return rhW;
}

export function renderSongScore(song, containerEl, { onNoteClick, onToggleLoop }) {
  containerEl.innerHTML = '';
  const noteGeom = new Map();
  const lineUIs = [];
  const beatsPerBar = song.timeSignature?.beats || 2;

  song.lines.forEach((line, lineIdx) => {
    const isSplitLine = !!line.hasSplit;
    const isGrandStaff = line.bars.some((b) => Array.isArray(b.leftNotes));
    const hasLyrics = !isGrandStaff && line.bars.some((bar) => {
      const seq = bar.notes || bar.tailNotes || [];
      return seq.some((n) => !!n.ly);
    });
    const VB_W = 920;
    const VB_H = isGrandStaff ? 204 : (isSplitLine ? 182 : (hasLyrics ? 138 : 120));

    const card = document.createElement('div');
    card.className = 'line-card';
    card.dataset.lineIdx = String(lineIdx);

    const head = document.createElement('div');
    head.className = 'line-head';
    const leftTag = document.createElement('span');
    leftTag.className = 'line-label';
    leftTag.textContent = line.label || `第 ${lineIdx + 1} 行`;

    const loopBtn = document.createElement('button');
    loopBtn.type = 'button';
    loopBtn.className = 'btn btn-sm';
    loopBtn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg><span>循环本行</span>`;
    loopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onToggleLoop) onToggleLoop(lineIdx);
    });

    head.appendChild(leftTag);
    head.appendChild(loopBtn);
    card.appendChild(head);

    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'line-scroll';

    const svg = svgEl('svg', {
      viewBox: `0 0 ${VB_W} ${VB_H}`,
      class: 'line-svg',
    });

    const layerUnder = svgEl('g');
    const layerMusic = svgEl('g');
    const layerOver = svgEl('g');
    svg.appendChild(layerUnder);
    svg.appendChild(layerMusic);
    svg.appendChild(layerOver);

    const branchV1Els = [];
    const branchV2Els = [];

    const PAD_L = isGrandStaff ? 28 : 16;
    const PAD_R = 16;
    const usableW = VB_W - PAD_L - PAD_R;
    const barWeights = line.bars.map(computeBarWeight);
    const totalWeight = barWeights.reduce((a, b) => a + b, 0);

    const yMain = isGrandStaff ? 62 : (isSplitLine ? 84 : (hasLyrics ? 72 : 76));
    const yLower = 158;
    const yV1 = 58;
    const yV2 = 120;
    const yLyric = isSplitLine ? 162 : 120;
    const yBarTop = isGrandStaff ? 32 : (isSplitLine ? 36 : (hasLyrics ? 42 : 44));
    const yBarBot = isGrandStaff ? 174 : (isSplitLine ? 132 : (hasLyrics ? 92 : 94));

    // Piano Grand-Staff Curly Brace { on left edge
    if (isGrandStaff) {
      const bx = PAD_L - 10;
      const yMid = (yBarTop + yBarBot) / 2;
      layerMusic.appendChild(svgEl('path', {
        d: `M ${bx + 4} ${yBarTop} C ${bx - 5} ${yBarTop + 14}, ${bx + 2} ${yMid - 12}, ${bx - 7} ${yMid} C ${bx + 2} ${yMid + 12}, ${bx - 5} ${yBarBot - 14}, ${bx + 4} ${yBarBot}`,
        fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.85,
      }));
      layerMusic.appendChild(svgEl('line', {
        x1: PAD_L, y1: yBarTop, x2: PAD_L, y2: yBarBot,
        stroke: 'var(--fg)', 'stroke-width': 1.4, opacity: 0.85,
      }));
    }

    // Optional top section bracket (e.g., 1段A · 2段B♭)
    if (line.bracket) {
      const yBr = 14;
      const x1 = PAD_L + (line.bracket === 'start' ? 8 : 0);
      const x2 = VB_W - PAD_R;
      if (line.bracket === 'start') {
        layerMusic.appendChild(svgEl('text', {
          x: x1, y: yBr - 2, 'font-size': 12, 'font-weight': 600,
          fill: 'var(--primary)', class: 'score-bracket-label',
        }, line.bracketLabel || song.bracketLabel || ''));
        layerMusic.appendChild(svgEl('path', {
          d: `M ${x1} ${yBr + 7} L ${x1 + 5} ${yBr + 2} L ${x2} ${yBr + 2}`,
          fill: 'none', stroke: 'var(--fg-muted)', 'stroke-width': 1.3, opacity: 0.75,
        }));
      } else if (line.bracket === 'mid') {
        layerMusic.appendChild(svgEl('line', {
          x1: PAD_L, y1: yBr + 2, x2: x2, y2: yBr + 2,
          stroke: 'var(--fg-muted)', 'stroke-width': 1.3, opacity: 0.65,
        }));
      } else if (line.bracket === 'end') {
        layerMusic.appendChild(svgEl('path', {
          d: `M ${PAD_L} ${yBr + 2} L ${x2 - 5} ${yBr + 2} L ${x2} ${yBr + 8}`,
          fill: 'none', stroke: 'var(--fg-muted)', 'stroke-width': 1.3, opacity: 0.75,
        }));
      }
    }

    const barNoteCoords = new Map();
    let curX = PAD_L;

    line.bars.forEach((bar, bIdx) => {
      const bw = (barWeights[bIdx] / totalWeight) * usableW;
      const barX0 = curX;
      const barX1 = curX + bw;

      if (bar.leftBar === 'double') {
        layerMusic.appendChild(svgEl('line', { x1: barX0 + 2, y1: yBarTop, x2: barX0 + 2, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 1.5 }));
        layerMusic.appendChild(svgEl('line', { x1: barX0 + 6, y1: yBarTop, x2: barX0 + 6, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 1.5 }));
      } else if (bIdx > 0) {
        layerMusic.appendChild(svgEl('line', { x1: barX0, y1: yBarTop, x2: barX0, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 1.25, opacity: 0.75 }));
      }

      if (bIdx === 0) {
        layerMusic.appendChild(svgEl('text', {
          x: barX0 + (bar.leftBar === 'double' ? 10 : (isGrandStaff ? 4 : 2)),
          y: isGrandStaff ? 16 : (isSplitLine ? 28 : (yBarTop - 8)),
          'font-size': 12,
          fill: 'var(--fg-faint)',
        }, isGrandStaff ? `(${bar.id})` : `${bar.id}`));
      }

      const drawGlyphAt = (noteG, spec, cx, yPos, fontSize, underlineLevels, drawDotsUnderBeam) => {
        // Accidental (♯ / ♭)
        if (spec.acc) {
          const sym = (spec.acc === '#' || spec.acc === '♯') ? '♯' : '♭';
          noteG.appendChild(svgEl('text', {
            class: 'jianpu-num note-main-text',
            x: cx - (fontSize <= 20 ? 9 : 10), y: yPos - (fontSize <= 20 ? 10 : 12),
            'font-size': fontSize <= 20 ? 11 : 12, 'text-anchor': 'middle', fill: 'var(--fg)',
          }, sym));
        }

        // Main numeral or sustain dash
        if (spec.p === '-') {
          const dashLine = svgEl('line', {
            class: 'note-main-text',
            x1: cx - 7, y1: yPos - 8, x2: cx + 7, y2: yPos - 8,
            stroke: 'var(--fg)', 'stroke-width': 2.3, 'stroke-linecap': 'round',
          });
          dashLine.dataset.isDash = '1';
          noteG.appendChild(dashLine);
        } else {
          noteG.appendChild(svgEl('text', {
            class: 'jianpu-num note-main-text',
            x: cx, y: yPos, 'font-size': fontSize,
            'text-anchor': 'middle', fill: 'var(--fg)',
          }, spec.p));
        }

        // Octave dots (supports -3, -2, -1, +1, +2)
        const oct = spec.oct || 0;
        const dotR = fontSize <= 20 ? 1.85 : 2.2;
        const dotStep = fontSize <= 20 ? 4.4 : 5.2;
        if (oct < 0 && spec.p !== '-' && spec.p !== '0') {
          const baseDotY = drawDotsUnderBeam
            ? (yPos + 5.5 + (underlineLevels > 0 ? underlineLevels * 4.2 + 2.5 : 1.5))
            : (yPos + 4.8);
          for (let k = 0; k < Math.abs(oct); k++) {
            noteG.appendChild(svgEl('circle', {
              class: 'note-oct-dot',
              cx, cy: baseDotY + k * dotStep, r: dotR, fill: 'var(--fg)',
            }));
          }
        } else if (oct > 0 && spec.p !== '-' && spec.p !== '0') {
          const topBase = yPos - (fontSize <= 20 ? 19.5 : 23);
          for (let k = 0; k < oct; k++) {
            noteG.appendChild(svgEl('circle', {
              class: 'note-oct-dot',
              cx, cy: topBase - k * dotStep, r: dotR, fill: 'var(--fg)',
            }));
          }
        }
      };

      const renderSequence = (seq, xStart, xEnd, yBase, branchTag, parentGroup, keyPrefix, showLyrics, { beatAligned = false, staffRole = 'single' } = {}) => {
        const totalW = seq.reduce((s, n) => s + noteWeight(n), 0);
        const spanW = xEnd - xStart;
        let nx = xStart;
        const coords = [];
        let beatAccum = 0;
        const fontSize = staffRole !== 'single' ? 20 : (branchTag === 'shared' ? 24 : 21);

        seq.forEach((n, idx) => {
          let nX0;
          let nX1;
          let cx;
          if (beatAligned) {
            nX0 = xStart + (beatAccum / beatsPerBar) * spanW;
            nX1 = xStart + ((beatAccum + n.d) / beatsPerBar) * spanW;
            const slotW = nX1 - nX0;
            cx = nX0 + Math.min(18, slotW * 0.48);
          } else {
            const nw = (noteWeight(n) / totalW) * spanW;
            nX0 = nx;
            nX1 = nx + nw;
            cx = nX0 + nw * (n.gr ? 0.57 : 0.48);
          }
          const nw = nX1 - nX0;
          const domKey = `b${bar.id}_${keyPrefix}_${idx}`;
          const lowerSpecs = n.lower ? (Array.isArray(n.lower) ? n.lower : [n.lower]) : [];
          const hasStack = lowerSpecs.length > 0;
          const upperOctNeg = Math.max(0, -(n.oct || 0));
          const stackGap = upperOctNeg >= 2 ? 30 : 27;

          const noteG = svgEl('g', { class: 'note-group', 'data-dom-key': domKey });

          const padTop = hasStack ? (stackGap + 24) : (n.gr ? 34 : 25);
          const padBot = Math.max(22, 16 + Math.abs(Math.min(0, (hasStack ? (lowerSpecs[0].oct || 0) : (n.oct || 0)))) * 5);
          noteG.appendChild(svgEl('rect', {
            class: 'note-hover-bg',
            x: nX0 + 1,
            y: yBase - padTop,
            width: Math.max(12, nw - 2),
            height: padTop + padBot,
            rx: 6,
          }));

          // Grace note (倚音)
          if (n.gr) {
            const gx = cx - 14;
            const gy = yBase - 22;
            noteG.appendChild(svgEl('text', {
              class: 'jianpu-num note-grace-text',
              x: gx, y: gy, 'font-size': 13, 'text-anchor': 'middle', fill: 'var(--fg)',
            }, n.gr.p));
            noteG.appendChild(svgEl('line', {
              class: 'note-grace-stroke',
              x1: gx - 4.5, y1: gy + 2.5, x2: gx + 4.5, y2: gy + 2.5,
              stroke: 'var(--fg)', 'stroke-width': 1,
            }));
            noteG.appendChild(svgEl('line', {
              class: 'note-grace-stroke',
              x1: gx - 4.5, y1: gy + 5, x2: gx + 4.5, y2: gy + 5,
              stroke: 'var(--fg)', 'stroke-width': 1,
            }));
            noteG.appendChild(svgEl('path', {
              class: 'note-grace-stroke',
              d: `M ${gx} ${gy + 6} Q ${gx + 1} ${yBase - 6} ${cx - 6} ${yBase - 8}`,
              fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.15,
            }));
          }

          let topGlyphY = yBase;
          if (hasStack) {
            // Render bottom stacked note on baseline yBase (with beam & low dots underneath)
            const bottomSpec = lowerSpecs[lowerSpecs.length - 1];
            drawGlyphAt(noteG, bottomSpec, cx, yBase, fontSize, n.u || 0, true);
            // Render upper note(s) stacked upward
            const upperY = yBase - stackGap;
            drawGlyphAt(noteG, n, cx, upperY, fontSize, 0, false);
            topGlyphY = upperY;
          } else {
            drawGlyphAt(noteG, n, cx, yBase, fontSize, n.u || 0, true);
          }

          // Augmentation dot (·)
          if (n.dot) {
            noteG.appendChild(svgEl('circle', {
              class: 'note-dot-aug',
              cx: cx + (fontSize <= 20 ? 9.5 : (branchTag === 'shared' ? 11.5 : 10)),
              cy: yBase - 7.5,
              r: 2.1,
              fill: 'var(--fg)',
            }));
          }

          // Articulation & technique marks (staccato ▾, trill tr, text mark)
          const oct = n.oct || 0;
          const topClearY = topGlyphY - (fontSize <= 20 ? 20 : 24) - (oct > 0 ? oct * 5.2 + 3 : 0);
          if (n.staccato && n.p !== '-' && n.p !== '0') {
            noteG.appendChild(svgEl('polygon', {
              points: `${cx - 2.6},${topClearY - 5.2} ${cx + 2.6},${topClearY - 5.2} ${cx},${topClearY - 0.4}`,
              fill: 'var(--fg)', opacity: 0.85,
            }));
          }
          if (n.trill && n.p !== '-' && n.p !== '0') {
            noteG.appendChild(svgEl('text', {
              x: cx, y: Math.max(22, topClearY - (n.staccato ? 14 : 11)),
              'font-size': 11, 'font-style': 'italic', 'font-weight': 700,
              'text-anchor': 'middle', fill: 'var(--fg-muted)',
            }, 'tr'));
          }
          if (n.mark) {
            noteG.appendChild(svgEl('text', {
              x: cx, y: n.trill ? 14 : 19,
              'font-size': 11, 'font-weight': 700,
              'text-anchor': 'middle', fill: 'var(--primary)',
            }, n.mark));
          }

          // Lyrics
          let lyricEl = null;
          if (showLyrics && n.ly) {
            lyricEl = svgEl('text', {
              class: 'lyric-text',
              x: cx, y: yLyric, 'font-size': 17, 'text-anchor': 'middle',
              fill: 'var(--fg)',
            }, n.ly);
            parentGroup.appendChild(lyricEl);
          }

          noteG.addEventListener('click', (e) => {
            e.stopPropagation();
            if (onNoteClick) onNoteClick(domKey);
          });

          parentGroup.appendChild(noteG);

          const isSplitBranch = branchTag !== 'shared' && staffRole === 'single';
          const grandBandTop = hasStack && staffRole === 'rh' ? Math.min(yBarTop - 6, topGlyphY - 22) : (yBarTop - 6);
          const grandBallBase = hasStack && staffRole === 'rh' ? Math.max(14, topGlyphY - 22) : (yMain - 34);
          noteGeom.set(domKey, {
            lineIdx,
            barId: bar.id,
            domKey,
            branch: branchTag,
            x: cx,
            xStart: nX0,
            xEnd: nX1,
            y: yBase,
            yTop: topGlyphY - 24,
            yBandTop: isGrandStaff ? grandBandTop : (isSplitBranch ? (yBase - 24) : (yBarTop - 8)),
            yBandBot: isGrandStaff ? (yBarBot + 14) : (isSplitBranch ? (yBase + 24) : (yBarBot + 12)),
            yBallBase: isGrandStaff ? grandBallBase : (isSplitBranch ? (yBase - 21) : (yBase - 33)),
            ballArcMax: isGrandStaff ? (hasStack && staffRole === 'rh' ? 8 : 16) : (isSplitBranch ? 12 : 22),
            el: noteG,
            lyricEl,
          });
          barNoteCoords.set(`${bar.id}_${keyPrefix}_${idx}`, { x: cx, y: yBase, oct });
          coords.push({ n, cx, nX0, nX1, beatIdx: Math.floor(beatAccum + 1e-6) });

          beatAccum += n.d;
          nx = nX1;
        });

        // Beat-grouped beam underlines (levels 1, 2, 3)
        const halfW = fontSize <= 20 ? 6.2 : (branchTag === 'shared' ? 7.5 : 5.6);
        for (let level = 1; level <= 3; level++) {
          const yLine = yBase + 3.5 + (level - 1) * 4.0;
          let runStart = null;
          let runEnd = null;
          let prevBeat = null;

          const flushRun = () => {
            if (runStart !== null) {
              parentGroup.appendChild(svgEl('line', {
                x1: runStart, y1: yLine, x2: runEnd, y2: yLine,
                stroke: 'var(--fg)', 'stroke-width': 1.55, 'stroke-linecap': 'butt',
              }));
            }
            runStart = null;
            runEnd = null;
          };

          coords.forEach((c) => {
            if ((c.n.u || 0) >= level) {
              const leftEdge = c.cx - halfW;
              const rightEdge = c.cx + (c.n.dot ? (halfW + 4.5) : halfW);
              if (runStart !== null && c.beatIdx === prevBeat) {
                runEnd = rightEdge;
              } else {
                flushRun();
                runStart = leftEdge;
                runEnd = rightEdge;
                prevBeat = c.beatIdx;
              }
            } else {
              flushRun();
              prevBeat = null;
            }
          });
          flushRun();
        }

        return coords;
      };

      const drawSlur = (x1, x2, yArc, isTie = false) => {
        const span = Math.max(12, x2 - x1);
        const lift = Math.min(16, 6.5 + span * 0.075);
        const xm = (x1 + x2) / 2;
        layerMusic.appendChild(svgEl('path', {
          d: `M ${x1} ${yArc} Q ${xm} ${Math.max(4, yArc - lift)} ${x2} ${yArc}`,
          fill: 'none', stroke: 'var(--fg)', 'stroke-width': isTie ? 1.55 : 1.35,
          'stroke-linecap': 'round', opacity: 0.88,
        }));
      };

      const innerL = barX0 + (bar.leftBar === 'double' ? 11 : (isGrandStaff ? 8 : 5));
      const innerR = barX1 - (bar.rightBar === 'fine' ? 11 : (isGrandStaff ? 6 : 5));

      if (bar.split) {
        const px = innerL + 6;
        layerMusic.appendChild(svgEl('path', {
          d: `M ${px + 5} ${yV1 - 18} Q ${px - 6} ${(yV1 + yV2) / 2 - 4} ${px + 5} ${yV2 + 14}`,
          fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.5, opacity: 0.8,
        }));
        const g1 = svgEl('g', { class: 'branch-active' });
        const g2 = svgEl('g', { class: 'branch-active' });
        g1.appendChild(svgEl('text', { x: px + 6, y: yV1 - 19, 'font-size': 12, 'font-weight': 700, fill: 'var(--primary)' }, '1段'));
        g2.appendChild(svgEl('text', { x: px + 6, y: yV2 - 19, 'font-size': 12, 'font-weight': 700, fill: 'var(--fg-muted)' }, '2段'));
        renderSequence(bar.split.v1, px + 14, innerR, yV1, 'v1', g1, 'v1', false);
        renderSequence(bar.split.v2, px + 14, innerR, yV2, 'v2', g2, 'v2', false);
        layerMusic.appendChild(g1);
        layerMusic.appendChild(g2);
        branchV1Els.push(g1);
        branchV2Els.push(g2);
      } else if (bar.splitBeat1) {
        const splitW = (innerR - innerL) * 0.50;
        const xMid = innerL + splitW;
        const g1 = svgEl('g', { class: 'branch-active' });
        const g2 = svgEl('g', { class: 'branch-active' });
        g1.appendChild(svgEl('text', { x: innerL + 22, y: yV1 - 19, 'font-size': 12, 'font-weight': 700, fill: 'var(--primary)' }, '1段'));
        g2.appendChild(svgEl('text', { x: innerL + 4, y: yV2 - 19, 'font-size': 12, 'font-weight': 700, fill: 'var(--fg-muted)' }, '2段'));
        renderSequence(bar.splitBeat1.v1, innerL + 4, xMid - 10, yV1, 'v1', g1, 'v1', false);
        renderSequence(bar.splitBeat1.v2, innerL + 4, xMid - 10, yV2, 'v2', g2, 'v2', false);
        layerMusic.appendChild(g1);
        layerMusic.appendChild(g2);
        branchV1Els.push(g1);
        branchV2Els.push(g2);

        const px = xMid - 5;
        layerMusic.appendChild(svgEl('path', {
          d: `M ${px - 4} ${yV1 - 18} Q ${px + 7} ${(yV1 + yV2) / 2 - 4} ${px - 4} ${yV2 + 14}`,
          fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.5, opacity: 0.8,
        }));

        const tailCoords = renderSequence(bar.tailNotes, xMid + 6, innerR, yMain, 'shared', layerMusic, 'tail', true);
        (bar.tailSlurs || []).forEach(([i0, i1]) => {
          drawSlur(tailCoords[i0].cx, tailCoords[i1].cx, yMain - 24);
        });
      } else if (isGrandStaff) {
        const coords = renderSequence(bar.notes, innerL, innerR, yMain, 'shared', layerMusic, 'n', false, {
          beatAligned: true, staffRole: 'rh',
        });
        (bar.slurs || []).forEach(([i0, i1]) => {
          const spanSlice = coords.slice(i0, i1 + 1);
          const maxOct = Math.max(0, ...spanSlice.map((c) => c.n.oct || 0));
          const hasStac = spanSlice.some((c) => !!c.n.staccato);
          drawSlur(coords[i0].cx, coords[i1].cx, yMain - (22 + maxOct * 5 + (hasStac ? 6 : 0)));
        });
        if (Array.isArray(bar.leftNotes)) {
          renderSequence(bar.leftNotes, innerL, innerR, yLower, 'shared', layerMusic, 'lh', false, {
            beatAligned: true, staffRole: 'lh',
          });
        }
      } else {
        const coords = renderSequence(bar.notes, innerL, innerR, yMain, 'shared', layerMusic, 'n', true);
        (bar.slurs || []).forEach(([i0, i1]) => {
          const spanSlice = coords.slice(i0, i1 + 1);
          const hasInteriorGrace = coords.slice(i0 + 1, i1 + 1).some((c) => !!c.n.gr);
          const maxOct = Math.max(0, ...spanSlice.map((c) => c.n.oct || 0));
          const hasStac = spanSlice.some((c) => !!c.n.staccato);
          let clearance = 25 + maxOct * 5.5 + (hasStac ? 6 : 0);
          if (hasInteriorGrace) clearance = Math.max(clearance, 36);
          drawSlur(coords[i0].cx, coords[i1].cx, yMain - clearance);
        });
      }

      if (bIdx === line.bars.length - 1) {
        if (bar.rightBar === 'fine') {
          layerMusic.appendChild(svgEl('line', { x1: barX1 - 6, y1: yBarTop, x2: barX1 - 6, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 1.3 }));
          layerMusic.appendChild(svgEl('line', { x1: barX1 - 1.5, y1: yBarTop, x2: barX1 - 1.5, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 3.5 }));
        } else {
          layerMusic.appendChild(svgEl('line', { x1: barX1, y1: yBarTop, x2: barX1, y2: yBarBot, stroke: 'var(--fg)', 'stroke-width': 1.25, opacity: 0.75 }));
        }
      }

      curX = barX1;
    });

    (line.crossSlurs || []).forEach((cs) => {
      const p1 = barNoteCoords.get(`${cs.fromBar}_${cs.fromKey}`);
      const p2 = barNoteCoords.get(`${cs.toBar}_${cs.toKey}`);
      if (p1 && p2) {
        const maxOct = Math.max(0, p1.oct || 0, p2.oct || 0);
        const yArc = Math.min(p1.y, p2.y) - (27 + maxOct * 5.5);
        const span = p2.x - p1.x;
        const lift = Math.min(20, 9 + span * 0.07);
        layerMusic.appendChild(svgEl('path', {
          d: `M ${p1.x} ${yArc} Q ${(p1.x + p2.x) / 2} ${Math.max(4, yArc - lift)} ${p2.x} ${yArc}`,
          fill: 'none', stroke: 'var(--fg)', 'stroke-width': cs.isTie ? 1.65 : 1.4,
          'stroke-linecap': 'round', opacity: 0.9,
        }));
      }
    });

    const cursorBand = svgEl('rect', {
      x: 0, y: yBarTop - 8, width: 22, height: yBarBot - yBarTop + 20, rx: 6,
      fill: 'var(--primary-soft)',
      visibility: 'hidden',
      'pointer-events': 'none',
    });
    layerUnder.appendChild(cursorBand);

    const cursorLine = svgEl('line', {
      x1: 0, y1: yBarTop - 10, x2: 0, y2: yBarBot + 14,
      stroke: 'var(--primary)', 'stroke-width': 2.5, 'stroke-linecap': 'round',
      visibility: 'hidden',
      'pointer-events': 'none',
    });
    layerOver.appendChild(cursorLine);

    const ball = svgEl('circle', {
      cx: 0, cy: 20, r: 5.5,
      fill: 'var(--primary)',
      stroke: 'var(--bg-elevated)', 'stroke-width': 1.8,
      visibility: 'hidden',
      'pointer-events': 'none',
    });
    layerOver.appendChild(ball);

    scrollWrap.appendChild(svg);
    card.appendChild(scrollWrap);
    containerEl.appendChild(card);

    lineUIs.push({
      lineIdx,
      card,
      svg,
      scrollWrap,
      cursorLine,
      cursorBand,
      ball,
      branchV1Els,
      branchV2Els,
      loopBtn,
    });
  });

  return { noteGeom, lineUIs };
}

// Mini motif SVG for Home Library Song Cards (renders the opening 3-4 bars cleanly)
export function renderMiniMotifSvg(motifBars) {
  const hasLyrics = motifBars.some((b) => (b.notes || []).some((n) => !!n.ly));
  const W = 380;
  const H = 62;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-full block', style: 'width:100%;height:auto;display:block;' });
  const totalNotes = motifBars.reduce((s, b) => s + b.notes.length, 0);
  const padX = 12;
  const stepX = (W - padX * 2) / Math.max(1, totalNotes + motifBars.length * 0.45);
  let x = padX;
  const yBase = hasLyrics ? 34 : 39;

  motifBars.forEach((bar, bIdx) => {
    if (bIdx > 0) {
      svg.appendChild(svgEl('line', {
        x1: x - stepX * 0.16, y1: yBase - 20, x2: x - stepX * 0.16, y2: yBase + 10,
        stroke: 'var(--fg-muted)', 'stroke-width': 1.1, opacity: 0.6,
      }));
      x += stepX * 0.25;
    }
    const barCoords = [];
    bar.notes.forEach((n) => {
      const cx = x + stepX * 0.4;
      if (n.p === '-') {
        svg.appendChild(svgEl('line', {
          x1: cx - 5, y1: yBase - 6, x2: cx + 5, y2: yBase - 6,
          stroke: 'var(--fg)', 'stroke-width': 1.8, 'stroke-linecap': 'round',
        }));
      } else {
        svg.appendChild(svgEl('text', {
          class: 'jianpu-num', x: cx, y: yBase, 'font-size': 16, 'text-anchor': 'middle', fill: 'var(--fg)',
        }, n.p));
      }
      if (n.dot) {
        svg.appendChild(svgEl('circle', { cx: cx + 7.5, cy: yBase - 5, r: 1.5, fill: 'var(--fg)' }));
      }
      if (n.staccato && n.p !== '-' && n.p !== '0') {
        svg.appendChild(svgEl('polygon', {
          points: `${cx - 2},${yBase - 19} ${cx + 2},${yBase - 19} ${cx},${yBase - 15.5}`,
          fill: 'var(--primary)', opacity: 0.85,
        }));
      }
      if (n.u >= 1) {
        svg.appendChild(svgEl('line', { x1: cx - 5.5, y1: yBase + 3, x2: cx + (n.dot ? 9 : 5.5), y2: yBase + 3, stroke: 'var(--fg)', 'stroke-width': 1.2 }));
      }
      if (n.u >= 2) {
        svg.appendChild(svgEl('line', { x1: cx - 5.5, y1: yBase + 6, x2: cx + 5.5, y2: yBase + 6, stroke: 'var(--fg)', 'stroke-width': 1.2 }));
      }
      const oct = n.oct || 0;
      if (oct < 0 && n.p !== '-' && n.p !== '0') {
        svg.appendChild(svgEl('circle', { cx, cy: yBase + (n.u >= 2 ? 10.5 : (n.u ? 8.5 : 6)), r: 1.5, fill: 'var(--fg)' }));
      } else if (oct > 0 && n.p !== '-' && n.p !== '0') {
        svg.appendChild(svgEl('circle', { cx, cy: yBase - 16, r: 1.5, fill: 'var(--fg)' }));
      }
      if (n.ly) {
        svg.appendChild(svgEl('text', {
          class: 'lyric-text', x: cx, y: 55, 'font-size': 11.5, 'text-anchor': 'middle', fill: 'var(--fg-muted)',
        }, n.ly));
      }
      barCoords.push({ cx, oct });
      x += stepX;
    });
    (bar.slurs || []).forEach(([i0, i1]) => {
      const c1 = barCoords[i0];
      const c2 = barCoords[i1];
      if (c1 !== undefined && c2 !== undefined) {
        const liftUp = Math.max(c1.oct, c2.oct) > 0 ? 4 : 0;
        const yArc = yBase - 17 - liftUp;
        svg.appendChild(svgEl('path', {
          d: `M ${c1.cx} ${yArc} Q ${(c1.cx + c2.cx) / 2} ${yArc - 8} ${c2.cx} ${yArc}`,
          fill: 'none', stroke: 'var(--primary)', 'stroke-width': 1.15, opacity: 0.78,
        }));
      }
    });
  });

  return svg;
}

// Interactive Multi-Octave Live Piano Keyboard (supports single note or multi-note chords/both hands)
export function renderPianoKeyboard(svgElTarget, { minMidi = 57, maxMidi = 81, onKeyClick }) {
  svgElTarget.innerHTML = '';
  const keyMap = new Map();
  const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const whiteMidis = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (!isBlack(m)) whiteMidis.push(m);
  }
  const kw = 760 / whiteMidis.length;
  const labelFontSize = kw < 28 ? 9 : 12;
  const whiteX = new Map();

  whiteMidis.forEach((m, i) => {
    const x = i * kw;
    whiteX.set(m, x);
    const rect = svgEl('rect', {
      class: 'kbd-key-white',
      style: 'cursor:pointer;',
      x: x + 0.5, y: 2, width: kw - 1, height: 98, rx: 4,
    });
    rect.addEventListener('click', () => onKeyClick && onKeyClick(m));
    svgElTarget.appendChild(rect);
    svgElTarget.appendChild(svgEl('text', {
      x: x + kw / 2, y: 90, 'font-size': labelFontSize, 'text-anchor': 'middle',
      fill: 'var(--fg-faint)', 'pointer-events': 'none',
    }, midiToName(m)));
    keyMap.set(m, rect);
  });

  for (let m = minMidi; m <= maxMidi; m++) {
    if (isBlack(m)) {
      const prevWhiteX = whiteX.get(m - 1);
      if (prevWhiteX !== undefined) {
        const bw = kw * 0.62;
        const bx = prevWhiteX + kw - bw / 2;
        const rect = svgEl('rect', {
          class: 'kbd-key-black',
          style: 'cursor:pointer;',
          x: bx, y: 2, width: bw, height: 60, rx: 3,
        });
        rect.addEventListener('click', () => onKeyClick && onKeyClick(m));
        svgElTarget.appendChild(rect);
        keyMap.set(m, rect);
      }
    }
  }

  let activeMidis = [];
  return {
    highlight(midiOrList, infoEl) {
      for (const prev of activeMidis) {
        if (keyMap.has(prev)) keyMap.get(prev).classList.remove('kbd-key-active');
      }
      const nextList = Array.isArray(midiOrList)
        ? [...new Set(midiOrList.filter((m) => typeof m === 'number'))]
        : (typeof midiOrList === 'number' ? [midiOrList] : []);
      activeMidis = nextList;
      for (const m of activeMidis) {
        if (keyMap.has(m)) keyMap.get(m).classList.add('kbd-key-active');
      }
      if (infoEl) {
        if (activeMidis.length === 0) {
          infoEl.textContent = '--';
        } else if (activeMidis.length === 1) {
          const m = activeMidis[0];
          infoEl.textContent = `${midiToName(m)} (${Math.round(midiToFreq(m))} Hz)`;
        } else {
          const sorted = [...activeMidis].sort((a, b) => a - b);
          infoEl.textContent = sorted.map((m) => midiToName(m)).join(' + ');
        }
      }
    },
  };
}
