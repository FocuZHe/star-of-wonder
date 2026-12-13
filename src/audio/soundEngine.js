/**
 * Studio-Grade Zero-Dependency Web Audio Engine for "Nocturne of Noël":
 *
 * 1. Adaptive 2-Movement Christmas Nocturne BGM (D Major / B Minor 3/4 Winter Waltz):
 *    - Authentic Swiss Antique Music-Box brass comb tines (inharmonic partials + pin transient)
 *    - Concert Harp & Celesta stereo arpeggios
 *    - Lush bowed Chamber Strings & Cello pad with warm stereo detune
 *    - Real-time acoustic scene morphing across 4 moods:
 *        * 'landing' : Intimate wood-filtered tabletop snowglobe music-box + whisper clockwork ticks
 *        * 'tree'    : Wide-open Starlit Pine sanctuary with warm chamber strings & harp
 *        * 'starsea' : Ethereal high-octave cosmic celesta shimmer & deep aurora harmonic glow
 *        * 'tarot'   : Hushed, intimate solo harp & music-box nocturne spotlighting the blessing
 *
 * 2. Bespoke Cinematic Foley & 9 Unique Ornament Material Timbres:
 *    - Snowglobe music-box wind latch -> crystal glass portal refraction zoom-in dive
 *    - 9 distinct ornament material voices matched to styleId (0..8)
 *    - Heavyweight velvet & gold-foil Tarot card flip/switch foley
 *    - Sub-bass cosmic supernova bloom & inward gather morph
 *    - Stereo-panned 2-stage Fireworks: ascending rocket whistle + muffled Alpine sky boom + willow crackles
 */

// Exact equal-temperament frequencies in our luminous D Major / B Minor winter palette
const N = {
  D2: 73.42,
  E2: 82.41,
  Fs2: 92.5,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  Cs3: 138.59,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  Gs5: 830.61,
  A5: 880.0,
  B5: 987.77,
  Cs6: 1108.73,
  D6: 1174.66,
  E6: 1318.51,
  Fs6: 1479.98,
  Gs6: 1661.22,
  A6: 1760.0,
  B6: 1975.53,
  D7: 2349.32,
};

/**
 * 16-Measure (48-beat, 3/4 Waltz) Original Christmas Nocturne Score:
 *   Bars 0..7 : Movement A — 《雪夜八音盒华尔兹》 (Silent Night serene lyricism in D Major)
 *   Bars 8..15: Movement B — 《星穹糖梅夜曲》 (Luminous winter wonder in B Minor -> D Major cadence)
 * Each bar has 6 eighth-note subdivisions (slots 0..5).
 */
const NOCTURNE_SCORE = [
  // --- MOVEMENT A: Snowlit Music-Box Waltz ---
  { chord: [N.D3, N.A3, N.Fs4, N.E5], arp: [N.D4, N.A4, N.Fs5, N.A4, N.E5, N.A4], mel: [N.A5, null, N.B5, N.A5, N.Fs5, null] },
  { chord: [N.Cs3, N.A3, N.E4, N.A4], arp: [N.E4, N.A4, N.Cs5, N.E5, N.A4, N.Cs5], mel: [N.A5, null, N.B5, N.A5, N.Fs5, null] },
  { chord: [N.B2, N.Fs3, N.D4, N.A4], arp: [N.B3, N.Fs4, N.D5, N.Fs4, N.A4, N.D5], mel: [N.E6, null, null, N.E6, N.Cs6, null] },
  { chord: [N.G2, N.D3, N.B3, N.Fs4], arp: [N.G3, N.D4, N.B4, N.D5, N.Fs5, N.B4], mel: [N.D6, null, null, N.D6, N.A5, null] },
  { chord: [N.E2, N.B2, N.G3, N.D4], arp: [N.E4, N.G4, N.B4, N.E5, N.D5, N.B4], mel: [N.B5, null, null, N.B5, N.D6, N.Cs6] },
  { chord: [N.Fs2, N.D3, N.A3, N.Fs4], arp: [N.D4, N.Fs4, N.A4, N.D5, N.A4, N.Fs4], mel: [N.B5, null, N.A5, N.B5, N.A5, N.Fs5] },
  { chord: [N.G2, N.D3, N.B3, N.G4], arp: [N.G3, N.D4, N.G4, N.B4, N.D5, N.B4], mel: [N.B5, null, N.D6, N.Cs6, N.B5, N.A5] },
  { chord: [N.A2, N.E3, N.A3, N.G4], arp: [N.A3, N.E4, N.A4, N.Cs5, N.E5, N.A4], mel: [N.A5, null, N.G5, N.E5, null, null] },

  // --- MOVEMENT B: Starlit Sugar-Plum Nocturne ---
  { chord: [N.B2, N.Fs3, N.D4, N.A4], arp: [N.B3, N.Fs4, N.B4, N.D5, N.Fs5, N.D5], mel: [N.Fs6, N.E6, N.D6, N.Cs6, N.B5, N.A5] },
  { chord: [N.Fs2, N.Cs3, N.A3, N.E4], arp: [N.Fs3, N.Cs4, N.A4, N.Cs5, N.E5, N.A4], mel: [N.Cs6, null, N.A5, N.Fs5, N.A5, N.Cs6] },
  { chord: [N.G2, N.D3, N.B3, N.Fs4], arp: [N.G3, N.D4, N.B4, N.D5, N.Fs5, N.D5], mel: [N.D6, null, N.E6, N.Fs6, N.D6, N.B5] },
  { chord: [N.D3, N.A3, N.Fs4, N.D5], arp: [N.D4, N.A4, N.D5, N.Fs5, N.A5, N.Fs5], mel: [N.A5, null, N.Fs5, N.D5, null, N.A5] },
  { chord: [N.E2, N.B2, N.G3, N.Fs4], arp: [N.E4, N.B4, N.E5, N.G5, N.Fs5, N.E5], mel: [N.G5, N.A5, N.B5, N.D6, N.Cs6, N.B5] },
  { chord: [N.Fs2, N.D3, N.A3, N.Fs4], arp: [N.Fs4, N.A4, N.D5, N.Fs5, N.D5, N.A4], mel: [N.A5, null, N.D6, N.Fs6, null, N.E6] },
  { chord: [N.G2, N.D3, N.A3, N.E4], arp: [N.G3, N.D4, N.G4, N.B4, N.E5, N.D5], mel: [N.D6, null, N.Cs6, N.B5, N.A5, N.G5] },
  { chord: [N.A2, N.E3, N.Cs4, N.G4], arp: [N.A3, N.E4, N.A4, N.Cs5, N.G5, N.E5], mel: [N.Fs5, null, N.E5, N.D5, null, null] },
];

const FIREWORK_AUDIO_URL = `${import.meta.env.BASE_URL}audio/firework.mp3`;

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbMix = null;

    // Dedicated adaptive music buses
    this.musicBus = null;
    this.sceneFilter = null;
    this.stringsBus = null;
    this.sfxBus = null;

    this.noiseBuffer = null;
    this.fireworkBuffer = null;
    this._fireworkRawPromise =
      typeof fetch === 'function'
        ? fetch(FIREWORK_AUDIO_URL)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .catch(() => null)
        : null;
    this._fireworkLoading = false;
    this.muted = false;
    this.initialized = false;
    this.mood = 'landing'; // 'landing' | 'tree' | 'starsea' | 'tarot'
    this._targetMusicLvl = 0.78;
    this.onStateChange = null;
    this._lastShimmerTime = 0;

    // Precision Web Audio look-ahead BGM scheduler
    this._schedulerTimer = null;
    this._nextStepTime = 0;
    this._stepIndex = 0; // 0 .. 95 (16 bars * 6 eighth-notes)
    this._eighthDur = 0.355; // ~84.5 BPM graceful 3/4 Christmas waltz

    // Luminous D-Major9 winter scale for generative sparkles
    this.chimeFreqs = [N.D5, N.E5, N.Fs5, N.A5, N.B5, N.D6, N.E6, N.Fs6];
  }

  unlock() {
    if (!this.initialized) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      const now = this.ctx.currentTime;

      // 1. Studio Mastering Chain: Warmth Shelf EQ -> Glue Dynamics Compressor -> Master Gain
      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 170;
      lowShelf.gain.value = 2.4;

      const midSoft = this.ctx.createBiquadFilter();
      midSoft.type = 'peaking';
      midSoft.frequency.value = 3100;
      midSoft.Q.value = 1.1;
      midSoft.gain.value = -2.2;

      const airShelf = this.ctx.createBiquadFilter();
      airShelf.type = 'highshelf';
      airShelf.frequency.value = 7200;
      airShelf.gain.value = 1.4;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.2;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : 0.82, now);

      lowShelf.connect(midSoft);
      midSoft.connect(airShelf);
      airShelf.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterInput = lowShelf;

      // 2. Warm Snow-Damped Cathedral Stereo Convolution Reverb (2.4s lush tail, light on mobile CPU)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createWarmCathedralImpulse(2.4, 2.65);
      this.reverbMix = this.ctx.createGain();
      this.reverbMix.gain.setValueAtTime(0.38, now);
      this.reverbNode.connect(this.reverbMix);
      this.reverbMix.connect(this.masterInput);

      // 3. Adaptive Music Bus with Scene-Responsive Tone Filter (warm sparkling music-box on landing -> wide symphonic bloom!)
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(0.0001, now);
      this.musicBus.gain.exponentialRampToValueAtTime(0.78, now + 0.65);

      this.sceneFilter = this.ctx.createBiquadFilter();
      this.sceneFilter.type = 'lowpass';
      this.sceneFilter.frequency.setValueAtTime(this.mood === 'landing' ? 3900 : 14500, now);
      this.sceneFilter.Q.value = 0.65;

      this.musicBus.connect(this.sceneFilter);
      this.sceneFilter.connect(this.masterInput);
      this.sceneFilter.connect(this.reverbNode);

      // Dedicated Chamber Strings & Aurora Sub-Bus (warm velvet cushion on landing -> soaring strings inside sanctuary!)
      this.stringsBus = this.ctx.createGain();
      this.stringsBus.gain.setValueAtTime(this.mood === 'landing' ? 0.24 : 0.68, now);
      this.stringsBus.connect(this.musicBus);

      // Dedicated Crisp Foley & SFX Bus (always bypasses the music-box landing muffle filter!)
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(1.0, now);
      this.sfxBus.connect(this.masterInput);

      // Shared high-quality pre-baked stereo noise buffer for foley, sand, fire, snow & fireworks
      this.noiseBuffer = this._createNoiseBuffer(2.5);
      // Pre-load & decode the user's authentic recorded 3-burst firework MP3 cleanly into memory!
      this._preloadFireworkSample();

      this.initialized = true;
      this.ctx.onstatechange = () => this._notifyStateChange();
      this._applyMoodParameters(true);
      this._startNocturneSequencer();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => this._notifyStateChange()).catch(() => {});
    } else {
      this._notifyStateChange();
    }
  }

  /**
   * Attempts immediate autoplay of the Landing Snowglobe Music-Box Waltz on page load.
   * Resolves `true` if the browser permits instant playback, or `false` if waiting for first touch.
   */
  async tryAutoStart() {
    try {
      this.unlock();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this._notifyStateChange();
      return this.ctx.state === 'running';
    } catch {
      this._notifyStateChange();
      return false;
    }
  }

  getPlaybackState() {
    if (this.muted) return 'muted';
    if (this.ctx && this.ctx.state === 'running') return 'playing';
    return 'waiting';
  }

  _notifyStateChange() {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange(this.getPlaybackState());
    }
  }

  /**
   * Smoothly adapts BGM timbre, reverb depth, string swell, and filter brightness
   * to the active visual chapter: 'landing' | 'tree' | 'starsea' | 'tarot'.
   */
  setSceneMood(mood = 'tree') {
    const normalized = ['landing', 'tree', 'starsea', 'tarot'].includes(mood) ? mood : 'tree';
    if (this.mood === normalized && this.initialized) return;
    this.mood = normalized;
    if (this.initialized) {
      this._applyMoodParameters(false);
    }
  }

  _applyMoodParameters(immediate = false) {
    if (!this.ctx || !this.sceneFilter) return;
    const now = this.ctx.currentTime;
    const tau = immediate ? 0.02 : 0.55;

    let cutoff = 14000;
    let stringsLvl = 0.66;
    let revLvl = 0.42;
    let musicLvl = 0.78;

    if (this.mood === 'landing') {
      // Sparkling heirloom tabletop snowglobe music-box + warm soft chamber string bed!
      cutoff = 3900;
      stringsLvl = 0.24;
      revLvl = 0.35;
      musicLvl = 0.78;
    } else if (this.mood === 'tree') {
      // Wide-open Starlit Pine Sanctuary with warm chamber strings & harp!
      cutoff = 14500;
      stringsLvl = 0.68;
      revLvl = 0.44;
      musicLvl = 0.78;
    } else if (this.mood === 'starsea') {
      // Deep celestial cosmic aurora halo & lush soaring strings!
      cutoff = 16000;
      stringsLvl = 0.92;
      revLvl = 0.58;
      musicLvl = 0.84;
    } else if (this.mood === 'tarot') {
      // Hushed, personal solo harp & celesta reading spotlight!
      cutoff = 8400;
      stringsLvl = 0.28;
      revLvl = 0.48;
      musicLvl = 0.56;
    }

    this._targetMusicLvl = musicLvl;
    this.sceneFilter.frequency.setTargetAtTime(cutoff, now, tau);
    this.stringsBus.gain.setTargetAtTime(stringsLvl, now, tau);
    this.reverbMix.gain.setTargetAtTime(revLvl, now, tau);
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(musicLvl, now, tau);
  }

  /**
   * Subtle studio sidechain-style music dip when an ornament is plucked,
   * so delicate foley (sand, candle flame, gear ticks, sleigh bells) pops clearly on phone speakers!
   */
  _duckMusicForOrnament(duckRatio = 0.64, holdSec = 0.38) {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const base = this._targetMusicLvl ?? 0.78;
    const g = this.musicBus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(Math.max(0.0001, base * duckRatio), now + 0.028);
    g.setTargetAtTime(base, now + holdSec, 0.28);
  }

  _createWarmCathedralImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const preDelay = Math.floor(rate * 0.022);
    const buffer = this.ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        if (i < preDelay) {
          data[i] = 0;
          continue;
        }
        const t = (i - preDelay) / (length - preDelay);
        // Smooth early reflections fade-in + exponential acoustic tail decay
        const attack = Math.min(1, (i - preDelay) / (rate * 0.03));
        const env = Math.pow(1 - t, decay) * attack;
        // Progressive high-frequency air absorption damping (warm & velvety, NEVER metallic hiss!)
        const damp = 0.14 + (1 - t) * 0.24;
        const white = Math.random() * 2 - 1;
        lp = lp + damp * (white - lp);
        data[i] = lp * env * 0.68;
      }
    }
    return buffer;
  }

  _createNoiseBuffer(duration = 2.5) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buf;
  }

  async _preloadFireworkSample() {
    if (this._fireworkLoading || this.fireworkBuffer || !this.ctx) return;
    this._fireworkLoading = true;
    try {
      let arrBuf = this._fireworkRawPromise ? await this._fireworkRawPromise : null;
      if (!arrBuf) {
        const resp = await fetch(FIREWORK_AUDIO_URL);
        if (!resp.ok) return;
        arrBuf = await resp.arrayBuffer();
      }
      if (this.ctx && arrBuf) {
        this.fireworkBuffer = await this.ctx.decodeAudioData(arrBuf.slice(0));
      }
    } catch {
      // Graceful fallback to synthetic burst if audio file unavailable
    } finally {
      this._fireworkLoading = false;
    }
  }

  /**
   * Plays the authentic recorded firework MP3 (whistle 0.02-0.99s -> 3 booms at 1.01s, 1.35s, 1.72s -> crackles)
   * with slight natural pitch variation and returns the exact playbackRate so 3D rockets detonate dead-on!
   */
  playRecordedFireworkSalvo(pan = 0) {
    this.unlock();
    const rate = 0.97 + Math.random() * 0.06;
    if (!this.ctx || this.muted) return { rate, usedSample: Boolean(this.fireworkBuffer) };

    if (this.fireworkBuffer) {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.fireworkBuffer;
      src.playbackRate.setValueAtTime(rate, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.92, now);

      const panner = this._createPanner(pan);
      src.connect(gain);
      gain.connect(panner);
      panner.connect(this.sfxBus);
      // Light cathedral tail touch so the real outdoor firework sits naturally inside our winter night space
      const revSend = this.ctx.createGain();
      revSend.gain.value = 0.16;
      panner.connect(revSend);
      revSend.connect(this.reverbNode);

      src.start(now);
      return { rate, usedSample: true };
    }

    // Trigger preload if not finished yet; fallback synth handles this single click smoothly
    this._preloadFireworkSample();
    return { rate: 1.0, usedSample: false };
  }

  _createPanner(pan = 0) {
    if (typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      return p;
    }
    return this.ctx.createGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.82, now, 0.05);
    }
    this._notifyStateChange();
    return this.muted;
  }

  toggleMute() {
    this.unlock();
    return this.setMuted(!this.muted);
  }

  /* ------------------------------------------------------------------------ */
  /* ACOUSTIC INSTRUMENT SYNTHESIS MODELS (Music-Box, Harp, Chamber Strings)  */
  /* ------------------------------------------------------------------------ */

  /**
   * Authentic Swiss Antique Brass-Comb Music-Box Tine:
   * Pure bell fundamental + metallic inharmonic tine overtones (2.76x & 5.4x) + tiny brass pin click!
   */
  _playMusicBoxTine(freq, velocity = 0.14, duration = 2.4, when = null, pan = 0, toSfx = false) {
    if (!this.ctx) return;
    const start = when ?? this.ctx.currentTime;
    const dest = toSfx ? this.sfxBus : this.musicBus;
    const panner = this._createPanner(pan);
    panner.connect(dest);
    if (toSfx) panner.connect(this.reverbNode);

    // 1. Fundamental steel comb sine tone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);
    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, start);
    g1.gain.linearRampToValueAtTime(velocity, start + 0.005);
    g1.gain.exponentialRampToValueAtTime(velocity * 0.28, start + duration * 0.35);
    g1.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc1.connect(g1);
    g1.connect(panner);

    // 2. Characteristic metallic music-box tine overtone (2.76x inharmonic partial, fast crisp decay)
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.756, start);
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, start);
    g2.gain.linearRampToValueAtTime(velocity * 0.26, start + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.45, duration * 0.22));
    osc2.connect(g2);
    g2.connect(panner);

    // 3. Delicate crystalline sparkle harmonic (5.4x) for pin-pluck articulation
    const osc3 = this.ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(Math.min(13000, freq * 5.404), start);
    const g3 = this.ctx.createGain();
    g3.gain.setValueAtTime(0.0001, start);
    g3.gain.linearRampToValueAtTime(velocity * 0.09, start + 0.002);
    g3.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
    osc3.connect(g3);
    g3.connect(panner);

    osc1.start(start);
    osc2.start(start);
    osc3.start(start);
    osc1.stop(start + duration + 0.04);
    osc2.stop(start + Math.min(0.5, duration * 0.26) + 0.03);
    osc3.stop(start + 0.1);
  }

  /**
   * Warm Concert Harp / Celesta Pluck with dynamic lowpass brightness decay.
   */
  _playHarpPluck(freq, velocity = 0.11, duration = 2.0, when = null, pan = 0, toSfx = false) {
    if (!this.ctx) return;
    const start = when ?? this.ctx.currentTime;
    const dest = toSfx ? this.sfxBus : this.musicBus;
    const panner = this._createPanner(pan);
    panner.connect(dest);
    if (toSfx) panner.connect(this.reverbNode);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(8000, freq * 5.2), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), start + duration * 0.55);
    filter.Q.value = 0.8;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, start);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(velocity, start + 0.011);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(g);
    g.connect(panner);

    osc.start(start);
    sub.start(start);
    osc.stop(start + duration + 0.04);
    sub.stop(start + duration + 0.04);
  }

  /**
   * Lush Slow-Bowed Chamber Strings & Cello Pad (detuned stereo chorus + silky filter swell).
   */
  _playStringChord(freqs, duration, when) {
    if (!this.ctx || !this.stringsBus) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, when);
    filter.frequency.linearRampToValueAtTime(920, when + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(520, when + duration);
    filter.Q.value = 0.55;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.095, when + duration * 0.34);
    env.gain.linearRampToValueAtTime(0.075, when + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.35);

    filter.connect(env);
    env.connect(this.stringsBus);

    freqs.forEach((f, idx) => {
      // Twin softly detuned voices per chord tone create lush orchestral chorus warmth!
      [-6.5, 6.5].forEach((cents, side) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, when);
        osc.detune.setValueAtTime(cents, when);

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.value = idx === 0 ? 0.34 : 0.14;
        const panner = this._createPanner(side === 0 ? -0.32 : 0.32);

        osc.connect(voiceGain);
        voiceGain.connect(panner);
        panner.connect(filter);

        osc.start(when);
        osc.stop(when + duration + 0.42);
      });
    });
  }

  /**
   * Whisper-soft antique snowglobe clockwork escapement tick (only audible in landing mode).
   */
  _playClockworkTick(when, isAccent = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isAccent ? 3800 : 2950;
    bp.Q.value = 5.5;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(isAccent ? 0.018 : 0.011, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.022);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(when, Math.random() * 1.5, 0.03);
  }

  /* ------------------------------------------------------------------------ */
  /* LOOK-AHEAD 3/4 CHRISTMAS NOCTURNE BGM SEQUENCER                          */
  /* ------------------------------------------------------------------------ */

  _startNocturneSequencer() {
    if (this._schedulerTimer) return;
    this._nextStepTime = this.ctx.currentTime + 0.05;
    this._stepIndex = 0;

    this._schedulerTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      // Guard against burst-scheduling stale notes after browser autoplay unlock or mobile tab resume!
      if (this._nextStepTime < this.ctx.currentTime - 0.15) {
        this._nextStepTime = this.ctx.currentTime + 0.04;
      }
      const horizon = this.ctx.currentTime + 0.14;
      while (this._nextStepTime < horizon) {
        this._scheduleWaltzStep(this._stepIndex, this._nextStepTime);
        // Subtle organic expressive waltz rubato (slight breath at end of every 4-bar phrase!)
        const slotInBar = this._stepIndex % 6;
        const barIdx = Math.floor(this._stepIndex / 6);
        const phraseBreath = barIdx % 4 === 3 && slotInBar === 5 ? 1.18 : 1.0;
        const humanize = (Math.random() - 0.5) * 0.008;
        this._nextStepTime += this._eighthDur * phraseBreath + humanize;
        this._stepIndex = (this._stepIndex + 1) % (NOCTURNE_SCORE.length * 6);
      }
    }, 30);
  }

  _scheduleWaltzStep(stepIdx, when) {
    const barIdx = Math.floor(stepIdx / 6);
    const slot = stepIdx % 6; // 0..5 (3/4 eighth-note pulses)
    const bar = NOCTURNE_SCORE[barIdx];

    // 1. Warm Chamber String Swell on beat 1 of every measure (softly ducked in landing & tarot)
    if (slot === 0) {
      const chordDur = this._eighthDur * 6.15;
      this._playStringChord(bar.chord, chordDur, when);
      // In Star-Sea cosmic mode, add a delicate upper Lydian aurora harmonic shimmer!
      if (this.mood === 'starsea' && barIdx % 2 === 0) {
        this._playMusicBoxTine(bar.chord[2] * 2, 0.05, 3.8, when + 0.06, (barIdx % 4 === 0 ? -0.55 : 0.55), false);
      }
    }

    // 2. Flowing 3/4 Harp Accompaniment Arpeggio across slots 0..5
    const arpFreq = bar.arp[slot];
    if (arpFreq) {
      const isDownbeat = slot === 0;
      const arpVel =
        this.mood === 'landing'
          ? isDownbeat ? 0.082 : 0.052
          : this.mood === 'tarot'
            ? isDownbeat ? 0.095 : 0.062
            : isDownbeat ? 0.088 : 0.056;
      const pan = -0.35 + (slot / 5) * 0.7;
      this._playHarpPluck(arpFreq, arpVel, isDownbeat ? 2.4 : 1.75, when, pan, false);
    }

    // 3. Swiss Antique Music-Box & Celesta Expressive Melody
    const melFreq = bar.mel[slot];
    if (melFreq) {
      // In Star-Sea mode, lift select sparkles an octave higher like twinkling cosmic stars!
      const playFreq = this.mood === 'starsea' && slot % 2 === 0 ? Math.min(N.D7, melFreq * 2) : melFreq;
      const vel =
        this.mood === 'landing'
          ? 0.165
          : this.mood === 'tarot'
            ? 0.095
            : 0.125;
      const dur = slot === 0 || slot === 3 ? 2.9 : 2.15;
      const pan = Math.sin(stepIdx * 0.35) * 0.32;
      this._playMusicBoxTine(playFreq, vel, dur, when, pan, false);
    }

    // 4. Delicate Tabletop Snowglobe Clockwork Escapement Tick (Landing mode only!)
    if (this.mood === 'landing' && (slot === 0 || slot === 2 || slot === 4)) {
      this._playClockworkTick(when, slot === 0);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* BESPOKE CINEMATIC INTERACTION SFX & 9 ORNAMENT MATERIAL VOICES           */
  /* ------------------------------------------------------------------------ */

  playBellNote(freq, velocity = 0.22, duration = 2.2, delay = 0, pan = 0) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    this._playMusicBoxTine(freq, velocity, duration, this.ctx.currentTime + delay, pan, true);
  }

  playChime(index) {
    const freq = this.chimeFreqs[index % this.chimeFreqs.length];
    this.playBellNote(freq, 0.22, 2.3, 0);
    this._playHarpPluck(freq * 0.5, 0.11, 1.9, this.ctx.currentTime + 0.02, 0, true);
  }

  /**
   * Delicate glass-crystal & snow-glitter shimmer when the user swipes/spins the tabletop snowglobe!
   */
  playSnowglobeShimmer(pan = 0) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this._lastShimmerTime < 0.26) return;
    this._lastShimmerTime = now;

    const pool = [N.A5, N.B5, N.D6, N.E6, N.Fs6, N.A6];
    const f1 = pool[Math.floor(Math.random() * pool.length)];
    const f2 = pool[Math.min(pool.length - 1, Math.floor(Math.random() * pool.length))];
    this._playMusicBoxTine(f1, 0.08, 1.35, now, pan * 0.5, true);
    this._playMusicBoxTine(f2, 0.055, 1.15, now + 0.055, -pan * 0.4, true);
  }

  /**
   * Cinematic Snowglobe Entry Sound:
   * Brass music-box latch click -> shimmering crystal glass portal refraction swoosh ->
   * radiant 5-note celesta welcome bloom as the world opens up!
   */
  playSnowglobeEnter() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Crisp antique brass wind-up latch clicks (3 rapid micro-ratchets)
    [0.0, 0.048, 0.095].forEach((t, idx) => {
      this._playClockworkTick(now + t, idx === 2);
      this._playMusicBoxTine(N.A5 * (1 + idx * 0.12), 0.045, 0.28, now + t, 0.25, true);
    });

    // 2. Crystal Glass Portal Refraction Whoosh (piercing smoothly through the glass sphere!)
    const dur = 1.15;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(380, now + 0.08);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.58);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.08 + dur);
    bp.Q.value = 2.2;

    const whooshG = this.ctx.createGain();
    whooshG.gain.setValueAtTime(0.0001, now + 0.08);
    whooshG.gain.linearRampToValueAtTime(0.14, now + 0.48);
    whooshG.gain.exponentialRampToValueAtTime(0.0001, now + 0.08 + dur);

    src.connect(bp);
    bp.connect(whooshG);
    whooshG.connect(this.sfxBus);
    whooshG.connect(this.reverbNode);
    src.start(now + 0.08, 0, dur + 0.05);

    // 3. Resonant Crystal Glass-Harmonica Chord Swell (D5 + F#5 + A5)
    [N.D5, N.Fs5, N.A5].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.14);
      g.gain.linearRampToValueAtTime(0.055, now + 0.62);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      const p = this._createPanner((idx - 1) * 0.45);
      osc.connect(g);
      g.connect(p);
      p.connect(this.reverbNode);
      p.connect(this.sfxBus);
      osc.start(now + 0.14);
      osc.stop(now + 2.5);
    });

    // 4. Radiant Celesta & Harp Welcome Arpeggio as camera settles inside the Starlit Pine!
    const bloom = [N.D5, N.Fs5, N.A5, N.D6, N.Fs6];
    bloom.forEach((f, idx) => {
      const t = now + 0.24 + idx * 0.095;
      const pan = -0.5 + idx * 0.25;
      this._playMusicBoxTine(f, 0.15, 3.0, t, pan, true);
      this._playHarpPluck(f * 0.5, 0.08, 2.2, t + 0.015, -pan * 0.6, true);
    });
  }

  /**
   * 9 Unmistakably Distinct Physical-Modeling Ornament Voices — every ornament sounds like its REAL object:
   *   styleId 6 (I)  : Lunar Crescent Pendant -> Bowed ethereal glass-harmonica shimmer + high starlight ping
   *   styleId 8 (II) : Starlight Hourglass    -> Hollow glass-bulb tap + vivid granular cascading sand pour
   *   styleId 1 (III): Crystal Snowflake      -> Chilly frost breath + crisp quartz icicle-prism tinkles
   *   styleId 0 (IV) : Fabergé Enamel Egg     -> Spring gold locket clasp click-pop + royal 4-note music-box
   *   styleId 3 (V)  : Brass Armillary        -> Crisp 6-tooth mechanical gear ratchet + spinning bronze hum
   *   styleId 7 (VI) : Royal Holly Wreath     -> Crisp winter pine-leaf rustle + festive sleigh-bell jingle
   *   styleId 2 (VII): Candle Lantern         -> Warm candle-flame ignition whoosh + wick crackles + glass clink
   *   styleId 4 (VIII): Emerald Teardrop      -> Unmistakable upward-chirping crystal water-droplet "plop-plink"
   *   styleId 5 (IX) : Baroque Golden Bell    -> Signature sculpted bronze Christmas handbell "叮——"
   */
  playOrnamentPluck(styleId = 6) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._duckMusicForOrnament(0.64, 0.42);

    if (styleId === 6) {
      // I · Lunar Crescent Pendant: Bowed crystal glass-harmonica fifth + shimmering moonbeam tremolo + star ping
      [
        [N.A5, 0.22, -0.35],
        [N.D6, 0.25, 0.35],
      ].forEach(([freq, peak, panPos], idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.996, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.1);

        const over = this.ctx.createOscillator();
        over.type = 'sine';
        over.frequency.setValueAtTime(freq * 2.0, now);

        // Silvery lunar shimmer LFO tremolo (6.4 Hz) applied BEFORE the main envelope (zero tail click!)
        const tremGain = this.ctx.createGain();
        tremGain.gain.value = 0.84;
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 6.2 + idx * 0.8;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 0.16;
        lfo.connect(lfoGain);
        lfoGain.connect(tremGain.gain);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.068);
        env.gain.exponentialRampToValueAtTime(peak * 0.48, now + 0.62);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.88);

        const overG = this.ctx.createGain();
        overG.gain.value = 0.26;

        const pan = this._createPanner(panPos);
        osc.connect(tremGain);
        over.connect(overG);
        overG.connect(tremGain);
        tremGain.connect(env);
        env.connect(pan);
        pan.connect(this.sfxBus);
        pan.connect(this.reverbNode);

        osc.start(now);
        over.start(now);
        lfo.start(now);
        osc.stop(now + 1.92);
        over.stop(now + 1.92);
        lfo.stop(now + 1.92);
      });

      // Crisp high celestial diamond-star twinkle glint at the crest
      const starAt = now + 0.07;
      [N.Fs6, N.D7].forEach((f, i) => {
        const sOsc = this.ctx.createOscillator();
        sOsc.type = 'sine';
        sOsc.frequency.setValueAtTime(f, starAt + i * 0.055);
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(0.0001, starAt + i * 0.055);
        sg.gain.linearRampToValueAtTime(0.155 - i * 0.035, starAt + i * 0.055 + 0.004);
        sg.gain.exponentialRampToValueAtTime(0.0001, starAt + i * 0.055 + 0.98);
        sOsc.connect(sg);
        sg.connect(this.sfxBus);
        sg.connect(this.reverbNode);
        sOsc.start(starAt + i * 0.055);
        sOsc.stop(starAt + i * 0.055 + 1.02);
      });
    } else if (styleId === 8) {
      // II · Starlight Crystal Hourglass: Hollow glass-bulb turn tap + vivid granular cascading golden sand!
      // 1. Crisp hollow glass bulb turnover tap
      [
        [1180, 0.22, 0.085],
        [1820, 0.26, 0.068],
        [3060, 0.17, 0.048],
      ].forEach(([f, amp, dur]) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.95, now + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(this.sfxBus);
        g.connect(this.reverbNode);
        osc.start(now);
        osc.stop(now + dur + 0.025);
      });

      // 2. Dual-band silky cascading golden sand stream (warm mid-sand + sparkling fine crystal grains!)
      const sandDur = 0.72;
      [
        { f0: 3600, f1: 2050, q: 1.15, peak: 0.56, offset: 0.15 },
        { f0: 6800, f1: 3800, q: 1.35, peak: 0.48, offset: 0.55 },
      ].forEach(({ f0, f1, q, peak, offset }) => {
        const sandSrc = this.ctx.createBufferSource();
        sandSrc.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f0, now + 0.022);
        bp.frequency.exponentialRampToValueAtTime(f1, now + 0.022 + sandDur);
        bp.Q.value = q;
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(0.0001, now + 0.022);
        sg.gain.linearRampToValueAtTime(peak, now + 0.085);
        sg.gain.linearRampToValueAtTime(peak * 0.7, now + 0.38);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.022 + sandDur);
        sandSrc.connect(bp);
        bp.connect(sg);
        sg.connect(this.sfxBus);
        sg.connect(this.reverbNode);
        sandSrc.start(now + 0.022, offset, sandDur + 0.04);
      });

      // 3. 14 vivid pattering micro-sand grains hitting the lower crystal bulb!
      for (let k = 0; k < 14; k++) {
        const gt = now + 0.048 + k * 0.038 + Math.random() * 0.015;
        const gSrc = this.ctx.createBufferSource();
        gSrc.buffer = this.noiseBuffer;
        const gBp = this.ctx.createBiquadFilter();
        gBp.type = 'bandpass';
        gBp.frequency.value = 3800 + Math.random() * 3800;
        gBp.Q.value = 3.2;
        const gg = this.ctx.createGain();
        const peak = (0.28 + Math.random() * 0.12) * (1 - k / 19);
        gg.gain.setValueAtTime(0.0001, gt);
        gg.gain.linearRampToValueAtTime(peak, gt + 0.002);
        gg.gain.exponentialRampToValueAtTime(0.0001, gt + 0.024);
        const gp = this._createPanner((k % 2 === 0 ? -1 : 1) * (0.15 + Math.random() * 0.35));
        gSrc.connect(gBp);
        gBp.connect(gg);
        gg.connect(gp);
        gp.connect(this.sfxBus);
        gSrc.start(gt, Math.random() * 1.4, 0.032);
      }

      // 4. Delicate crystal-sand shimmer glints inside the glass waist
      [3520.0, 4186.0, 4698.6].forEach((f, idx) => {
        const st = now + 0.12 + idx * 0.14;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, st);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.085, st + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.24);
        const p = this._createPanner((idx - 1) * 0.28);
        osc.connect(g);
        g.connect(p);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);
        osc.start(st);
        osc.stop(st + 0.27);
      });
    } else if (styleId === 1) {
      // III · Crystal Snowflake Medallion: Chilly winter frost air + crisp quartz icicle-prism tinkles!
      // 1. Crisp frosty crystal shimmer breath (dual-band so mobile speakers carry icy sparkle clearly)
      [
        { type: 'bandpass', freq: 4200, q: 1.1, peak: 0.36, dur: 0.22, offset: 0.6 },
        { type: 'highpass', freq: 5800, q: 0.7, peak: 0.24, dur: 0.19, offset: 0.9 },
      ].forEach(({ type, freq, q, peak, dur, offset }) => {
        const fSrc = this.ctx.createBufferSource();
        fSrc.buffer = this.noiseBuffer;
        const fFilt = this.ctx.createBiquadFilter();
        fFilt.type = type;
        fFilt.frequency.value = freq;
        fFilt.Q.value = q;
        const fg = this.ctx.createGain();
        fg.gain.setValueAtTime(0.0001, now);
        fg.gain.linearRampToValueAtTime(peak, now + 0.016);
        fg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        fSrc.connect(fFilt);
        fFilt.connect(fg);
        fg.connect(this.sfxBus);
        fg.connect(this.reverbNode);
        fSrc.start(now, offset, dur + 0.03);
      });

      // 2. Pure crystal ice-plate fundamental anchor strike (gives immediate body under the high prisms)
      const anchorOsc = this.ctx.createOscillator();
      anchorOsc.type = 'sine';
      anchorOsc.frequency.setValueAtTime(N.D6, now);
      const anchorG = this.ctx.createGain();
      anchorG.gain.setValueAtTime(0.0001, now);
      anchorG.gain.linearRampToValueAtTime(0.16, now + 0.0025);
      anchorG.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      anchorOsc.connect(anchorG);
      anchorG.connect(this.sfxBus);
      anchorG.connect(this.reverbNode);
      anchorOsc.start(now);
      anchorOsc.stop(now + 1.0);

      // 3. 5 ultra-pure quartz icicle rod tinkles (high glassy partials 1.0 & 2.756x, bright icy sparkle)
      const iceNotes = [2349.3, 2959.9, 3520.0, 4186.0, 4698.6];
      iceNotes.forEach((f, i) => {
        const t = now + i * 0.042;
        const pan = this._createPanner((i - 2) * 0.28);
        pan.connect(this.sfxBus);
        pan.connect(this.reverbNode);

        [
          [1.0, 0.21 - i * 0.015, 0.92],
          [2.756, 0.092, 0.26],
        ].forEach(([mult, amp, dur]) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(Math.min(13500, f * mult), t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(amp, t + 0.0018);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(pan);
          osc.start(t);
          osc.stop(t + dur + 0.03);
        });
      });
    } else if (styleId === 0) {
      // IV · Fabergé Enamel Egg: Tactile gold locket clasp "click-pop" + warm enamel tap + royal music-box motif!
      // 1. Two-stage spring brass jewelry clasp click (0ms & 44ms)
      [0, 0.044].forEach((offset, idx) => {
        const cSrc = this.ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;
        const cBp = this.ctx.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.value = idx === 0 ? 3400 : 2400;
        cBp.Q.value = 2.2;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now + offset);
        cg.gain.linearRampToValueAtTime(idx === 0 ? 0.56 : 0.42, now + offset + 0.0025);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.03);
        cSrc.connect(cBp);
        cBp.connect(cg);
        cg.connect(this.sfxBus);
        cSrc.start(now + offset, 0.3, 0.042);

        const snap = this.ctx.createOscillator();
        snap.type = 'triangle';
        snap.frequency.setValueAtTime(idx === 0 ? 2850 : 2180, now + offset);
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(0.0001, now + offset);
        sg.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.12, now + offset + 0.002);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.035);
        snap.connect(sg);
        sg.connect(this.sfxBus);
        snap.start(now + offset);
        snap.stop(now + offset + 0.042);
      });

      // 2. Warm hollow porcelain-enamel egg knock
      const knock = this.ctx.createOscillator();
      knock.type = 'triangle';
      knock.frequency.setValueAtTime(660, now + 0.012);
      knock.frequency.exponentialRampToValueAtTime(410, now + 0.075);
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime(0.0001, now + 0.012);
      kg.gain.linearRampToValueAtTime(0.32, now + 0.016);
      kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.092);
      knock.connect(kg);
      kg.connect(this.sfxBus);
      knock.start(now + 0.012);
      knock.stop(now + 0.1);

      // 3. Signature hidden imperial 4-note antique music-box flourish
      [N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => {
        this._playMusicBoxTine(f, 0.225, 2.05, now + 0.085 + i * 0.068, -0.3 + i * 0.2, true);
      });
    } else if (styleId === 3) {
      // V · Celestial Brass Armillary: Crisp 6-tooth mechanical gear ratchet whir + rotating bronze gyroscope hum!
      const ratchetTimes = [0, 0.028, 0.06, 0.098, 0.144, 0.2];
      ratchetTimes.forEach((dt, idx) => {
        const t = now + dt;
        // Sharp brass gear tooth click
        const gSrc = this.ctx.createBufferSource();
        gSrc.buffer = this.noiseBuffer;
        const gBp = this.ctx.createBiquadFilter();
        gBp.type = 'bandpass';
        gBp.frequency.value = 2600 + idx * 240;
        gBp.Q.value = 2.4;
        const gg = this.ctx.createGain();
        gg.gain.setValueAtTime(0.0001, t);
        gg.gain.linearRampToValueAtTime(0.54 - idx * 0.036, t + 0.002);
        gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
        gSrc.connect(gBp);
        gBp.connect(gg);
        gg.connect(this.sfxBus);
        gSrc.start(t, 0.2 + idx * 0.11, 0.035);

        // Resonant brass escapement metallic ping
        const ping = this.ctx.createOscillator();
        ping.type = 'triangle';
        ping.frequency.setValueAtTime(1880 + idx * 105, t);
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.0001, t);
        pg.gain.linearRampToValueAtTime(0.19 - idx * 0.01, t + 0.002);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.058);
        ping.connect(pg);
        pg.connect(this.sfxBus);
        pg.connect(this.reverbNode);
        ping.start(t);
        ping.stop(t + 0.068);
      });

      // Warm rotating bronze gyroscope chord hum (stereo Doppler swirl applied BEFORE decay envelope!)
      [
        [N.E4, 0.17, -0.35],
        [N.B4, 0.175, 0.35],
        [N.E5 * 1.003, 0.145, 0.0],
        [N.B5, 0.095, 0.14],
      ].forEach(([freq, peak, panPos], idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.025);
        const tremGain = this.ctx.createGain();
        tremGain.gain.value = 0.8;
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 4.6 + idx * 0.85;
        const lfoG = this.ctx.createGain();
        lfoG.gain.value = 0.2;
        lfo.connect(lfoG);
        lfoG.connect(tremGain.gain);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + 0.025);
        g.gain.linearRampToValueAtTime(peak, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.42);
        const p = this._createPanner(panPos);
        osc.connect(tremGain);
        tremGain.connect(g);
        g.connect(p);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);
        osc.start(now + 0.025);
        lfo.start(now + 0.025);
        osc.stop(now + 1.48);
        lfo.stop(now + 1.48);
      });
    } else if (styleId === 7) {
      // VI · Royal Holly Wreath: Crisp winter pine-leaf rustle + festive miniature Christmas sleigh-bell shake!
      // 1. Dual-band evergreen holly foliage brush ("沙刷")
      [
        [1850, 0.46, 0.25, 0.0],
        [4200, 0.38, 0.21, 0.03],
      ].forEach(([freq, peak, dur, delay]) => {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(freq, now + delay);
        bp.frequency.exponentialRampToValueAtTime(freq * 1.28, now + delay + dur * 0.5);
        bp.frequency.exponentialRampToValueAtTime(freq * 0.85, now + delay + dur);
        bp.Q.value = 1.15;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(peak, now + delay + 0.042);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxBus);
        src.start(now + delay, 0.35 + delay * 2, dur + 0.04);
      });

      // 2. Double festive shake of miniature Christmas sleigh-bell jingles ("铃铃—铃铃!")
      const jingleFreqs = [2960, 3680, 4420, 5190, 6110, 7240, 8360];
      [0.032, 0.185].forEach((shakeOffset, shakeIdx) => {
        const shakeScale = shakeIdx === 0 ? 1.0 : 0.78;
        jingleFreqs.forEach((jf, k) => {
          const jt = now + shakeOffset + k * 0.0065 + Math.random() * 0.007;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(jf * (0.98 + Math.random() * 0.04), jt);
          const jg = this.ctx.createGain();
          jg.gain.setValueAtTime(0.0001, jt);
          jg.gain.linearRampToValueAtTime(0.118 * shakeScale, jt + 0.002);
          jg.gain.exponentialRampToValueAtTime(0.0001, jt + 0.28 + (k % 3) * 0.065);
          const jp = this._createPanner((k % 2 === 0 ? -0.35 : 0.35) * (shakeIdx === 0 ? 1 : -1));
          osc.connect(jg);
          jg.connect(jp);
          jp.connect(this.sfxBus);
          jp.connect(this.reverbNode);
          osc.start(jt);
          osc.stop(jt + 0.42);
        });
      });
    } else if (styleId === 2) {
      // VII · Victorian Candle Lantern: Warm candle-flame ignition "呼—" + cozy wick crackles + brass-glass clink!
      // 1. Dual-band breathy flame ignition bloom (low-mid warmth + mid-high flame rush audible on phone speakers!)
      const flameDur = 0.46;
      [
        { f0: 220, f1: 780, f2: 280, q: 0.9, peak: 0.66, offset: 0.08 },
        { f0: 920, f1: 2250, f2: 780, q: 1.1, peak: 0.34, offset: 0.62 },
      ].forEach(({ f0, f1, f2, q, peak, offset }) => {
        const fSrc = this.ctx.createBufferSource();
        fSrc.buffer = this.noiseBuffer;
        const fBp = this.ctx.createBiquadFilter();
        fBp.type = 'bandpass';
        fBp.frequency.setValueAtTime(f0, now);
        fBp.frequency.exponentialRampToValueAtTime(f1, now + 0.105);
        fBp.frequency.exponentialRampToValueAtTime(f2, now + flameDur);
        fBp.Q.value = q;
        const fg = this.ctx.createGain();
        fg.gain.setValueAtTime(0.0001, now);
        fg.gain.linearRampToValueAtTime(peak, now + 0.068);
        fg.gain.exponentialRampToValueAtTime(0.0001, now + flameDur);
        fSrc.connect(fBp);
        fBp.connect(fg);
        fg.connect(this.sfxBus);
        fg.connect(this.reverbNode);
        fSrc.start(now, offset, flameDur + 0.04);
      });

      // 2. Cozy tiny fireplace/wick ember crackle snaps
      [0.075, 0.16, 0.25, 0.33].forEach((dt, idx) => {
        const ct = now + dt;
        const cSrc = this.ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;
        const cBp = this.ctx.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.value = 3100 + idx * 580;
        cBp.Q.value = 2.0;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, ct);
        cg.gain.linearRampToValueAtTime(0.42 - idx * 0.045, ct + 0.0018);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.019);
        cSrc.connect(cBp);
        cBp.connect(cg);
        cg.connect(this.sfxBus);
        cSrc.start(ct, 0.5 + idx * 0.2, 0.028);
      });

      // 3. Delicate brass lantern bail & curved glass chimney clink
      const clinkAt = now + 0.042;
      [
        [1520, 0.21, 0.48],
        [2485, 0.155, 0.34],
      ].forEach(([f, amp, dur]) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, clinkAt);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, clinkAt);
        g.gain.linearRampToValueAtTime(amp, clinkAt + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, clinkAt + dur);
        osc.connect(g);
        g.connect(this.sfxBus);
        g.connect(this.reverbNode);
        osc.start(clinkAt);
        osc.stop(clinkAt + dur + 0.04);
      });
    } else if (styleId === 4) {
      // VIII · Emerald Filigree Finial: Unmistakable crystal liquid water-droplet "滴咚!" + emerald ripple!
      // 1. Primary & secondary Minnaert bubble upward-chirp droplets ("滴咚") with crystalline shimmer harmonic
      [
        { delay: 0.0, f0: 470, f1: 1280, dur: 0.086, amp: 0.34, pan: -0.18 },
        { delay: 0.115, f0: 760, f1: 1940, dur: 0.072, amp: 0.25, pan: 0.24 },
      ].forEach(({ delay, f0, f1, dur, amp, pan }) => {
        const t = now + delay;
        const p = this._createPanner(pan);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);

        [
          [1.0, amp],
          [2.0, amp * 0.32],
        ].forEach(([mult, a]) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f0 * mult, t);
          osc.frequency.exponentialRampToValueAtTime(f1 * mult, t + dur);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(a, t + 0.007);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.045);
          osc.connect(g);
          g.connect(p);
          osc.start(t);
          osc.stop(t + dur + 0.065);
        });
      });

      // 2. Luminous liquid emerald ripple resonance halo blooming after the droplets
      [N.Fs5, N.Cs6].forEach((f, idx) => {
        const rt = now + 0.085 + idx * 0.06;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, rt);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, rt);
        g.gain.linearRampToValueAtTime(0.155 - idx * 0.032, rt + 0.042);
        g.gain.exponentialRampToValueAtTime(0.0001, rt + 1.2);
        const p = this._createPanner(idx === 0 ? -0.3 : 0.3);
        osc.connect(g);
        g.connect(p);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);
        osc.start(rt);
        osc.stop(rt + 1.25);
      });
    } else {
      // IX · Baroque Golden Bell (styleId === 5): Signature sculpted bronze Christmas handbell "叮——"!
      const base = N.D6;
      // Crisp physical brass clapper strike transient
      const cSrc = this.ctx.createBufferSource();
      cSrc.buffer = this.noiseBuffer;
      const cBp = this.ctx.createBiquadFilter();
      cBp.type = 'bandpass';
      cBp.frequency.value = 4600;
      cBp.Q.value = 2.1;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.28, now + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      cSrc.connect(cBp);
      cBp.connect(cg);
      cg.connect(this.sfxBus);
      cSrc.start(now, 0.1, 0.028);

      // Authentic bronze bell minor-third inharmonic partial series
      [
        [1.0, 0.2, 2.8],
        [2.0, 0.1, 1.9],
        [2.41, 0.078, 1.3],
        [3.01, 0.058, 0.95],
        [4.18, 0.036, 0.55],
      ].forEach(([mult, amp, dur], idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * mult, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.0035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        const p = this._createPanner((idx % 2 === 0 ? -1 : 1) * 0.14);
        osc.connect(g);
        g.connect(p);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      });
    }
  }

  /**
   * Grand Cinematic Gift Reveal Fanfare ("打开礼物" -> 3D Gilded Tarot Card emergence):
   * Silky ribbon-untie stardust sweep + sweeping stereo concert-harp glissando + radiant celesta chord!
   */
  playGiftFanfare() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Silky rising stardust vortex shimmer sweep
    const dur = 0.85;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(4400, now + dur * 0.72);
    bp.frequency.exponentialRampToValueAtTime(1200, now + dur);
    bp.Q.value = 1.9;

    const wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.0001, now);
    wg.gain.linearRampToValueAtTime(0.11, now + 0.22);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(wg);
    wg.connect(this.sfxBus);
    wg.connect(this.reverbNode);
    src.start(now, 0.3, dur + 0.05);

    // 2. Sweeping Stereo Concert Harp Glissando (Dmaj9!)
    const gliss = [N.D4, N.Fs4, N.A4, N.Cs5, N.D5, N.E5, N.Fs5, N.A5, N.D6, N.Fs6];
    gliss.forEach((f, i) => {
      const t = now + i * 0.048;
      const pan = -0.6 + (i / (gliss.length - 1)) * 1.2;
      this._playHarpPluck(f, 0.11 + (i === gliss.length - 1 ? 0.05 : 0), 2.8, t, pan, true);
      if (i >= 5) {
        this._playMusicBoxTine(f, 0.12, 3.1, t + 0.015, pan * 0.8, true);
      }
    });
  }

  /**
   * Heavyweight Gilded-Relief Velvet Tarot Card Flip Foley:
   * ZERO music-box chimes! Pure physical card-flip snap + stereo air flutter +
   * genuine metallic gold-leaf / antique-bronze plate shimmer partials!
   */
  playCardFlip(toBack = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Tactile thick cardstock edge flick snap (crisp 35ms impulse)
    const snapSrc = this.ctx.createBufferSource();
    snapSrc.buffer = this.noiseBuffer;
    const snapBp = this.ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.value = toBack ? 1650 : 2200;
    snapBp.Q.value = 2.4;
    const snapG = this.ctx.createGain();
    snapG.gain.setValueAtTime(0.0001, now);
    snapG.gain.linearRampToValueAtTime(0.18, now + 0.004);
    snapG.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    snapSrc.connect(snapBp);
    snapBp.connect(snapG);
    snapG.connect(this.sfxBus);
    snapSrc.start(now, 0.15, 0.05);

    // 2. Fast stereo panning velvet-card air flutter across the spin arc
    const dur = 0.24;
    const airSrc = this.ctx.createBufferSource();
    airSrc.buffer = this.noiseBuffer;
    const airBp = this.ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.setValueAtTime(toBack ? 980 : 680, now + 0.015);
    airBp.frequency.exponentialRampToValueAtTime(toBack ? 520 : 1480, now + 0.015 + dur);
    airBp.Q.value = 1.4;
    const airG = this.ctx.createGain();
    airG.gain.setValueAtTime(0.0001, now + 0.015);
    airG.gain.linearRampToValueAtTime(0.15, now + 0.085);
    airG.gain.exponentialRampToValueAtTime(0.0001, now + 0.015 + dur);

    const airPan = this._createPanner(toBack ? -0.55 : 0.55);
    if (airPan.pan) {
      airPan.pan.setValueAtTime(toBack ? -0.55 : 0.55, now + 0.015);
      airPan.pan.linearRampToValueAtTime(toBack ? 0.55 : -0.55, now + 0.015 + dur);
    }
    airSrc.connect(airBp);
    airBp.connect(airG);
    airG.connect(airPan);
    airPan.connect(this.sfxBus);
    airSrc.start(now + 0.015, 0.45, dur + 0.04);

    // 3. Genuine Metallic Gold-Foil / Burnished-Bronze Plate Shimmer Overtones (inharmonic shimmer + subtle beat!)
    const foilPartials = toBack
      ? [
          [1760, 0.045, 0.62],
          [2695, 0.042, 0.52],
          [4012, 0.032, 0.42],
          [5640, 0.02, 0.3],
        ]
      : [
          [2349, 0.048, 0.68],
          [3580, 0.046, 0.58],
          [5290, 0.036, 0.46],
          [7420, 0.022, 0.34],
        ];

    const metalStart = now + 0.055;
    foilPartials.forEach(([freq, amp, tail], idx) => {
      // Paired slightly detuned metallic partials (+8 Hz shimmer beat!) produce real brushed-gold sheen!
      [-4.5, 4.5].forEach((offsetHz, side) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + offsetHz, metalStart);
        osc.frequency.exponentialRampToValueAtTime((freq + offsetHz) * 0.992, metalStart + tail);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, metalStart);
        g.gain.linearRampToValueAtTime(amp, metalStart + 0.012 + idx * 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, metalStart + tail);

        const p = this._createPanner(side === 0 ? -0.35 : 0.35);
        osc.connect(g);
        g.connect(p);
        p.connect(this.sfxBus);
        p.connect(this.reverbNode);

        osc.start(metalStart);
        osc.stop(metalStart + tail + 0.05);
      });
    });
  }

  /**
   * Snappy directional satin-velvet card slide + crisp antique brass frame click (ZERO bell melody!).
   */
  playCardSwitch(delta = 1) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const dir = delta >= 0 ? 1 : -1;

    // 1. Tight directional satin-card glide sweeping cleanly across stereo field
    const dur = 0.15;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(dir > 0 ? 1400 : 2300, now);
    hp.frequency.exponentialRampToValueAtTime(dir > 0 ? 2900 : 1250, now + dur);
    hp.Q.value = 2.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.022);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const pan = this._createPanner(-0.6 * dir);
    if (pan.pan) {
      pan.pan.setValueAtTime(-0.6 * dir, now);
      pan.pan.linearRampToValueAtTime(0.6 * dir, now + dur);
    }
    src.connect(hp);
    hp.connect(g);
    g.connect(pan);
    pan.connect(this.sfxBus);
    src.start(now, 0.72, dur + 0.03);

    // 2. Single crisp antique brass bezel settling tick at end of slide (metallic, ultra-clean!)
    const clickAt = now + 0.09;
    [dir > 0 ? 2960 : 2540, dir > 0 ? 4620 : 3980].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, clickAt);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, clickAt);
      cg.gain.linearRampToValueAtTime(i === 0 ? 0.065 : 0.04, clickAt + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.0001, clickAt + (i === 0 ? 0.16 : 0.11));
      const cp = this._createPanner(0.35 * dir);
      osc.connect(cg);
      cg.connect(cp);
      cp.connect(this.sfxBus);
      cp.connect(this.reverbNode);
      osc.start(clickAt);
      osc.stop(clickAt + 0.19);
    });
  }

  playPageTurn() {
    this.playCardFlip(false);
  }

  /**
   * Gentle metallic velvet clasp closure + muted bass settle when returning from Tarot back to Starlit Pine.
   */
  playTarotClose() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Soft downward velvet glide
    const dur = 0.24;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + dur);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now, 0.35, dur + 0.03);

    // Warm antique brass clasp closure click
    [1680, 2610].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.08);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.08);
      cg.gain.linearRampToValueAtTime(i === 0 ? 0.06 : 0.035, now + 0.084);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(cg);
      cg.connect(this.sfxBus);
      cg.connect(this.reverbNode);
      osc.start(now + 0.08);
      osc.stop(now + 0.36);
    });
  }

  /**
   * Bright, Weightless, Wondrous Starlight Transformation for "绽放星海" / "聚拢星树":
   *   - Scatter: Exhilarating luminous Lydian (#4 G#) crystalline wind-chime spiral + silky high starlight mist +
   *     weightless glass-harmonica aurora halo (ZERO heavy dark sub-bass or muffled gloom!).
   *   - Gather : Sparkling wide-to-center descending crystal chime spiral culminating in a bright star-crown chord!
   */
  playMorph(scattered) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (scattered) {
      // 1. Silky, bright high-air starlight expansion breeze (weightless & airy — NEVER muddy!)
      const dur = 1.35;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(6800, now + 0.72);
      bp.frequency.exponentialRampToValueAtTime(2400, now + dur);
      bp.Q.value = 1.4;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.0001, now);
      wg.gain.linearRampToValueAtTime(0.11, now + 0.24);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(wg);
      wg.connect(this.sfxBus);
      wg.connect(this.reverbNode);
      src.start(now, 0.05, dur + 0.05);

      // 2. Exhilarating 14-Note Lydian Cosmic Wonder Spiral (G#5 & G#6 give pure celestial awe!)
      const spiral = [
        N.D5, N.E5, N.Fs5, N.Gs5, N.A5, N.B5, N.Cs6,
        N.D6, N.E6, N.Fs6, N.Gs6, N.A6, N.B6, N.D7,
      ];
      spiral.forEach((f, idx) => {
        const t = now + idx * 0.042;
        const pan = Math.sin(idx * 0.85) * 0.85;
        const vel = 0.095 + (idx / spiral.length) * 0.055;
        this._playMusicBoxTine(f, vel, 2.6 + idx * 0.08, t, pan, true);
      });

      // 3. Weightless Luminous Glass-Harmonica Aurora Halo (pure high crystalline shimmer, ZERO heavy mud!)
      [N.A5, N.E6, N.B6].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.14);
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(0.0001, now + 0.14);
        hg.gain.linearRampToValueAtTime(0.048 - idx * 0.01, now + 0.58);
        hg.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);
        const hp = this._createPanner((idx - 1) * 0.65);
        osc.connect(hg);
        hg.connect(hp);
        hp.connect(this.reverbNode);
        hp.connect(this.sfxBus);
        osc.start(now + 0.14);
        osc.stop(now + 2.75);
      });
    } else {
      // 1. Bright silky inward starlight breeze sweeping smoothly from high air to warm focus
      const dur = 0.85;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(5600, now);
      bp.frequency.exponentialRampToValueAtTime(1350, now + dur);
      bp.Q.value = 1.6;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.0001, now);
      wg.gain.linearRampToValueAtTime(0.095, now + 0.35);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(wg);
      wg.connect(this.sfxBus);
      wg.connect(this.reverbNode);
      src.start(now, 0.4, dur + 0.04);

      // 2. Sparkling Wide-to-Center Descending Crystal Chime Spiral converging cleanly onto the Starlit Pine!
      const gather = [N.D7, N.B6, N.A6, N.Fs6, N.E6, N.D6, N.B5, N.A5, N.Fs5, N.D5];
      gather.forEach((f, idx) => {
        const u = idx / (gather.length - 1);
        const t = now + idx * 0.052;
        const pan = (1 - u) * (idx % 2 === 0 ? -0.82 : 0.82); // spirals smoothly inward to center 0!
        this._playMusicBoxTine(f, 0.095 + u * 0.045, 2.0, t, pan, true);
      });

      // 3. Radiant Star-Crown Lock-In Chord as the tree settles crisply into place!
      const lockAt = now + 0.56;
      [N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => {
        this._playHarpPluck(f, 0.105, 2.3, lockAt + i * 0.02, (i - 1.5) * 0.22, true);
      });
    }
  }

  /**
   * Stage 1 of Fireworks: Authentic Ascending Skyrocket Whistle + Sizzling Propellant Tail!
   * Duration matches the exact 3D rocket flight time so the whistle peaks right at detonation!
   */
  playFireworkLaunch(pan = 0, duration = 0.56) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.32, Math.min(0.85, duration));
    const panner = this._createPanner(pan);
    panner.connect(this.sfxBus);
    panner.connect(this.reverbNode);

    // 1. Authentic Rising Skyrocket Whistle (clear screaming upward pitch sweep + micro-flutter!)
    const whistle = this.ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(640, now);
    whistle.frequency.exponentialRampToValueAtTime(2480, now + dur * 0.88);
    whistle.frequency.exponentialRampToValueAtTime(2150, now + dur);

    // Subtle fast aerodynamic flutter modulation on the whistle pitch
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 34;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 42;
    lfo.connect(lfoDepth);
    lfoDepth.connect(whistle.frequency);

    const wGain = this.ctx.createGain();
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(0.095, now + 0.055);
    wGain.gain.setValueAtTime(0.088, now + dur * 0.72);
    wGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    whistle.connect(wGain);
    wGain.connect(panner);
    lfo.start(now);
    whistle.start(now);
    lfo.stop(now + dur + 0.04);
    whistle.stop(now + dur + 0.04);

    // 2. Crisp Sizzling Propellant Flame Tail Whoosh (bright high-mid rocket rush!)
    const fizzSrc = this.ctx.createBufferSource();
    fizzSrc.buffer = this.noiseBuffer;
    const fizzBp = this.ctx.createBiquadFilter();
    fizzBp.type = 'bandpass';
    fizzBp.frequency.setValueAtTime(1600, now);
    fizzBp.frequency.exponentialRampToValueAtTime(5200, now + dur * 0.85);
    fizzBp.Q.value = 1.3;

    const fGain = this.ctx.createGain();
    fGain.gain.setValueAtTime(0.0001, now);
    fGain.gain.linearRampToValueAtTime(0.16, now + 0.045);
    fGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    fizzSrc.connect(fizzBp);
    fizzBp.connect(fGain);
    fGain.connect(panner);
    fizzSrc.start(now, Math.random() * 1.1, dur + 0.05);
  }

  /**
   * Stage 2 of Fireworks: Bright, Crisp Explosive Sky Crack + Punchy Boom + Sparkling Willow Crackle Rain!
   * Zero muffled dullness — sharp crisp detonation transient + glittering high-frequency sizzle!
   */
  playFirework(pan = 0) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const panner = this._createPanner(pan);
    panner.connect(this.sfxBus);
    panner.connect(this.reverbNode);

    // 1. Sharp, Crisp High-Mid Explosive Firework SNAP / CRACK (removes all muddy dullness!)
    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    const crackHp = this.ctx.createBiquadFilter();
    crackHp.type = 'bandpass';
    crackHp.frequency.setValueAtTime(3400, now);
    crackHp.frequency.exponentialRampToValueAtTime(1400, now + 0.11);
    crackHp.Q.value = 0.7;
    const crackG = this.ctx.createGain();
    crackG.gain.setValueAtTime(0.0001, now);
    crackG.gain.linearRampToValueAtTime(0.36, now + 0.003);
    crackG.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    crackSrc.connect(crackHp);
    crackHp.connect(crackG);
    crackG.connect(panner);
    crackSrc.start(now, Math.random() * 0.8, 0.16);

    // 2. Tight, Punchy Shell Detonation Boom (clean & energetic, never sluggish/boomy!)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.26);
    const boomLp = this.ctx.createBiquadFilter();
    boomLp.type = 'lowpass';
    boomLp.frequency.value = 420;
    const boomG = this.ctx.createGain();
    boomG.gain.setValueAtTime(0.0001, now);
    boomG.gain.linearRampToValueAtTime(0.3, now + 0.008);
    boomG.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(boomLp);
    boomLp.connect(boomG);
    boomG.connect(panner);
    osc.start(now);
    osc.stop(now + 0.38);

    // 3. Airy Wide Starburst Bloom Whoosh (bright mid-high outward scatter!)
    const bloomSrc = this.ctx.createBufferSource();
    bloomSrc.buffer = this.noiseBuffer;
    const bloomHp = this.ctx.createBiquadFilter();
    bloomHp.type = 'highpass';
    bloomHp.frequency.setValueAtTime(950, now);
    const bloomLp = this.ctx.createBiquadFilter();
    bloomLp.type = 'lowpass';
    bloomLp.frequency.setValueAtTime(6800, now);
    bloomLp.frequency.exponentialRampToValueAtTime(1800, now + 0.55);
    const blG = this.ctx.createGain();
    blG.gain.setValueAtTime(0.0001, now);
    blG.gain.linearRampToValueAtTime(0.22, now + 0.015);
    blG.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    bloomSrc.connect(bloomHp);
    bloomHp.connect(bloomLp);
    bloomLp.connect(blG);
    blG.connect(panner);
    bloomSrc.start(now, Math.random() * 1.0, 0.62);

    // 4. Crisp High-Frequency Weeping-Willow Snap-Crackle-Pop Rain (16 glittering stereo crackles!)
    const crackleCount = 16;
    for (let i = 0; i < crackleCount; i++) {
      const delay = 0.09 + i * 0.048 + Math.random() * 0.045;
      const cPan = Math.max(-1, Math.min(1, pan + (Math.random() - 0.5) * 0.95));
      const cp = this._createPanner(cPan);
      cp.connect(this.sfxBus);
      cp.connect(this.reverbNode);

      const cSrc = this.ctx.createBufferSource();
      cSrc.buffer = this.noiseBuffer;
      const cHp = this.ctx.createBiquadFilter();
      cHp.type = 'bandpass';
      cHp.frequency.value = 4600 + Math.random() * 5200;
      cHp.Q.value = 2.6;
      const cg = this.ctx.createGain();
      const peak = (0.12 + Math.random() * 0.06) * (1 - (i / crackleCount) * 0.55);
      cg.gain.setValueAtTime(0.0001, now + delay);
      cg.gain.linearRampToValueAtTime(peak, now + delay + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.028 + Math.random() * 0.02);
      cSrc.connect(cHp);
      cHp.connect(cg);
      cg.connect(cp);
      cSrc.start(now + delay, Math.random() * 1.6, 0.06);
    }
  }

  dispose() {
    if (this._schedulerTimer) {
      clearInterval(this._schedulerTimer);
      this._schedulerTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
