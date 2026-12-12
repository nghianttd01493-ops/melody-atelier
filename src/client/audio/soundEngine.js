// Web Audio API Sample & Synthesizer Engine for Melody Music
// Supports real sampled AudioBuffer playback, polyphonic strumming,
// multi-channel mixing console with 3-band EQ, and studio monitor reference deck.

const ENHARMONIC_EQUIV = {
  'C#': 'Db', 'Db': 'C#',
  'D#': 'Eb', 'Eb': 'D#',
  'F#': 'Gb', 'Gb': 'F#',
  'G#': 'Ab', 'Ab': 'G#',
  'A#': 'Bb', 'Bb': 'A#',
};

export function resolveNoteSampleUrl(notesMap, noteName) {
  if (!notesMap || !noteName) return null;
  if (notesMap[noteName]) return notesMap[noteName];
  const match = /^([A-G][#b])(\d+)$/.exec(noteName);
  if (match) {
    const alt = ENHARMONIC_EQUIV[match[1]];
    if (alt && notesMap[`${alt}${match[2]}`]) {
      return notesMap[`${alt}${match[2]}`];
    }
  }
  return null;
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.listeners = new Set();
    this.bufferCache = new Map();
    this.loadingPromises = new Map();
    this.activeTimers = new Set();
    this.activeOneShots = new Set();
    this.mixerChannels = new Map();
    this.monitorState = {
      source: null,
      lowFilter: null,
      midFilter: null,
      highFilter: null,
      panner: null,
      gain: null,
      playingId: null,
      volume: 0.85,
      muted: false,
      pan: 0,
      eq: { low: 0, mid: 0, high: 0 },
    };
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getDestinationNode() {
    this.ensureContext();
    return this.masterGain || (this.ctx ? this.ctx.destination : null);
  }

  getAnalyser() {
    this.ensureContext();
    return this.analyser;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(event) {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  async loadSample(url) {
    if (!url) return null;
    if (this.bufferCache.has(url)) {
      return this.bufferCache.get(url);
    }
    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url);
    }
    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((buffer) => {
        this.bufferCache.set(url, buffer);
        this.loadingPromises.delete(url);
        return buffer;
      })
      .catch(() => {
        this.loadingPromises.delete(url);
        return null;
      });

    this.loadingPromises.set(url, promise);
    return promise;
  }

  async preloadPack(pack) {
    if (!pack) return;
    const urls = new Set();
    if (pack.notes) {
      Object.values(pack.notes).forEach((u) => u && urls.add(u));
    }
    if (Array.isArray(pack.pads)) {
      pack.pads.forEach((p) => p?.file && urls.add(p.file));
    }
    if (Array.isArray(pack.tests)) {
      pack.tests.forEach((t) => t?.file && urls.add(t.file));
    }
    if (Array.isArray(pack.channels)) {
      pack.channels.forEach((c) => c?.file && urls.add(c.file));
    }
    await Promise.allSettled(Array.from(urls).map((u) => this.loadSample(u)));
  }

  async playSample(url, options = {}) {
    const ctx = this.ensureContext();
    const dest = this.getDestinationNode();
    if (!ctx || !dest || !url) return null;

    const buffer = await this.loadSample(url);
    if (!buffer) return null;

    const {
      gain = 0.85,
      delay = 0,
      duration = null,
      pan = 0,
      playbackRate = 1,
      eventMeta = null,
    } = options;

    const now = ctx.currentTime + Math.max(0, delay);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(playbackRate, now);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(Math.max(0.0001, gain), now);

    if (duration && duration > 0.05) {
      const fadeStart = now + Math.max(0.02, duration - 0.08);
      gainNode.gain.setValueAtTime(Math.max(0.0001, gain), fadeStart);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    }

    let lastNode = source;
    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      lastNode.connect(panner);
      lastNode = panner;
    }

    lastNode.connect(gainNode);
    gainNode.connect(dest);

    const entry = { source, gainNode };
    this.activeOneShots.add(entry);
    source.onended = () => {
      this.activeOneShots.delete(entry);
      try {
        source.disconnect();
        gainNode.disconnect();
      } catch {
        // Already disconnected
      }
    };

    source.start(now);
    if (duration && duration > 0.05) {
      source.stop(now + duration + 0.03);
    }

    if (delay > 0) {
      const t = setTimeout(() => {
        this.activeTimers.delete(t);
        this.emit({ type: 'sample', url, ...(eventMeta || {}) });
      }, delay * 1000);
      this.activeTimers.add(t);
    } else {
      this.emit({ type: 'sample', url, ...(eventMeta || {}) });
    }

    return entry;
  }

  async playSampleChord(noteUrls, options = {}) {
    if (!Array.isArray(noteUrls) || noteUrls.length === 0) return;
    const { strumMs = 28, gain = 0.68, duration = 2.6, chordId = null } = options;

    // Pre-decode all chord strings before scheduling so strum spacing is accurate
    await Promise.all(noteUrls.map((u) => this.loadSample(u)));

    const total = noteUrls.length;
    noteUrls.forEach((url, idx) => {
      const pan = total > 1 ? -0.18 + (idx / (total - 1)) * 0.36 : 0;
      this.playSample(url, {
        gain,
        delay: (idx * strumMs) / 1000,
        duration,
        pan,
        eventMeta: { type: 'guitar', stringIndex: idx, chord: chordId },
      });
    });
  }

  scheduleSequence(steps, onStep, onDone) {
    this.stopSequence();
    if (!Array.isArray(steps) || steps.length === 0) {
      if (onDone) onDone();
      return;
    }

    let maxTimeMs = 0;
    steps.forEach((step) => {
      const timeMs = step.timeMs || 0;
      if (timeMs > maxTimeMs) maxTimeMs = timeMs;
      const t = setTimeout(() => {
        this.activeTimers.delete(t);
        if (step.url) {
          this.playSample(step.url, {
            gain: step.gain ?? 0.85,
            duration: step.duration ?? null,
            pan: step.pan ?? 0,
            eventMeta: step.meta || null,
          });
        } else if (Array.isArray(step.urls)) {
          this.playSampleChord(step.urls, {
            strumMs: step.strumMs ?? 28,
            gain: step.gain ?? 0.65,
            duration: step.duration ?? 2.2,
            chordId: step.id,
          });
        }
        if (onStep) onStep(step);
      }, timeMs);
      this.activeTimers.add(t);
    });

    const endTimer = setTimeout(() => {
      this.activeTimers.delete(endTimer);
      if (onDone) onDone();
    }, maxTimeMs + 500);
    this.activeTimers.add(endTimer);
  }

  stopSequence() {
    this.activeTimers.forEach((t) => clearTimeout(t));
    this.activeTimers.clear();
  }

  stopOneShots() {
    this.activeOneShots.forEach(({ source }) => {
      try {
        source.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.activeOneShots.clear();
  }

  // =========================================================
  // Studio Reference Monitor Deck (EQ + Pan + Gain + Loop)
  // =========================================================
  async startMonitorTrack(track, settings = {}) {
    const ctx = this.ensureContext();
    const dest = this.getDestinationNode();
    if (!ctx || !dest || !track?.file) return false;

    this.stopMonitorTrack();
    const buffer = await this.loadSample(track.file);
    if (!buffer) return false;

    const {
      volume = this.monitorState.volume,
      muted = this.monitorState.muted,
      pan = this.monitorState.pan,
      eq = this.monitorState.eq,
      loop = true,
    } = settings;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowshelf';
    lowFilter.frequency.value = 120;
    lowFilter.gain.value = eq.low || 0;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1200;
    midFilter.Q.value = 1.0;
    midFilter.gain.value = eq.mid || 0;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = 'highshelf';
    highFilter.frequency.value = 6000;
    highFilter.gain.value = eq.high || 0;

    const gainNode = ctx.createGain();
    gainNode.gain.value = muted ? 0 : volume;

    let tail = highFilter;
    let panner = null;
    if (typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      highFilter.connect(panner);
      tail = panner;
    }

    source.connect(lowFilter);
    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);
    tail.connect(gainNode);
    gainNode.connect(dest);

    source.start(0);

    this.monitorState = {
      source,
      lowFilter,
      midFilter,
      highFilter,
      panner,
      gain: gainNode,
      playingId: track.id,
      volume,
      muted,
      pan,
      eq: { ...eq },
    };

    this.emit({ type: 'monitor', trackId: track.id });
    return true;
  }

  updateMonitorSettings({ volume, muted, pan, eq }) {
    const st = this.monitorState;
    if (typeof volume === 'number') st.volume = volume;
    if (typeof muted === 'boolean') st.muted = muted;
    if (typeof pan === 'number') st.pan = pan;
    if (eq) st.eq = { ...st.eq, ...eq };

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (st.gain) st.gain.gain.setTargetAtTime(st.muted ? 0 : st.volume, now, 0.02);
    if (st.panner) st.panner.pan.setTargetAtTime(st.pan, now, 0.02);
    if (st.lowFilter) st.lowFilter.gain.setTargetAtTime(st.eq.low || 0, now, 0.02);
    if (st.midFilter) st.midFilter.gain.setTargetAtTime(st.eq.mid || 0, now, 0.02);
    if (st.highFilter) st.highFilter.gain.setTargetAtTime(st.eq.high || 0, now, 0.02);
  }

  stopMonitorTrack() {
    const st = this.monitorState;
    if (st.source) {
      try {
        st.source.stop();
        st.source.disconnect();
      } catch {
        // Ignore
      }
    }
    st.source = null;
    st.lowFilter = null;
    st.midFilter = null;
    st.highFilter = null;
    st.panner = null;
    st.gain = null;
    st.playingId = null;
  }

  // =========================================================
  // 8-Channel Mixing Console Controller (Per-Channel EQ/Fader)
  // =========================================================
  async startMixerChannel(channel, state = {}) {
    const ctx = this.ensureContext();
    const dest = this.getDestinationNode();
    if (!ctx || !dest || !channel?.file) return false;

    this.stopMixerChannel(channel.id);
    const buffer = await this.loadSample(channel.file);
    if (!buffer) return false;

    const {
      volume = 0.85,
      muted = false,
      solo = false,
      low = 0,
      mid = 0,
      high = 0,
      anySolo = false,
    } = state;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowshelf';
    lowFilter.frequency.value = 120;
    lowFilter.gain.value = low;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1000;
    midFilter.Q.value = 1.0;
    midFilter.gain.value = mid;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = 'highshelf';
    highFilter.frequency.value = 6000;
    highFilter.gain.value = high;

    const gainNode = ctx.createGain();
    const audible = !muted && (!anySolo || solo);
    gainNode.gain.value = audible ? volume : 0;

    source.connect(lowFilter);
    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);
    highFilter.connect(gainNode);
    gainNode.connect(dest);

    source.start(0);

    this.mixerChannels.set(channel.id, {
      source,
      lowFilter,
      midFilter,
      highFilter,
      gainNode,
      volume,
      muted,
      solo,
      low,
      mid,
      high,
    });
    this.emit({ type: 'mixer', channelId: channel.id });
    return true;
  }

  syncMixerChannels(channelStates) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const anySolo = Object.values(channelStates).some((s) => s.solo);

    this.mixerChannels.forEach((nodes, id) => {
      const st = channelStates[id];
      if (!st) return;
      const audible = !st.muted && (!anySolo || st.solo);
      nodes.gainNode.gain.setTargetAtTime(audible ? st.volume : 0, now, 0.02);
      nodes.lowFilter.gain.setTargetAtTime(st.low || 0, now, 0.02);
      nodes.midFilter.gain.setTargetAtTime(st.mid || 0, now, 0.02);
      nodes.highFilter.gain.setTargetAtTime(st.high || 0, now, 0.02);
    });
  }

  stopMixerChannel(channelId) {
    const nodes = this.mixerChannels.get(channelId);
    if (!nodes) return;
    try {
      nodes.source.stop();
      nodes.source.disconnect();
    } catch {
      // Ignore
    }
    this.mixerChannels.delete(channelId);
  }

  stopAllMixerChannels() {
    Array.from(this.mixerChannels.keys()).forEach((id) => this.stopMixerChannel(id));
  }

  // =========================================================
  // Legacy Web Audio Synth Methods (used by Hero3DStage & SoundLabSection)
  // =========================================================

  // Warm Plucked Guitar String (Harmonic Triangle + Saw + Lowpass Sweep)
  playGuitarNote(freq = 329.63, duration = 1.6, delay = 0, stringIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.002, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 8, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.6, now + 0.55);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.getDestinationNode() || ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);

    setTimeout(() => {
      this.emit({ type: 'guitar', stringIndex, freq });
    }, delay * 1000);
  }

  playGuitarStrum(chord = 'Em9') {
    const chords = {
      Em9: [82.41, 123.47, 164.81, 246.94, 293.66, 369.99],
      Cmaj7: [130.81, 164.81, 196.0, 246.94, 329.63, 392.0],
      G6: [98.0, 146.83, 196.0, 246.94, 329.63, 392.0],
      Am9: [110.0, 164.81, 220.0, 261.63, 329.63, 493.88],
    };
    const notes = chords[chord] || chords.Em9;
    notes.forEach((f, i) => this.playGuitarNote(f, 1.9, i * 0.055, i));
  }

  // Grand Piano Tone (Dual detuned sine/triangle + soft hammer attack)
  playPianoNote(freq = 261.63, duration = 1.8, delay = 0, keyIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    const g3 = ctx.createGain();
    g3.gain.value = 0.12;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3800, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.8);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(this.getDestinationNode() || ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
    osc3.stop(now + duration + 0.05);

    setTimeout(() => {
      this.emit({ type: 'piano', keyIndex, freq });
    }, delay * 1000);
  }

  playPianoArpeggio() {
    const arp = [
      { f: 261.63, k: 0 },
      { f: 329.63, k: 2 },
      { f: 392.0, k: 4 },
      { f: 493.88, k: 6 },
      { f: 523.25, k: 7 },
      { f: 659.25, k: 9 },
    ];
    arp.forEach((n, idx) => this.playPianoNote(n.f, 1.9, idx * 0.11, n.k));
  }

  // Drum Kit Hits
  playDrumHit(part = 'kick', delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const dest = this.getDestinationNode() || ctx.destination;

    if (part === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (part === 'snare') {
      const bufferSize = ctx.sampleRate * 0.2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 900;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
    } else if (part === 'tom') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.22);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      const bufferSize = ctx.sampleRate * 0.45;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 4800;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
    }

    setTimeout(() => {
      this.emit({ type: 'drum', part });
    }, delay * 1000);
  }

  playDrumGroove() {
    this.playDrumHit('kick', 0);
    this.playDrumHit('cymbal', 0);
    this.playDrumHit('snare', 0.25);
    this.playDrumHit('kick', 0.5);
    this.playDrumHit('tom', 0.68);
    this.playDrumHit('snare', 0.85);
    this.playDrumHit('cymbal', 1.05);
  }

  // Expressive Bowed Violin Phrase (Filtered Sawtooth + Subtle Vibrato)
  playViolinPhrase() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = this.getDestinationNode() || ctx.destination;
    const notes = [440.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.28;
      const osc = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      vib.frequency.setValueAtTime(5.4, start);
      vibGain.gain.setValueAtTime(3.2, start);
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 2.1, start);
      filter.Q.setValueAtTime(1.4, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      vib.start(start);
      osc.start(start);
      vib.stop(start + 0.5);
      osc.stop(start + 0.5);
    });
    this.emit({ type: 'violin' });
  }
}

export const soundEngine = new SoundEngine();
