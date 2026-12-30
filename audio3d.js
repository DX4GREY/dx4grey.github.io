function normalizeForSpeech(text) {
  return String(text || '')
    .replace(/DX4GREY/gi, 'D X 4 Grey')
    .replace(/UNTIRTA/gi, 'Untirta')
    .replace(/2\.4\s*GHz/gi, '2.4 gigahertz')
    .replace(/C\+\+/g, 'C plus plus')
    .replace(/\bchlinux\b/gi, 'C H Linux')
    .replace(/\bnizaw\b/gi, 'Nizaw')
    .replace(/\bNetHunter\b/gi, 'Net Hunter')
    .replace(/\bSumobot\b/gi, 'Sumo bot')
    .replace(/\bAIDE\b/gi, 'A I D E')
    .replace(/\bRC\b/gi, 'R C')
    .replace(/—/g, ', ');
}

export function createStoryAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let ambientGain = null;
  let sfxGain = null;
  let voiceGain = null;
  let voiceAnalyser = null;
  let voiceFreqData = null;
  let voiceSourceConnected = false;
  let ambientFilter = null;
  let ambientNodes = [];
  let noiseBuffer = null;
  let ambientActive = false;
  let ambientDucked = false;

  let sfxEnabled = true;
  let voiceEnabled = true;
  let disposed = false;
  let lastHoverAt = 0;
  let lastSliderAt = 0;

  // Neural MP3 narration element (reused across all acts)
  const audioSupported = typeof window !== 'undefined' && typeof Audio !== 'undefined';
  const voiceEl = audioSupported ? new Audio() : null;
  if (voiceEl) {
    voiceEl.preload = 'auto';
    voiceEl.playsInline = true;
  }
  const preloadCache = new Map();
  let voiceMode = 'none'; // 'none' | 'mp3' | 'tts'
  let pausedMp3 = false;
  let smoothLevel = 0;

  // Web Speech API fallback state
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  let selectedVoice = null;
  let activeToken = 0;
  let speaking = false;
  let currentCallbacks = { onStart: null, onEnd: null, onDuration: null };

  const pickVoice = () => {
    if (!speechSupported) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const preferredPatterns = [
      /Natural/i,
      /Online/i,
      /Google UK English Male/i,
      /Google US English/i,
      /Microsoft (Andrew|Brian|Guy|Christopher|Aria)/i,
      /\bDaniel\b/i,
      /\bSamantha\b/i
    ];

    const enVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
    const nonDesktop = enVoices.filter((v) => !/\bDesktop\b/i.test(v.name));
    const searchPool = nonDesktop.length ? nonDesktop : enVoices;

    for (const pat of preferredPatterns) {
      const hit = searchPool.find((v) => pat.test(v.name));
      if (hit) return hit;
    }

    const usOrGb = searchPool.find((v) => /^en[-_](US|GB)/i.test(v.lang));
    if (usOrGb) return usOrGb;
    if (searchPool.length) return searchPool[0];
    return enVoices[0] || voices[0];
  };

  if (speechSupported) {
    selectedVoice = pickVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      selectedVoice = pickVoice();
    });
  }

  const ensureVoiceGraph = () => {
    if (!ctx || !voiceEl || voiceSourceConnected) return;
    try {
      const src = ctx.createMediaElementSource(voiceEl);

      // Gentle vocal warmth & presence mastering chain
      const warmthEq = ctx.createBiquadFilter();
      warmthEq.type = 'peaking';
      warmthEq.frequency.value = 170;
      warmthEq.Q.value = 1.1;
      warmthEq.gain.value = 2.0;

      const presenceEq = ctx.createBiquadFilter();
      presenceEq.type = 'peaking';
      presenceEq.frequency.value = 3200;
      presenceEq.Q.value = 1.4;
      presenceEq.gain.value = 1.6;

      voiceAnalyser = ctx.createAnalyser();
      voiceAnalyser.fftSize = 64;
      voiceAnalyser.smoothingTimeConstant = 0.72;
      voiceFreqData = new Uint8Array(voiceAnalyser.frequencyBinCount);

      voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.0;

      src.connect(warmthEq);
      warmthEq.connect(presenceEq);
      presenceEq.connect(voiceAnalyser);
      voiceAnalyser.connect(voiceGain);
      voiceGain.connect(masterGain);

      voiceSourceConnected = true;
    } catch {
      // Fallback: browser plays voiceEl directly without analyser bus
      voiceSourceConnected = false;
    }
  };

  const ensureContext = () => {
    if (disposed || typeof window === 'undefined') return null;
    if (ctx) {
      ensureVoiceGraph();
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.92;
      masterGain.connect(ctx.destination);

      ambientGain = ctx.createGain();
      ambientGain.gain.value = 0.0001;
      ambientGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? 0.55 : 0.0001;
      sfxGain.connect(masterGain);

      // Shared white-noise buffer (1.5s) for filtered whooshes/clicks
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.5);
      noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Build subtle deep-space ambient drone bed
      ambientFilter = ctx.createBiquadFilter();
      ambientFilter.type = 'lowpass';
      ambientFilter.frequency.value = 320;
      ambientFilter.Q.value = 1.4;
      ambientFilter.connect(ambientGain);

      const droneA = ctx.createOscillator();
      droneA.type = 'triangle';
      droneA.frequency.value = 73.42; // D2
      droneA.detune.value = -4;
      const gainA = ctx.createGain();
      gainA.gain.value = 0.34;
      droneA.connect(gainA);
      gainA.connect(ambientFilter);

      const droneB = ctx.createOscillator();
      droneB.type = 'sine';
      droneB.frequency.value = 110.0; // A2
      droneB.detune.value = 5;
      const gainB = ctx.createGain();
      gainB.gain.value = 0.24;
      droneB.connect(gainB);
      gainB.connect(ambientFilter);

      const padC = ctx.createOscillator();
      padC.type = 'sine';
      padC.frequency.value = 164.81; // E3 (warm fifth shimmer)
      const gainC = ctx.createGain();
      gainC.gain.value = 0.1;
      padC.connect(gainC);
      gainC.connect(ambientFilter);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 115;
      lfo.connect(lfoGain);
      lfoGain.connect(ambientFilter.frequency);

      droneA.start();
      droneB.start();
      padC.start();
      lfo.start();
      ambientNodes = [droneA, droneB, padC, lfo];

      ensureVoiceGraph();
    } catch {
      ctx = null;
    }
    return ctx;
  };

  const rampAmbient = (target, duration = 0.4) => {
    if (!ctx || !ambientGain) return;
    const now = ctx.currentTime;
    ambientGain.gain.cancelScheduledValues(now);
    ambientGain.gain.setValueAtTime(Math.max(0.0001, ambientGain.gain.value), now);
    ambientGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), now + duration);
  };

  const syncAmbientLevel = (duration = 0.45) => {
    if (!ambientActive || !sfxEnabled) {
      rampAmbient(0.0001, duration);
      return;
    }
    const level = ambientDucked ? 0.048 : 0.14;
    rampAmbient(level, duration);
  };

  const duckAmbient = (duck) => {
    ambientDucked = Boolean(duck);
    syncAmbientLevel(duck ? 0.26 : 0.58);
  };

  const playTone = ({
    freq = 440,
    endFreq = null,
    type = 'sine',
    delay = 0,
    duration = 0.3,
    gain = 0.15,
    attack = 0.015
  } = {}) => {
    if (!ctx || !sfxGain || !sfxEnabled) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  };

  const playNoise = ({
    delay = 0,
    duration = 0.15,
    filterType = 'bandpass',
    freq = 1200,
    endFreq = null,
    q = 2.0,
    gain = 0.12
  } = {}) => {
    if (!ctx || !sfxGain || !noiseBuffer || !sfxEnabled) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t0 + duration);
    }
    flt.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.02, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(t0, Math.random() * 0.4, duration + 0.02);
    src.onended = () => {
      src.disconnect();
      flt.disconnect();
      g.disconnect();
    };
  };

  const playTypingBurst = (count = 7, baseDelay = 0.05, step = 0.075, freqBase = 2100) => {
    for (let i = 0; i < count; i++) {
      const jitter = (i % 3) * 0.014;
      playNoise({
        delay: baseDelay + i * step + jitter,
        duration: 0.032,
        filterType: 'bandpass',
        freq: freqBase + (i % 4) * 320,
        q: 4.5,
        gain: 0.08
      });
    }
  };

  const preloadActAudio = (urls = []) => {
    if (!audioSupported || !Array.isArray(urls)) return;
    urls.forEach((url) => {
      if (!url || preloadCache.has(url)) return;
      try {
        const el = new Audio();
        el.preload = 'auto';
        el.src = url;
        el.load();
        preloadCache.set(url, el);
      } catch {
        // Ignore preload errors
      }
    });
  };

  const stopVoiceElement = () => {
    if (!voiceEl) return;
    voiceEl.onloadedmetadata = null;
    voiceEl.onplaying = null;
    voiceEl.onended = null;
    voiceEl.onerror = null;
    try {
      voiceEl.pause();
      voiceEl.currentTime = 0;
    } catch {
      // Ignore reset errors
    }
    pausedMp3 = false;
  };

  const cancelSpeech = () => {
    activeToken++;
    speaking = false;
    voiceMode = 'none';
    stopVoiceElement();
    duckAmbient(false);
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  };

  const speakWithWebSpeech = (text, token) => {
    if (!voiceEnabled || !speechSupported || !text || token !== activeToken) {
      if (token === activeToken) {
        speaking = false;
        voiceMode = 'none';
        duckAmbient(false);
        if (currentCallbacks.onEnd) currentCallbacks.onEnd();
      }
      return false;
    }

    voiceMode = 'tts';
    const spoken = normalizeForSpeech(text);
    const utt = new SpeechSynthesisUtterance(spoken);
    utt.lang = 'en-US';
    utt.rate = 1.0;
    utt.pitch = 1.0;
    utt.volume = 0.96;
    if (!selectedVoice) selectedVoice = pickVoice();
    if (selectedVoice) utt.voice = selectedVoice;

    utt.onstart = () => {
      if (token !== activeToken) return;
      speaking = true;
      duckAmbient(true);
      if (currentCallbacks.onStart) currentCallbacks.onStart();
    };

    const finish = () => {
      if (token !== activeToken) return;
      speaking = false;
      voiceMode = 'none';
      duckAmbient(false);
      if (currentCallbacks.onEnd) currentCallbacks.onEnd();
    };

    utt.onend = finish;
    utt.onerror = finish;

    try {
      window.speechSynthesis.speak(utt);
      return true;
    } catch {
      finish();
      return false;
    }
  };

  const speakBeat = (text, { audioUrl = null, onStart = null, onEnd = null, onDuration = null } = {}) => {
    cancelSpeech();
    if (!voiceEnabled) return false;

    const token = ++activeToken;
    currentCallbacks = { onStart, onEnd, onDuration };

    if (audioUrl && voiceEl) {
      ensureContext();
      voiceMode = 'mp3';
      pausedMp3 = false;

      voiceEl.onloadedmetadata = () => {
        if (token !== activeToken) return;
        if (Number.isFinite(voiceEl.duration) && voiceEl.duration > 0 && onDuration) {
          onDuration(voiceEl.duration * 1000);
        }
      };

      voiceEl.onplaying = () => {
        if (token !== activeToken) return;
        speaking = true;
        duckAmbient(true);
        if (onStart) onStart();
      };

      voiceEl.onended = () => {
        if (token !== activeToken) return;
        speaking = false;
        pausedMp3 = false;
        voiceMode = 'none';
        duckAmbient(false);
        if (onEnd) onEnd();
      };

      voiceEl.onerror = () => {
        if (token !== activeToken) return;
        speakWithWebSpeech(text, token);
      };

      try {
        voiceEl.src = audioUrl;
        voiceEl.currentTime = 0;
        const p = voiceEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (token !== activeToken) return;
            speakWithWebSpeech(text, token);
          });
        }
        return true;
      } catch {
        return speakWithWebSpeech(text, token);
      }
    }

    return speakWithWebSpeech(text, token);
  };

  const unlock = () => {
    const c = ensureContext();
    if (c && c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  };

  const startFilmAudio = () => {
    unlock();
    ambientActive = true;
    syncAmbientLevel(0.9);
  };

  const pauseFilmAudio = () => {
    ambientActive = false;
    syncAmbientLevel(0.35);
    if (voiceMode === 'mp3' && voiceEl && !voiceEl.paused && !voiceEl.ended) {
      try {
        voiceEl.pause();
        pausedMp3 = true;
        speaking = false;
        duckAmbient(false);
      } catch {
        cancelSpeech();
      }
    } else if (voiceMode === 'tts') {
      cancelSpeech();
    }
  };

  const resumeFilmAudio = () => {
    unlock();
    ambientActive = true;
    syncAmbientLevel(0.5);
    if (pausedMp3 && voiceEnabled && voiceEl && voiceEl.src) {
      pausedMp3 = false;
      const token = activeToken;
      const p = voiceEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (token === activeToken) {
            speaking = false;
          }
        });
      }
      speaking = true;
      duckAmbient(true);
      return true;
    }
    return false;
  };

  const stopFilmAudio = () => {
    ambientActive = false;
    ambientDucked = false;
    rampAmbient(0.0001, 0.4);
    cancelSpeech();
  };

  const setSfxEnabled = (enabled) => {
    sfxEnabled = Boolean(enabled);
    if (ctx && sfxGain) {
      const now = ctx.currentTime;
      sfxGain.gain.cancelScheduledValues(now);
      sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.55 : 0.0001, now, 0.05);
    }
    syncAmbientLevel(0.35);
  };

  const setVoiceEnabled = (enabled) => {
    voiceEnabled = Boolean(enabled);
    if (!voiceEnabled) cancelSpeech();
  };

  const playTransition = () => {
    if (!ctx || !sfxEnabled) return;
    playNoise({ duration: 0.22, filterType: 'lowpass', freq: 1400, endFreq: 260, q: 1.2, gain: 0.14 });
    playTone({ freq: 220, endFreq: 146.83, type: 'sine', duration: 0.24, gain: 0.07 });
  };

  const playActCue = (actIndex, beatIndex = 0) => {
    if (!ctx || !sfxEnabled) return;
    const act = Math.max(0, Math.min(5, actIndex));
    const beat = beatIndex === 1 ? 1 : 0;

    if (act === 0) {
      if (beat === 0) {
        playTone({ freq: 112, type: 'sawtooth', delay: 0.04, duration: 0.14, gain: 0.04 });
        playTone({ freq: 112, type: 'sawtooth', delay: 0.22, duration: 0.14, gain: 0.04 });
        playTone({ freq: 440, type: 'triangle', delay: 0.42, duration: 0.2, gain: 0.12 });
        playTone({ freq: 330, type: 'triangle', delay: 0.64, duration: 0.28, gain: 0.11 });
      } else {
        playTone({ freq: 293.66, type: 'sine', delay: 0.02, duration: 0.9, gain: 0.11 });
        playTone({ freq: 440.0, type: 'triangle', delay: 0.14, duration: 0.95, gain: 0.09 });
        playTone({ freq: 659.25, type: 'sine', delay: 0.28, duration: 1.15, gain: 0.08 });
      }
    } else if (act === 1) {
      if (beat === 0) {
        playTypingBurst(8, 0.05, 0.07, 2200);
        playTone({ freq: 523.25, endFreq: 698.46, type: 'sine', delay: 0.72, duration: 0.18, gain: 0.08 });
      } else {
        playTone({ freq: 440.0, type: 'triangle', delay: 0.02, duration: 0.16, gain: 0.1 });
        playTone({ freq: 587.33, type: 'sine', delay: 0.16, duration: 0.48, gain: 0.11 });
        playTypingBurst(6, 0.45, 0.055, 2900);
      }
    } else if (act === 2) {
      if (beat === 0) {
        playTone({ freq: 82.4, endFreq: 55, type: 'sine', delay: 0.0, duration: 0.65, gain: 0.16 });
        playTypingBurst(11, 0.18, 0.06, 1950);
      } else {
        for (let i = 0; i < 6; i++) {
          playTone({
            freq: 260 + i * 75,
            type: 'triangle',
            delay: 0.05 + i * 0.09,
            duration: 0.14,
            gain: 0.065
          });
        }
        playTone({ freq: 73.42, type: 'sine', delay: 0.08, duration: 0.85, gain: 0.14 });
      }
    } else if (act === 3) {
      if (beat === 0) {
        [320, 410, 360].forEach((f, i) => {
          playTone({ freq: f, endFreq: f * 0.85, type: 'triangle', delay: 0.04 + i * 0.14, duration: 0.12, gain: 0.09 });
        });
        playTone({ freq: 587.33, type: 'sine', delay: 0.45, duration: 0.9, gain: 0.06 });
      } else {
        playNoise({ delay: 0.0, duration: 0.55, filterType: 'bandpass', freq: 2400, endFreq: 680, q: 1.5, gain: 0.16 });
        [739.99, 880.0, 1174.66].forEach((f, i) => {
          playTone({ freq: f, type: 'sine', delay: 0.14 + i * 0.11, duration: 1.1, gain: 0.09 });
        });
      }
    } else if (act === 4) {
      if (beat === 0) {
        playTone({ freq: 55, endFreq: 110, type: 'sawtooth', delay: 0.0, duration: 1.25, gain: 0.09, attack: 0.2 });
        playNoise({ delay: 0.0, duration: 1.15, filterType: 'bandpass', freq: 320, endFreq: 2800, q: 1.3, gain: 0.14 });
      } else {
        playTone({ freq: 110, endFreq: 48, type: 'sine', delay: 0.0, duration: 0.95, gain: 0.24, attack: 0.02 });
        playTone({ freq: 146.83, type: 'triangle', delay: 0.06, duration: 1.6, gain: 0.11, attack: 0.12 });
        playTone({ freq: 220.0, type: 'sine', delay: 0.1, duration: 1.7, gain: 0.09, attack: 0.14 });
        playTypingBurst(9, 0.28, 0.05, 3100);
      }
    } else {
      if (beat === 0) {
        [146.83, 220.0, 293.66, 329.63].forEach((f, i) => {
          playTone({ freq: f, type: i % 2 === 0 ? 'triangle' : 'sine', delay: i * 0.08, duration: 1.9, gain: 0.08, attack: 0.16 });
        });
        playNoise({ delay: 0.22, duration: 0.85, filterType: 'bandpass', freq: 620, endFreq: 980, q: 3.5, gain: 0.045 });
        playTone({ freq: 980, endFreq: 1420, type: 'sine', delay: 0.55, duration: 0.35, gain: 0.05 });
      } else {
        playTone({ freq: 587.33, type: 'sine', delay: 0.02, duration: 1.8, gain: 0.11 });
        playTone({ freq: 880.0, type: 'sine', delay: 0.18, duration: 2.0, gain: 0.075 });
        playTone({ freq: 73.42, type: 'sine', delay: 0.0, duration: 2.2, gain: 0.13, attack: 0.08 });
      }
    }
  };

  const playUiSfx = (kind, param = null) => {
    if (!ctx || ctx.state !== 'running' || !sfxEnabled || disposed) return;
    const nowMs = performance.now();

    if (kind === 'hover') {
      if (nowMs - lastHoverAt < 55) return;
      lastHoverAt = nowMs;
      playTone({ freq: 1850, endFreq: 1620, type: 'sine', duration: 0.022, gain: 0.022, attack: 0.004 });
      return;
    }

    if (kind === 'slider') {
      if (nowMs - lastSliderAt < 45) return;
      lastSliderAt = nowMs;
      const t = Math.max(0, Math.min(1, Number(param) || 0));
      playTone({ freq: 880 + t * 760, type: 'triangle', duration: 0.018, gain: 0.03, attack: 0.003 });
      return;
    }

    if (kind === 'click') {
      playNoise({ duration: 0.022, filterType: 'bandpass', freq: 2200, q: 3.5, gain: 0.065 });
      playTone({ freq: 520, endFreq: 340, type: 'sine', duration: 0.045, gain: 0.045, attack: 0.005 });
      return;
    }

    if (kind === 'nav') {
      playTone({ freq: 660, type: 'sine', delay: 0, duration: 0.095, gain: 0.05, attack: 0.008 });
      playTone({ freq: 990, type: 'sine', delay: 0.028, duration: 0.115, gain: 0.04, attack: 0.008 });
      return;
    }

    if (kind === 'switch') {
      playTone({ freq: 420, endFreq: 640, type: 'triangle', duration: 0.068, gain: 0.062, attack: 0.005 });
      return;
    }

    if (kind === 'pulse') {
      playTone({ freq: 145, endFreq: 64, type: 'sine', duration: 0.28, gain: 0.14, attack: 0.008 });
      playTone({ freq: 587.33, type: 'sine', delay: 0.03, duration: 0.34, gain: 0.055, attack: 0.015 });
      return;
    }

    if (kind === 'inspect') {
      playTone({ freq: 1180, endFreq: 1320, type: 'sine', duration: 0.048, gain: 0.032, attack: 0.006 });
      return;
    }

    if (kind === 'modalOpen') {
      playTone({ freq: 420, endFreq: 640, type: 'sine', duration: 0.16, gain: 0.06, attack: 0.02 });
      playTone({ freq: 630, endFreq: 840, type: 'triangle', delay: 0.04, duration: 0.14, gain: 0.035, attack: 0.02 });
      return;
    }

    if (kind === 'modalClose') {
      playTone({ freq: 520, endFreq: 320, type: 'sine', duration: 0.16, gain: 0.055, attack: 0.015 });
      return;
    }

    if (kind === 'quote') {
      playTone({ freq: 329.63, type: 'sine', delay: 0, duration: 0.26, gain: 0.06, attack: 0.01 });
      playTone({ freq: 493.88, type: 'triangle', delay: 0.05, duration: 0.28, gain: 0.045, attack: 0.012 });
      return;
    }

    if (kind === 'action') {
      const mode = String(param || 'dx4');
      if (mode === 'rfsuite') {
        playTone({ freq: 820, endFreq: 1860, type: 'sine', duration: 0.16, gain: 0.07, attack: 0.008 });
        playTone({ freq: 1860, endFreq: 1120, type: 'triangle', delay: 0.16, duration: 0.22, gain: 0.06, attack: 0.01 });
        playTypingBurst(5, 0.08, 0.045, 2900);
      } else if (mode === 'drone') {
        playNoise({ duration: 0.65, filterType: 'bandpass', freq: 480, endFreq: 1450, q: 2.8, gain: 0.095 });
        playTone({ freq: 180, endFreq: 420, type: 'sawtooth', duration: 0.55, gain: 0.035, attack: 0.08 });
      } else if (mode === 'sumobot') {
        playTone({ freq: 320, endFreq: 480, type: 'square', delay: 0, duration: 0.08, gain: 0.045, attack: 0.005 });
        playTone({ freq: 420, endFreq: 680, type: 'square', delay: 0.11, duration: 0.11, gain: 0.045, attack: 0.005 });
        playTone({ freq: 110, endFreq: 58, type: 'sine', delay: 0.05, duration: 0.28, gain: 0.12, attack: 0.01 });
      } else {
        // DX4 Resonance Surge
        playTone({ freq: 293.66, type: 'sine', delay: 0, duration: 0.55, gain: 0.09, attack: 0.012 });
        playTone({ freq: 440, type: 'triangle', delay: 0.06, duration: 0.58, gain: 0.07, attack: 0.015 });
        playTone({ freq: 659.25, type: 'sine', delay: 0.12, duration: 0.65, gain: 0.06, attack: 0.02 });
      }
    }
  };

  const getVoiceLevel = () => {
    if (voiceMode !== 'mp3' || !speaking || !voiceAnalyser || !voiceFreqData) {
      smoothLevel *= 0.82;
      return smoothLevel;
    }
    voiceAnalyser.getByteFrequencyData(voiceFreqData);
    let sum = 0;
    const count = Math.min(18, voiceFreqData.length);
    for (let i = 1; i < count; i++) {
      sum += voiceFreqData[i];
    }
    const raw = Math.min(1, (sum / Math.max(1, count - 1)) / 155);
    smoothLevel += (raw - smoothLevel) * 0.35;
    return smoothLevel;
  };

  const dispose = () => {
    disposed = true;
    cancelSpeech();
    preloadCache.clear();
    ambientNodes.forEach((n) => {
      try { n.stop(); n.disconnect(); } catch {}
    });
    ambientNodes = [];
    if (ctx) {
      try { ctx.close(); } catch {}
      ctx = null;
    }
  };

  return {
    unlock,
    startFilmAudio,
    pauseFilmAudio,
    resumeFilmAudio,
    stopFilmAudio,
    setSfxEnabled,
    setVoiceEnabled,
    isSpeaking: () => speaking,
    getVoiceLevel,
    preloadActAudio,
    playActCue,
    playTransition,
    playUiSfx,
    speakBeat,
    cancelSpeech,
    getSpeechSupported: () => audioSupported || speechSupported,
    dispose
  };
}
