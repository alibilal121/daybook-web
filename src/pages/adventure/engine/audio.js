// engine/audio.js
//
// Sounds:
//   1. One MP3, looped           — default study.mp3, switchable via setTrack()
//   2. Motion whoosh             — audible only while drifting
//   3. Event chimes              — hover / open / select / step / unlock
//
// The user's track choice persists in localStorage.

import { DEFAULT_TRACK_ID, readStoredTrack, trackById } from './tracks.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.motionGain = null;
    this.motionFilter = null;

    this.bed = null;
    this.currentTrackId = readStoredTrack(DEFAULT_TRACK_ID);

    this.enabled = true;
    this.masterLevel = 0.5;

    this._nodes = [];
    this._unlock = null;

    // event cooldowns
    this._lastHover = 0;
    this._lastStep  = 0;
  }

  /* ================================================================
     INIT
     ================================================================ */
  init() {
    if (this.ctx) return this.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.resolve(false);
    const ctx = new AC();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = this.masterLevel;
    master.connect(ctx.destination);
    this.master = master;
    this._buildMotion();
    this._buildAmbient();
    this._installUnlock();
    this._buildBed();
    return this.resume();
  }

  resume() {
    if (!this.ctx) return Promise.resolve(false);
    const done = () => { this._startBed(); return true; };
    if (this.ctx.state === 'suspended') {
      return this.ctx.resume().then(done).catch(() => false);
    }
    return Promise.resolve(done());
  }

  _installUnlock() {
    if (this._unlock) return;
    const go = () => {
      this.resume();
      if (this.ctx && this.ctx.state === 'running') this._removeUnlock();
    };
    this._unlock = go;
    ['pointerdown', 'keydown', 'touchstart'].forEach((e) =>
      window.addEventListener(e, go, { passive: true })
    );
  }

  _removeUnlock() {
    if (!this._unlock) return;
    ['pointerdown', 'keydown', 'touchstart'].forEach((e) =>
      window.removeEventListener(e, this._unlock)
    );
    this._unlock = null;
  }

  /* ================================================================
     MP3 BED
     ================================================================ */
  _buildBed() {
    if (this.bed) return;
    const track = trackById(this.currentTrackId);
    const a = document.createElement('audio');
    a.src = track.src;
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    a.style.display = 'none';
    a.setAttribute('aria-hidden', 'true');
    document.body.appendChild(a);
    this.bed = a;
  }

  _startBed() {
    if (!this.bed || !this.enabled) return;
    const pr = this.bed.play();
    if (pr && pr.then) pr.then(() => this._fadeBedTo(0.55, 1.5)).catch(() => {});
    else this._fadeBedTo(0.55, 1.5);
    this._startAmbient();
  }

  _fadeBedTo(target, seconds) {
    if (!this.bed) return;
    const start = this.bed.volume;
    const steps = Math.max(1, Math.floor(seconds * 30));
    const delta = (target - start) / steps;
    let i = 0;
    const tick = () => {
      if (!this.bed) return;
      i++;
      this.bed.volume = Math.max(0, Math.min(1, start + delta * i));
      if (i < steps) requestAnimationFrame(tick);
    };
    tick();
  }

  _duckBed(seconds = 1.2, factor = 0.4) {
    if (!this.bed) return;
    const before = this.bed.volume;
    const ducked = Math.max(0, before * factor);
    this._fadeBedTo(ducked, 0.12);
    setTimeout(() => { if (this.bed) this._fadeBedTo(before, seconds); }, 400);
  }

  /* ================================================================
     TRACK SWITCHING
     ================================================================ */
  setTrack(id) {
    const track = trackById(id);
    if (!track) return;
    if (this.currentTrackId === track.id && this.bed && !this.bed.paused) return;
    this.currentTrackId = track.id;
    if (!this.bed) { this._buildBed(); return; }
    const wasPlaying = !this.bed.paused && this.enabled;
    this.bed.pause();
    this.bed.src = track.src;
    this.bed.currentTime = 0;
    this.bed.load();
    if (wasPlaying) this._startBed();
  }

  getTrack() { return this.currentTrackId; }

  /* ================================================================
     MOTION WHOOSH
     ================================================================ */
  _buildMotion() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._pinkBuffer(6);
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(bp).connect(g);
    g.connect(this.master);
    src.start();
    this._track(src, bp, g);
    this.motionGain = g;
    this.motionFilter = bp;
  }

  _pinkBuffer(seconds) {
    const ctx = this.ctx;
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;
      d[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
    const norm = peak > 0 ? 0.9 / peak : 1;
    for (let i = 0; i < n; i++) d[i] *= norm;
    const x = Math.floor(ctx.sampleRate * 0.5);
    for (let i = 0; i < x; i++) {
      const t = i / x;
      d[i] = d[i] * Math.sin((t * Math.PI) / 2) + d[n - x + i] * Math.cos((t * Math.PI) / 2);
    }
    return buf;
  }

  _track(...nodes) {
    nodes.forEach((n) => this._nodes.push(n));
    return nodes[0];
  }

  /* ================================================================
     MODULATION
     ================================================================ */
  setMotion(v) {
    if (!this.motionGain || !this.motionFilter || !this.ctx) return;
    const a = clamp01(v);
    this.motionGain.gain.setTargetAtTime(a * 0.028, this.ctx.currentTime, 0.15);
    this.motionFilter.frequency.setTargetAtTime(420 + a * 460, this.ctx.currentTime, 0.20);
  }

  /* ================================================================
     EVENT SOUNDS — synthesis helpers
     ================================================================ */
  _chime(freq, dur = 0.24, gain = 0.06, type = 'sine') {
    if (!this.ctx || !this.master || !this.enabled) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noiseBurst(seconds = 0.2, hpHz = 2000, lpHz = 6000, gain = 0.05) {
    if (!this.ctx || !this.master || !this.enabled) return;
    const ctx = this.ctx;
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = hpHz;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';  lp.frequency.value = lpHz;
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(hp).connect(lp).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + seconds + 0.05);
  }

  /* ---- hover: soft 2-note high chime, cooldown 180 ms ---- */
  hover() {
    const now = performance.now();
    if (now - this._lastHover < 180) return;
    this._lastHover = now;
    this._chime(1320, 0.14, 0.035, 'sine');
    setTimeout(() => this._chime(1760, 0.16, 0.025, 'sine'), 55);
  }

  /* ---- open: paper whoosh + low chime + bed duck ---- */
  open() {
    this._noiseBurst(0.28, 1400, 7500, 0.06);
    this._chime(220, 0.55, 0.07, 'triangle');
    setTimeout(() => this._chime(330, 0.42, 0.04, 'triangle'), 90);
    this._duckBed(1.4, 0.5);
  }

  /* ---- select: short blip for UI choices ---- */
  select() {
    this._chime(880, 0.10, 0.05, 'triangle');
  }

  /* ---- step: low soft thud for footsteps ---- */
  step(intensity = 1) {
    if (!this.ctx || !this.enabled) return;
    const now = performance.now();
    if (now - this._lastStep < 120) return;
    this._lastStep = now;
    const g = 0.03 * clamp01(intensity);
    this._chime(76, 0.14, g, 'triangle');
    this._noiseBurst(0.06, 300, 900, g * 0.5);
  }

  /* ---- unlock: 4-note arpeggio + low pad + long bed duck ---- */
  unlock() {
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4 E4 G4 C5
    notes.forEach((f, i) => {
      setTimeout(() => this._chime(f, 0.7, 0.07, 'sine'), i * 130);
    });
    this._chime(130.81, 1.6, 0.05, 'triangle');
    this._duckBed(2.2, 0.35);
  }

  /* ================================================================
     AMBIENT LAYERS — wind, pad, birds
     ================================================================ */
  _buildAmbient() {
    if (this._ambientBuilt) return;
    this._ambientBuilt = true;
    const ctx = this.ctx;

    // wind: filtered pink noise, very quiet
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this._pinkBuffer(8);
    windSrc.loop = true;
    const windBP = ctx.createBiquadFilter();
    windBP.type = 'bandpass';
    windBP.frequency.value = 240;
    windBP.Q.value = 0.55;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windBP).connect(windGain).connect(this.master);
    windSrc.start();

    // pad: two detuned sines at C2 + G2, quietly
    const pad1 = ctx.createOscillator();
    pad1.type = 'sine';
    pad1.frequency.value = 65.41; // C2
    const pad2 = ctx.createOscillator();
    pad2.type = 'sine';
    pad2.frequency.value = 98.00; // G2
    pad2.detune.value = 4;
    const padGain = ctx.createGain();
    padGain.gain.value = 0;
    pad1.connect(padGain);
    pad2.connect(padGain);
    padGain.connect(this.master);
    pad1.start();
    pad2.start();

    this._track(windSrc, windBP, windGain, pad1, pad2, padGain);
    this._windGain = windGain;
    this._padGain = padGain;

    // birds: scheduled at random, paused when tab hidden
    this._birdTimeout = null;
    this._birdScheduled = false;
    this._onVisibility = () => {
      if (document.hidden) this._cancelBird();
      else this._scheduleBird();
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _startAmbient() {
    if (!this.ctx || !this._windGain) return;
    if (this._ambientOn) return;
    this._ambientOn = true;
    const now = this.ctx.currentTime;
    this._windGain.gain.setTargetAtTime(0.008, now, 1.6);
    this._padGain.gain.setTargetAtTime(0.012, now, 2.2);
    this._scheduleBird();
  }

  _stopAmbient(seconds = 1.2) {
    if (!this.ctx || !this._windGain) return;
    this._ambientOn = false;
    const now = this.ctx.currentTime;
    this._windGain.gain.setTargetAtTime(0, now, seconds * 0.5);
    this._padGain.gain.setTargetAtTime(0, now, seconds * 0.5);
    this._cancelBird();
  }

  _scheduleBird() {
    if (this._birdScheduled || !this._ambientOn) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this._birdScheduled = true;
    const delay = 3000 + Math.random() * 9000;
    this._birdTimeout = setTimeout(() => {
      this._birdScheduled = false;
      if (!this._ambientOn || !this.enabled || !this.ctx) return;
      this._birdChirp();
      this._scheduleBird();
    }, delay);
  }

  _cancelBird() {
    if (this._birdTimeout) {
      clearTimeout(this._birdTimeout);
      this._birdTimeout = null;
    }
    this._birdScheduled = false;
  }

  _birdChirp() {
    const notes = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i++) {
      const f = 2400 + Math.random() * 1200;
      setTimeout(() => {
        if (this._ambientOn && this.enabled) this._chime(f, 0.08, 0.018, 'sine');
      }, i * 90 + Math.random() * 40);
    }
  }

  /* ================================================================
     CONTROL
     ================================================================ */
  setEnabled(v) {
    this.enabled = !!v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.enabled ? this.masterLevel : 0,
        this.ctx.currentTime,
        0.25
      );
    }
    if (this.bed) {
      if (this.enabled) this._startBed();
      else this._fadeBedTo(0, 0.6);
    }
    if (this.enabled) this._startAmbient();
    else this._stopAmbient(0.6);
  }

  setVolume(v) {
    this.masterLevel = clamp01(v);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.masterLevel, this.ctx.currentTime, 0.15);
    }
  }

  /* ================================================================
     NO-OPS kept for any callers we haven't migrated
     ================================================================ */
  setProximity() {}
  setChimes() {}
  tone() {}

  dispose() {
    this._removeUnlock();
    this._cancelBird();
    if (this._onVisibility) {
      document.removeEventListener('visibilitychange', this._onVisibility);
      this._onVisibility = null;
    }
    if (this.bed) {
      try { this.bed.pause(); this.bed.src = ''; this.bed.remove(); } catch (e) {}
      this.bed = null;
    }
    this._nodes.forEach((n) => {
      try { if (n.stop) n.stop(); } catch (e) {}
      try { n.disconnect(); } catch (e) {}
    });
    this._nodes = [];
    if (this.ctx) { try { this.ctx.close(); } catch (e) {} }
    this.ctx = null;
  }
}

export const Audio = new AudioEngine();
export default Audio;
