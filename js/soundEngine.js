(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        ctx = new AudioContextClass();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, type, duration, gainVal, delaySec, slideToFreq) {
    const audio = getCtx();
    if (!audio) return;
    const start = audio.currentTime + (delaySec || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), start + duration);
    }
    gain.gain.setValueAtTime(gainVal || 0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  const SoundEngine = {
    setMuted: function (isMuted) {
      muted = !!isMuted;
    },
    isMuted: function () {
      return muted;
    },
    tap: function () {
      playTone(520, 'triangle', 0.055, 0.09, 0, 620);
    },
    digitOk: function () {
      playTone(660, 'sine', 0.09, 0.11, 0, 880);
    },
    zeroStamp: function () {
      playTone(440, 'triangle', 0.11, 0.12, 0, 587);
      playTone(880, 'sine', 0.09, 0.08, 0.04);
    },
    rowCombo: function (combo) {
      const base = 440 * Math.pow(1.06, Math.min(combo || 1, 10));
      playTone(base, 'triangle', 0.11, 0.13, 0);
      playTone(base * 1.25, 'triangle', 0.13, 0.13, 0.06);
      playTone(base * 1.5, 'sine', 0.18, 0.14, 0.12);
    },
    skillReady: function () {
      playTone(587.33, 'triangle', 0.1, 0.12, 0);
      playTone(880, 'sine', 0.18, 0.14, 0.07);
    },
    skillFireball: function () {
      playTone(260, 'sawtooth', 0.3, 0.15, 0, 85);
      playTone(523, 'triangle', 0.2, 0.15, 0.07, 880);
    },
    skillLightning: function () {
      playTone(1040, 'sawtooth', 0.09, 0.13, 0, 420);
      playTone(1320, 'square', 0.1, 0.11, 0.07, 520);
      playTone(1560, 'sawtooth', 0.18, 0.14, 0.14, 260);
    },
    skillMeteor: function () {
      playTone(720, 'sawtooth', 0.34, 0.15, 0, 110);
      playTone(160, 'square', 0.42, 0.17, 0.24, 52);
      playTone(523, 'triangle', 0.28, 0.14, 0.32, 1046);
    },
    heroHit: function () {
      playTone(190, 'sawtooth', 0.22, 0.16, 0, 75);
      playTone(135, 'square', 0.2, 0.13, 0.05, 65);
    },
    shiftAlert: function () {
      playTone(392, 'sawtooth', 0.14, 0.13, 0, 293);
      playTone(330, 'triangle', 0.22, 0.14, 0.14, 246);
    },
    errorBuzz: function () {
      playTone(210, 'sawtooth', 0.18, 0.12, 0, 165);
    },
    defeat: function () {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach(function (n, idx) {
        playTone(n, 'sawtooth', 0.28, 0.14, idx * 0.16, n * 0.92);
      });
    },
    victory: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, idx) {
        playTone(n, 'triangle', 0.22, 0.15, idx * 0.1);
      });
    },
    levelUp: function () {
      const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
      notes.forEach(function (n, idx) {
        playTone(n, 'sine', 0.2, 0.15, idx * 0.08);
      });
    }
  };

  window.MulRPG.Sound = SoundEngine;
})();
