// ============================================================================
// Dual-Layer Resilient Audio Engine (Web Audio API + Pure-JS PCM WAV Synth)
// Supports 4 Timbres (京胡韵 / 竹笛 / 古筝 / 钢琴), Accompaniment & Metronome
// ============================================================================

import { midiToFreq } from './music-theory.js';

export const TIMBRE_OPTIONS = [
  { id: 'erhu',    label: '二胡醇厚（丝弦韵味·揉弦/拨弦）' },
  { id: 'jinghu',  label: '京胡戏韵（弓弦滑音·揉弦）' },
  { id: 'dizi',    label: '竹笛清音（气息·清越）' },
  { id: 'guzheng', label: '古筝弹拨（古韵·清脆）' },
  { id: 'piano',   label: '柔和钢琴（清晰·标准视唱）' },
];

export class ScoreAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbSend = null;
    this.noiseBuffer = null;
    this.webAudioFailed = false;
    this.onResumeCallback = null;
  }

  attachContext(ctx, { masterGainValue = 0.78 } = {}) {
    this.ctx = ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = masterGainValue;
    this.masterGain.connect(ctx.destination);

    // Lightweight stereo ambient delay (instant startup, zero ConvolverNode lag)
    try {
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.20;
      const dL = ctx.createDelay(0.5); dL.delayTime.value = 0.13;
      const dR = ctx.createDelay(0.5); dR.delayTime.value = 0.20;
      const fb = ctx.createGain(); fb.gain.value = 0.28;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      this.reverbSend.connect(lp);
      lp.connect(dL); lp.connect(dR);
      dL.connect(fb); fb.connect(dR);
      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner(); panL.pan.value = -0.35;
        const panR = ctx.createStereoPanner(); panR.pan.value = 0.35;
        dL.connect(panL); panL.connect(this.masterGain);
        dR.connect(panR); panR.connect(this.masterGain);
      } else {
        dL.connect(this.masterGain); dR.connect(this.masterGain);
      }
    } catch (_) {
      this.reverbSend = null;
    }

    try {
      const length = Math.floor(ctx.sampleRate * 0.25);
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    } catch (_) {
      this.noiseBuffer = null;
    }
  }

  _canSchedule() {
    const ctx = this.ctx;
    if (!ctx) return false;
    const isOffline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
    return isOffline || ctx.state === 'running';
  }

  ensureContext() {
    if (this.webAudioFailed) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) {
          this.webAudioFailed = true;
          return null;
        }
        const ctx = new AC();
        this.attachContext(ctx);
        ctx.onstatechange = () => {
          if (this.ctx && this.ctx.state === 'running' && this.onResumeCallback) {
            this.onResumeCallback();
          }
        };
      }

      if (this.ctx.state === 'suspended') {
        try {
          const silent = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
        } catch (_) {}
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.onResumeCallback) this.onResumeCallback();
          }).catch(() => {});
        }
      }
      return this.ctx;
    } catch (_) {
      this.webAudioFailed = true;
      return null;
    }
  }

  triggerMelodyNote(timbre, midi, graceMidi, startTime, durSec, velocity = 0.36, opts = {}) {
    if (!this._canSchedule() || midi === null || durSec <= 0.01) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const graceFreq = graceMidi !== null ? midiToFreq(graceMidi) : null;
    const graceLen = graceFreq ? Math.min(0.095, durSec * 0.28) : 0;
    const isPizz = !!opts.pizz;
    const isStaccato = !!opts.staccato;
    const isTrill = !!opts.trill;

    // Pizzicato (拨奏) override for bowed instruments
    if (isPizz && (timbre === 'erhu' || timbre === 'jinghu')) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 1.012, startTime);
      osc1.frequency.exponentialRampToValueAtTime(freq, startTime + 0.025);
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const bp = ctx.createBiquadFilter();
      bp.type = 'peaking';
      bp.frequency.value = 680;
      bp.Q.value = 1.6;
      bp.gain.value = 5.0;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3400, freq * 5.2), startTime);
      lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), startTime + 0.22);

      const env = ctx.createGain();
      const tail = Math.min(0.32, Math.max(0.18, durSec * 1.2));
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity * 1.05, startTime + 0.004);
      env.gain.exponentialRampToValueAtTime(velocity * 0.22, startTime + 0.075);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + tail);

      const g1 = ctx.createGain(); g1.gain.value = 0.82;
      const g2 = ctx.createGain(); g2.gain.value = 0.20;
      osc1.connect(g1); osc2.connect(g2);
      g1.connect(bp); g2.connect(bp);
      bp.connect(lp); lp.connect(env);
      env.connect(this.masterGain);
      if (this.reverbSend) env.connect(this.reverbSend);

      osc1.start(startTime); osc2.start(startTime);
      osc1.stop(startTime + tail + 0.03);
      osc2.stop(startTime + tail + 0.03);
      return;
    }

    const effDur = isStaccato ? Math.max(0.045, durSec * 0.52) : durSec;

    if (timbre === 'erhu' || timbre === 'jinghu') {
      const isErhu = timbre === 'erhu';
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      if (graceFreq) {
        osc1.frequency.setValueAtTime(graceFreq, startTime);
        osc1.frequency.exponentialRampToValueAtTime(freq, startTime + graceLen);
        osc2.frequency.setValueAtTime(graceFreq * 1.0015, startTime);
        osc2.frequency.exponentialRampToValueAtTime(freq * 1.0015, startTime + graceLen);
      } else if (effDur >= 0.16 && !isStaccato) {
        osc1.frequency.setValueAtTime(freq * (isErhu ? 0.994 : 0.992), startTime);
        osc1.frequency.exponentialRampToValueAtTime(freq, startTime + Math.min(0.038, effDur * 0.22));
        osc2.frequency.setValueAtTime(freq * 1.0015, startTime);
      } else {
        osc1.frequency.setValueAtTime(freq, startTime);
        osc2.frequency.setValueAtTime(freq * 1.0015, startTime);
      }

      if (isTrill && effDur > 0.16) {
        const trillUpper = midiToFreq(midi + 2);
        const stepT = 0.055;
        let tCur = startTime + graceLen;
        let hi = true;
        while (tCur < startTime + effDur - 0.04) {
          const targetF = hi ? trillUpper : freq;
          osc1.frequency.setValueAtTime(targetF, tCur);
          osc2.frequency.setValueAtTime(targetF * 1.0015, tCur);
          hi = !hi;
          tCur += stepT;
        }
        osc1.frequency.setValueAtTime(freq, startTime + effDur - 0.03);
        osc2.frequency.setValueAtTime(freq * 1.0015, startTime + effDur - 0.03);
      } else if (effDur > 0.36 && !isStaccato) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = isErhu ? 5.6 : 5.3;
        const vibStart = startTime + Math.min(0.24, effDur * 0.32);
        lfoGain.gain.setValueAtTime(0, startTime);
        lfoGain.gain.setValueAtTime(0, vibStart);
        lfoGain.gain.linearRampToValueAtTime(freq * (isErhu ? 0.012 : 0.011), vibStart + 0.20);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
        lfoGain.connect(osc2.frequency);
        lfo.start(startTime);
        lfo.stop(startTime + effDur + 0.22);
      }

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(isErhu ? 2600 : 3200, freq * (isErhu ? 3.5 : 4.2)), startTime);
      lp.Q.value = isErhu ? 1.15 : 1.4;

      const body = ctx.createBiquadFilter();
      body.type = 'peaking';
      body.frequency.value = isErhu ? 920 : 1150;
      body.Q.value = isErhu ? 1.8 : 2.2;
      body.gain.value = isErhu ? 5.2 : 4.5;

      const env = ctx.createGain();
      const atk = isStaccato ? 0.010 : Math.min(isErhu ? 0.032 : 0.045, effDur * 0.20);
      const rel = isStaccato ? 0.045 : Math.min(0.14, effDur * 0.32);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity * 0.86, startTime + atk);
      env.gain.setValueAtTime(velocity * 0.78, Math.max(startTime + atk, startTime + effDur - Math.min(0.035, effDur * 0.25)));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + effDur + rel);

      const g1 = ctx.createGain(); g1.gain.value = isErhu ? 0.44 : 0.52;
      const g2 = ctx.createGain(); g2.gain.value = isErhu ? 0.74 : 0.65;
      osc1.connect(g1); osc2.connect(g2);
      g1.connect(lp); g2.connect(lp);
      lp.connect(body);
      body.connect(env);
      env.connect(this.masterGain);
      if (this.reverbSend) env.connect(this.reverbSend);

      osc1.start(startTime); osc2.start(startTime);
      osc1.stop(startTime + effDur + rel + 0.04);
      osc2.stop(startTime + effDur + rel + 0.04);

    } else if (timbre === 'dizi') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';

      if (graceFreq) {
        osc1.frequency.setValueAtTime(graceFreq, startTime);
        osc1.frequency.exponentialRampToValueAtTime(freq, startTime + graceLen);
        osc2.frequency.setValueAtTime(graceFreq * 2, startTime);
        osc2.frequency.exponentialRampToValueAtTime(freq * 2, startTime + graceLen);
      } else {
        osc1.frequency.setValueAtTime(freq, startTime);
        osc2.frequency.setValueAtTime(freq * 2, startTime);
      }

      if (durSec > 0.35) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 5.6;
        const vibStart = startTime + 0.22;
        lfoGain.gain.setValueAtTime(0, startTime);
        lfoGain.gain.linearRampToValueAtTime(freq * 0.0085, vibStart + 0.18);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);
        lfo.start(startTime);
        lfo.stop(startTime + durSec + 0.2);
      }

      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq * 2.2;
        bp.Q.value = 4.0;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, startTime);
        ng.gain.linearRampToValueAtTime(velocity * 0.12, startTime + 0.025);
        ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);
        noise.connect(bp); bp.connect(ng); ng.connect(this.masterGain);
        noise.start(startTime); noise.stop(startTime + 0.14);
      }

      const g1 = ctx.createGain(); g1.gain.value = 0.85;
      const g2 = ctx.createGain(); g2.gain.value = 0.16;
      const env = ctx.createGain();
      const atk = Math.min(0.04, durSec * 0.2);
      const rel = 0.13;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity * 0.92, startTime + atk);
      env.gain.setValueAtTime(velocity * 0.84, Math.max(startTime + atk, startTime + durSec - 0.03));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + rel);

      osc1.connect(g1); osc2.connect(g2);
      g1.connect(env); g2.connect(env);
      env.connect(this.masterGain);
      if (this.reverbSend) env.connect(this.reverbSend);

      osc1.start(startTime); osc2.start(startTime);
      osc1.stop(startTime + durSec + rel + 0.04);
      osc2.stop(startTime + durSec + rel + 0.04);

    } else if (timbre === 'guzheng') {
      const playPluck = (f, t, d, amp) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(f, t);
        osc2.frequency.setValueAtTime(f * 2, t);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(6000, f * 7), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.6), t + Math.min(1.4, d + 0.6));

        const g1 = ctx.createGain(); g1.gain.value = 0.78;
        const g2 = ctx.createGain(); g2.gain.value = 0.22;
        const env = ctx.createGain();
        const tail = Math.max(0.55, Math.min(2.1, d + 0.75));
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(amp, t + 0.006);
        env.gain.exponentialRampToValueAtTime(amp * 0.28, t + 0.22);
        env.gain.exponentialRampToValueAtTime(0.0001, t + tail);

        osc1.connect(g1); osc2.connect(g2);
        g1.connect(lp); g2.connect(lp);
        lp.connect(env);
        env.connect(this.masterGain);
        if (this.reverbSend) env.connect(this.reverbSend);

        osc1.start(t); osc2.start(t);
        osc1.stop(t + tail + 0.04);
        osc2.stop(t + tail + 0.04);
      };

      if (graceFreq) {
        playPluck(graceFreq, startTime, 0.14, velocity * 0.68);
        playPluck(freq, startTime + graceLen, Math.max(0.1, durSec - graceLen), velocity * 0.95);
      } else {
        playPluck(freq, startTime, durSec, velocity * 0.95);
      }

    } else {
      const playKey = (f, t, d, amp) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const osc3 = ctx.createOscillator();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc3.type = 'sine';
        osc1.frequency.setValueAtTime(f, t);
        osc2.frequency.setValueAtTime(f * 2, t);
        osc3.frequency.setValueAtTime(f * 3, t);

        const g1 = ctx.createGain(); g1.gain.value = 0.76;
        const g2 = ctx.createGain(); g2.gain.value = 0.22;
        const g3 = ctx.createGain(); g3.gain.value = 0.07;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(4800, f * 6), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(600, f * 2.0), t + (isStaccato ? 0.12 : d + 0.25));

        const env = ctx.createGain();
        const endT = isStaccato ? (t + Math.min(0.16, Math.max(0.085, d * 0.48))) : (t + d + 0.22);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(amp, t + 0.006);
        env.gain.exponentialRampToValueAtTime(
          amp * (isStaccato ? 0.22 : 0.45),
          t + (isStaccato ? 0.045 : Math.min(0.35, d * 0.7 + 0.08))
        );
        env.gain.exponentialRampToValueAtTime(0.0001, endT);

        osc1.connect(g1); osc2.connect(g2); osc3.connect(g3);
        g1.connect(lp); g2.connect(lp); g3.connect(lp);
        lp.connect(env);
        env.connect(this.masterGain);
        if (this.reverbSend) env.connect(this.reverbSend);

        osc1.start(t); osc2.start(t); osc3.start(t);
        osc1.stop(endT + 0.04); osc2.stop(endT + 0.04); osc3.stop(endT + 0.04);
      };

      if (graceFreq) {
        playKey(graceFreq, startTime, 0.1, velocity * 0.65);
        playKey(freq, startTime + graceLen, Math.max(0.1, durSec - graceLen), velocity * 0.92);
      } else {
        playKey(freq, startTime, durSec, velocity * 0.92);
      }
    }
  }

  triggerAccompChord(keyRootMidi, intervals, startTime, barDurSec) {
    if (!this._canSchedule() || !intervals || !intervals.length) return;
    const ctx = this.ctx;
    const baseMidi = keyRootMidi - 12;
    intervals.forEach((semi, idx) => {
      const t = startTime + idx * 0.032;
      const f = midiToFreq(baseMidi + semi);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(f * 2, t);
      const g2 = ctx.createGain();
      g2.gain.value = 0.08;

      const env = ctx.createGain();
      const peak = idx === 0 ? 0.085 : 0.062;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(2.4, barDurSec * 1.15));

      osc.connect(env);
      osc2.connect(g2); g2.connect(env);
      env.connect(this.masterGain);
      if (this.reverbSend) env.connect(this.reverbSend);

      osc.start(t); osc2.start(t);
      osc.stop(t + Math.min(2.5, barDurSec * 1.2));
      osc2.stop(t + Math.min(2.5, barDurSec * 1.2));
    });
  }

  triggerYangqinNote(midi, startTime, durSec, velocity = 0.16) {
    if (!this._canSchedule() || midi === null) return;
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(f, startTime);
    osc2.frequency.setValueAtTime(f * 2, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5200, f * 5.5), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(520, f * 1.6), startTime + Math.min(0.45, durSec + 0.22));

    const g1 = ctx.createGain(); g1.gain.value = 0.78;
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    const env = ctx.createGain();
    const tail = Math.min(0.55, Math.max(0.20, durSec + 0.22));
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(velocity * 0.26, startTime + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + tail);

    osc1.connect(g1); osc2.connect(g2);
    g1.connect(lp); g2.connect(lp);
    lp.connect(env);
    env.connect(this.masterGain);
    if (this.reverbSend) env.connect(this.reverbSend);

    osc1.start(startTime); osc2.start(startTime);
    osc1.stop(startTime + tail + 0.03);
    osc2.stop(startTime + tail + 0.03);
  }

  triggerWoodblock(startTime, isStrong) {
    if (!this._canSchedule()) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const f0 = isStrong ? 1180 : 780;
    osc.frequency.setValueAtTime(f0, startTime);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.72, startTime + 0.045);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f0;
    bp.Q.value = 5.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(isStrong ? 0.24 : 0.13, startTime + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.065);

    osc.connect(bp); bp.connect(env); env.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.08);
  }
}

// ============================================================================
// High-Quality Offline Stereo Audio Renderer (48kHz via OfflineAudioContext)
// Produces exact-sync AudioBuffer matching live Web Audio synth for MP4 export
// ============================================================================
export async function renderTimelineAudioBuffer(
  timeline,
  {
    bpm,
    timbre,
    accompaniment = true,
    metronome = false,
    countIn = false,
    leadInSec = 0.45,
    tailSec = 1.6,
    sampleRate = 48000,
  }
) {
  const secPerBeat = 60 / bpm;
  const beatsPerBar = timeline.beatsPerBar || 2;
  const countInBeats = countIn ? beatsPerBar : 0;
  const songStartSec = leadInSec + countInBeats * secPerBeat;
  const songDurSec = timeline.totalBeats * secPerBeat;
  const totalSec = songStartSec + songDurSec + tailSec;
  const totalSamples = Math.max(1, Math.ceil(totalSec * sampleRate));

  const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineAC) {
    throw new Error('当前浏览器不支持 OfflineAudioContext，无法离线渲染立体声音频');
  }

  const offlineCtx = new OfflineAC(2, totalSamples, sampleRate);
  const engine = new ScoreAudioEngine();
  engine.attachContext(offlineCtx, { masterGainValue: 0.85 });

  // Optional count-in clicks before Beat 0
  if (countInBeats > 0) {
    for (let i = 0; i < countInBeats; i++) {
      engine.triggerWoodblock(leadInSec + i * secPerBeat, i === 0);
    }
  }

  // Melody events
  for (let idx = 0; idx < timeline.soundEvents.length; idx++) {
    const ev = timeline.soundEvents[idx];
    if (ev.midi === null) continue;
    const t = songStartSec + ev.startBeat * secPerBeat;
    const durSec = ev.durBeats * secPerBeat;
    const vel = ev.isInterlude ? 0.25 : 0.36;
    engine.triggerMelodyNote(timbre, ev.midi, ev.graceMidi, t, durSec, vel, {
      staccato: ev.staccato,
      pizz: ev.pizz,
      trill: ev.trill,
    });
  }

  // Accompaniment chords & optional Yangqin / Piano Left-Hand events
  if (accompaniment) {
    for (let bIdx = 0; bIdx < timeline.barBeats.length; bIdx++) {
      const b = timeline.barBeats[bIdx];
      if (!b.chord || !b.chord.length) continue;
      const t = songStartSec + b.beat * secPerBeat;
      engine.triggerAccompChord(b.keyRootMidi, b.chord, t, beatsPerBar * secPerBeat);
    }
    const accompEvents = timeline.accompEvents || [];
    for (let ai = 0; ai < accompEvents.length; ai++) {
      const ae = accompEvents[ai];
      const t = songStartSec + ae.startBeat * secPerBeat;
      if (ae.timbre === 'hand') {
        engine.triggerMelodyNote(timbre, ae.midi, null, t, ae.durBeats * secPerBeat, ae.vel ?? 0.26, {
          staccato: !!ae.staccato,
        });
      } else {
        engine.triggerYangqinNote(ae.midi, t, ae.durBeats * secPerBeat, ae.vel ?? 0.16);
      }
    }
  }

  // Metronome woodblock
  if (metronome) {
    for (let bt = 0; bt < timeline.totalBeats; bt++) {
      const t = songStartSec + bt * secPerBeat;
      engine.triggerWoodblock(t, bt % beatsPerBar === 0);
    }
  }

  const rendered = await offlineCtx.startRendering();

  // Gentle peak normalization + soft-clip safety so exported MP4 has crisp loudness without clipping
  let peak = 0;
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
  }
  const targetPeak = 0.89;
  const gain = peak > 0.01 ? Math.min(2.2, targetPeak / peak) : 1;
  if (Math.abs(gain - 1) > 0.02) {
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.max(-0.98, Math.min(0.98, data[i] * gain));
      }
    }
  }

  return {
    audioBuffer: rendered,
    totalSec,
    songStartSec,
    songDurSec,
    countInBeats,
    leadInSec,
    tailSec,
  };
}

// ============================================================================
// Pure-JS PCM WAV Synthesizer (Zero Web Audio Dependency, Fast Export/Fallback)
// ============================================================================
export function synthesizeTimelineWavBlob(timeline, { bpm, timbre, accompaniment, metronome }) {
  const sampleRate = 22050;
  const secPerBeat = 60 / bpm;
  const beatsPerBar = timeline.beatsPerBar || 2;
  const totalSec = timeline.totalBeats * secPerBeat + 2.0;
  const totalSamples = Math.ceil(totalSec * sampleRate);
  const buf = new Float32Array(totalSamples);
  const TWO_PI = Math.PI * 2;

  const renderSynthEvent = (ev, velOverride = null) => {
    if (ev.midi === null) return;
    const startSample = Math.floor(ev.startBeat * secPerBeat * sampleRate);
    const rawDurSec = ev.durBeats * secPerBeat;
    const isPizz = !!ev.pizz && (timbre === 'erhu' || timbre === 'jinghu');
    const isStaccato = !!ev.staccato;
    const isTrill = !!ev.trill;
    const durSec = isStaccato ? Math.max(0.045, rawDurSec * 0.52) : rawDurSec;
    const isPlucked = isPizz || timbre === 'guzheng' || timbre === 'piano';
    const noteSec = isPizz
      ? Math.min(0.32, Math.max(0.18, rawDurSec * 1.2))
      : (isStaccato && isPlucked
        ? Math.min(0.20, Math.max(0.095, rawDurSec * 0.55))
        : (isPlucked ? Math.max(0.55, Math.min(2.0, durSec + 0.55)) : (durSec + (isStaccato ? 0.05 : 0.14))));
    const nLen = Math.min(totalSamples - startSample, Math.floor(noteSec * sampleRate));
    if (nLen <= 0) return;

    const fTarget = midiToFreq(ev.midi);
    const fTrill = midiToFreq(ev.midi + 2);
    const fGrace = ev.graceMidi !== null && ev.graceMidi !== undefined ? midiToFreq(ev.graceMidi) : null;
    const graceSec = fGrace ? Math.min(0.095, durSec * 0.28) : 0;
    const amp = velOverride !== null ? velOverride : (ev.isInterlude ? 0.25 : (isPizz ? 0.36 : 0.34));
    const atkSec = isPlucked ? 0.005 : (isStaccato ? 0.010 : Math.min(0.038, durSec * 0.20));
    const relSec = isStaccato ? 0.05 : 0.14;
    let phase = 0;

    for (let i = 0; i < nLen; i++) {
      const t = i / sampleRate;
      let f = fTarget;
      if (fGrace && t < graceSec) {
        f = fGrace * Math.pow(fTarget / fGrace, t / graceSec);
      } else if (isTrill && !isPlucked && durSec > 0.16 && t < durSec - 0.03) {
        f = (Math.floor((t - graceSec) / 0.055) % 2 === 0) ? fTrill : fTarget;
      } else if (!isPlucked && !isStaccato && durSec > 0.36 && t > 0.24) {
        const vDepth = Math.min(1, (t - 0.24) / 0.20) * (timbre === 'erhu' ? 0.011 : (timbre === 'jinghu' ? 0.010 : 0.007));
        f *= 1 + Math.sin(TWO_PI * 5.5 * t) * vDepth;
      }
      phase += TWO_PI * f / sampleRate;

      let env;
      if (isPizz) {
        env = t < atkSec ? (t / atkSec) : Math.exp(-(t - atkSec) * 14.5);
      } else if (isPlucked) {
        const decayRate = isStaccato ? 16.0 : (timbre === 'guzheng' ? 3.0 : 2.3);
        env = t < atkSec ? (t / atkSec) : Math.exp(-(t - atkSec) * decayRate);
      } else if (t < atkSec) {
        env = t / atkSec;
      } else if (t < durSec) {
        env = 0.92;
      } else {
        env = 0.92 * Math.max(0, 1 - (t - durSec) / relSec);
      }

      let sig;
      if (isPizz) {
        const bright = Math.exp(-t * 16.0);
        sig = Math.sin(phase) * 0.78 + Math.sin(phase * 2) * (0.20 * bright + 0.05);
      } else if (timbre === 'erhu') {
        sig = Math.sin(phase) * 0.62 + Math.sin(phase * 2) * 0.24 + Math.sin(phase * 3) * 0.10 + Math.sin(phase * 4) * 0.04;
      } else if (timbre === 'jinghu') {
        sig = Math.sin(phase) * 0.56 + Math.sin(phase * 2) * 0.27 + Math.sin(phase * 3) * 0.12 + Math.sin(phase * 4) * 0.05;
      } else if (timbre === 'dizi') {
        sig = Math.sin(phase) * 0.84 + Math.sin(phase * 2) * 0.13 + Math.sin(phase * 3) * 0.03;
      } else if (timbre === 'guzheng') {
        const bright = Math.exp(-t * 5.5);
        sig = Math.sin(phase) * 0.62 + Math.sin(phase * 2) * (0.28 * bright + 0.08) + Math.sin(phase * 3) * (0.14 * bright);
      } else {
        const bright = Math.exp(-t * 3.8);
        sig = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * (0.22 * bright + 0.04) + Math.sin(phase * 3) * (0.06 * bright);
      }
      buf[startSample + i] += sig * env * amp;
    }
  };

  for (let idx = 0; idx < timeline.soundEvents.length; idx++) {
    renderSynthEvent(timeline.soundEvents[idx]);
  }

  if (accompaniment) {
    for (let bIdx = 0; bIdx < timeline.barBeats.length; bIdx++) {
      const b = timeline.barBeats[bIdx];
      if (!b.chord || !b.chord.length) continue;
      const baseMidi = b.keyRootMidi - 12;
      const barDurSec = Math.min(2.4, beatsPerBar * secPerBeat * 1.1);
      for (let ci = 0; ci < b.chord.length; ci++) {
        const startS = Math.floor((b.beat * secPerBeat + ci * 0.032) * sampleRate);
        const nLen = Math.min(totalSamples - startS, Math.floor(barDurSec * sampleRate));
        if (nLen <= 0) continue;
        const f = midiToFreq(baseMidi + b.chord[ci]);
        const w = TWO_PI * f / sampleRate;
        const peak = ci === 0 ? 0.085 : 0.060;
        for (let i = 0; i < nLen; i++) {
          const t = i / sampleRate;
          const env = t < 0.025 ? (t / 0.025) : Math.exp(-(t - 0.025) * 1.75);
          buf[startS + i] += (Math.sin(w * i) * 0.9 + Math.sin(w * 2 * i) * 0.1) * env * peak;
        }
      }
    }

    // Optional Yangqin counterpoint (Saima) or Piano Left Hand (grand-staff songs)
    const accompEvents = timeline.accompEvents || [];
    for (let ai = 0; ai < accompEvents.length; ai++) {
      const ae = accompEvents[ai];
      if (ae.timbre === 'hand') {
        renderSynthEvent(ae, ae.vel ?? 0.25);
        continue;
      }
      const startS = Math.floor(ae.startBeat * secPerBeat * sampleRate);
      const durSec = Math.min(0.55, Math.max(0.20, ae.durBeats * secPerBeat + 0.22));
      const nLen = Math.min(totalSamples - startS, Math.floor(durSec * sampleRate));
      if (nLen <= 0) continue;
      const f = midiToFreq(ae.midi);
      const w = TWO_PI * f / sampleRate;
      const peak = ae.vel ?? 0.16;
      for (let i = 0; i < nLen; i++) {
        const t = i / sampleRate;
        const env = t < 0.005 ? (t / 0.005) : Math.exp(-(t - 0.005) * 9.5);
        const bright = Math.exp(-t * 10.0);
        buf[startS + i] += (Math.sin(w * i) * 0.78 + Math.sin(w * 2 * i) * (0.22 * bright)) * env * peak;
      }
    }
  }

  if (metronome) {
    for (let bt = 0; bt < timeline.totalBeats; bt++) {
      const startS = Math.floor(bt * secPerBeat * sampleRate);
      const nLen = Math.min(totalSamples - startS, Math.floor(0.065 * sampleRate));
      const isStrong = bt % beatsPerBar === 0;
      const f0 = isStrong ? 1180 : 780;
      const peak = isStrong ? 0.22 : 0.12;
      for (let i = 0; i < nLen; i++) {
        const t = i / sampleRate;
        const f = f0 * (1 - 0.25 * (t / 0.065));
        const env = t < 0.003 ? (t / 0.003) : Math.exp(-(t - 0.003) * 65);
        buf[startS + i] += Math.sin(TWO_PI * f * t) * env * peak;
      }
    }
  }

  const d1 = Math.floor(0.14 * sampleRate);
  const d2 = Math.floor(0.23 * sampleRate);
  for (let i = d2; i < totalSamples; i++) {
    buf[i] += buf[i - d1] * 0.19 + buf[i - d2] * 0.11;
  }

  const dataSize = totalSamples * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const s = Math.max(-0.98, Math.min(0.98, buf[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([ab], { type: 'audio/wav' });
}
