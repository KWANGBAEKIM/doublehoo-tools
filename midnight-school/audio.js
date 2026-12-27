/* =====================================================================
   《자정의 폐교동》 v2.0 — audio.js
   실사 CC0 효과음 4종(HTMLAudioElement, fetch/XHR 미사용) + 엔티티별로
   완전히 분리된 Web Audio 합성 레이어.  모두 Mute 존중.
     · RUSH    : 저역 드론 폭음 + 고속 도플러 패스바이(풍압 노이즈)
     · AMBUSH  : 금속성 왜곡 사이렌 + 이중 굉음 재돌진
     · SCREECH : 날카로운 속삭임("psst") + 고역 글리치 치찰음 + 격퇴 셔터음
     · EYES    : 불안한 화음 저음 허밍 + 심박 박동 가속
     · 갑툭튀  : 엔티티마다 다른 피치·필터·디스토션·비명 레이어 조합
   톤(음정) 오실레이터는 전부 190Hz 이하 저역만 사용한다(고역은 노이즈·필터).
   ===================================================================== */
(function (HG) {
  'use strict';

  var A = HG.Audio = {};
  var LS_KEY = 'hg2_doors_sound';

  A.ctx = null;
  A.master = null;
  A.graphOK = false;      // MediaElementSource 연결 성공 여부
  A.muted = false;
  A.unlocked = false;
  A.pools = {};
  A.rr = {};
  A.stats = { plays: 0, synth: 0, scares: 0, heart: 0 };
  A._noiseBuf = null;
  A._amb = null;
  A._heart = null;
  A._eyes = null;

  try { A.muted = (window.localStorage.getItem(LS_KEY) === '0'); } catch (e) { A.muted = false; }

  var FILES = {
    scream: 'assets/sfx_jumpscare_scream.mp3',
    boom: 'assets/sfx_boom_impact.mp3',
    creak: 'assets/sfx_door_creak.mp3',
    breath: 'assets/sfx_heavy_breath.mp3'
  };
  var POOL_SIZE = { scream: 3, boom: 3, creak: 2, breath: 2 };

  function now() { return (A.ctx ? A.ctx.currentTime : 0); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------------------------------------------------------------- unlock */
  A.unlock = function () {
    if (A.unlocked) {
      if (A.ctx && A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e) {} }
      return;
    }
    A.unlocked = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        A.ctx = new AC();
        A.master = A.ctx.createGain();
        A.master.gain.value = A.muted ? 0 : 0.9;
        A.master.connect(A.ctx.destination);
        if (A.ctx.state === 'suspended') { A.ctx.resume(); }
        makeNoise();
      }
    } catch (e) { A.ctx = null; }
    buildPools();
  };

  function buildPools() {
    var webLike = window.location.protocol !== 'file:';
    Object.keys(FILES).forEach(function (k) {
      A.pools[k] = [];
      for (var i = 0; i < POOL_SIZE[k]; i++) {
        var el = null;
        try {
          el = new window.Audio();
          el.preload = 'auto';
          /* 같은 파일을 풀 여러 개가 동시에 물면 브라우저가 중복 요청을 취소(ERR_ABORTED)할 수 있어
             서버 경로일 때는 풀 인덱스 쿼리를 붙여 서로 다른 요청으로 만든다. */
          el.src = FILES[k] + (webLike ? ('?p=' + i) : '');
          el.load();
        } catch (e) { el = null; }
        var item = { el: el, gain: null, src: null, filter: null, lp: 0, hp: 0 };
        if (el && A.ctx) {
          try {
            var src = A.ctx.createMediaElementSource(el);
            var g = A.ctx.createGain(); g.gain.value = 1;
            var f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.6;
            src.connect(f); f.connect(g); g.connect(A.master);
            item.gain = g; item.src = src; item.filter = f; item.lp = 20000; item.hp = 0;
            if (!A.graphOK) A.graphOK = true;
          } catch (e2) { item.gain = null; item.src = null; item.filter = null; }
        }
        A.pools[k].push(item);
      }
    });
  }

  /* el 재생. opts: {rate, gain, lp, hp(미지원 시 무시), when(ms 후)} */
  function playEl(kind, o) {
    o = o || {};
    try {
      if (A.muted) return;
      var pool = A.pools[kind]; if (!pool || !pool.length) return;
      var it = pool[(A.rr[kind] = (A.rr[kind] || 0) + 1) % pool.length];
      if (!it || !it.el) return;
      var go = function () {
        try {
          var el = it.el;
          el.pause();
          try { el.currentTime = 0; } catch (e0) {}
          el.playbackRate = clamp(o.rate == null ? 1 : o.rate, 0.25, 4);
          try { el.preservesPitch = false; el.mozPreservesPitch = false; el.webkitPreservesPitch = false; } catch (e1) {}
          if (it.gain) {
            it.gain.gain.value = (o.gain == null ? 1 : o.gain);
            it.filter.type = (o.hp && o.hp > 0) ? 'highpass' : 'lowpass';
            it.filter.frequency.value = (o.hp && o.hp > 0) ? o.hp : (o.lp || 20000);
            it.filter.Q.value = o.q == null ? 0.7 : o.q;
          } else {
            el.volume = clamp((o.gain == null ? 1 : o.gain), 0, 1);
          }
          var p = el.play();
          if (p && p.catch) { p.catch(function () {}); }
          A.stats.plays++;
        } catch (e2) {}
      };
      if (o.when) { setTimeout(go, o.when); } else { go(); }
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- 기본 합성 도구 */
  function makeNoise() {
    try {
      var sr = A.ctx.sampleRate, len = Math.floor(sr * 2);
      var buf = A.ctx.createBuffer(1, len, sr);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; }
      A._noiseBuf = buf;
    } catch (e) { A._noiseBuf = null; }
  }
  function noiseSrc() {
    var s = A.ctx.createBufferSource(); s.buffer = A._noiseBuf; s.loop = true; return s;
  }
  function curveOf(k) {
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  function shaper(k) { var s = A.ctx.createWaveShaper(); s.curve = curveOf(k); s.oversample = '2x'; return s; }

  /* 저역 오실레이터 (<=190Hz) */
  function sub(when, type, f0, f1, dur, peak, attack) {
    if (!A.ctx || A.muted) return;
    try {
      var t = when || now();
      var o = A.ctx.createOscillator(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) { o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); }
      var g = A.ctx.createGain();
      var a = attack || 0.012;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(A.master);
      o.start(t); o.stop(t + dur + 0.05);
      A.stats.synth++;
    } catch (e) {}
  }

  /* 노이즈 폭발 — filt:'bandpass'|'lowpass'|'highpass', f0→f1 스윕 */
  function nz(o) {
    if (!A.ctx || A.muted || !A._noiseBuf) return;
    try {
      var t = (o.when || now());
      var s = noiseSrc();
      var f = A.ctx.createBiquadFilter();
      f.type = o.filt || 'bandpass';
      f.Q.value = o.q == null ? 1 : o.q;
      f.frequency.setValueAtTime(o.f0 || 600, t);
      if (o.f1 && o.f1 !== o.f0) { f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + (o.dur || 0.3)); }
      var g = A.ctx.createGain();
      var a = o.attack == null ? 0.01 : o.attack;
      var d = o.dur || 0.3;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain == null ? 0.5 : o.gain), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      var node = s;
      if (o.distort) { var sh = shaper(o.distort); node.connect(f); f.connect(sh); sh.connect(g); }
      else { node.connect(f); f.connect(g); }
      g.connect(A.master);
      s.start(t, Math.random() * 1.5); s.stop(t + d + 0.08);
      A.stats.synth++;
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- 기본 동작음 */
  A.step = function (hard) {
    try {
      if (!A.ctx || A.muted) return;
      var t = now();
      nz({ when: t, dur: 0.09, filt: 'lowpass', f0: hard ? 420 : 300, f1: 140, q: 0.8, gain: 0.13 + Math.random() * 0.04, attack: 0.008 });
      sub(t, 'sine', 68 + Math.random() * 8, 42, 0.13, 0.10, 0.008);
    } catch (e) {}
  };

  A.doorCreak = function () {
    playEl('creak', { rate: rand(0.86, 1.04), gain: 0.85 });
    if (A.ctx && !A.muted) { nz({ dur: 0.5, filt: 'lowpass', f0: 240, f1: 90, q: 0.7, gain: 0.12, attack: 0.08 }); }
  };
  A.doorSwing = function () {
    if (!A.ctx || A.muted) return;
    nz({ dur: 0.62, filt: 'bandpass', f0: 700, f1: 170, q: 1.1, gain: 0.16, attack: 0.12 });
    sub(now(), 'sine', 56, 34, 0.6, 0.12, 0.1);
  };
  A.doorLocked = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    for (var i = 0; i < 3; i++) {
      nz({ when: t + i * 0.085, dur: 0.07, filt: 'bandpass', f0: 620 + i * 60, f1: 420, q: 3.5, gain: 0.22, attack: 0.004 });
      sub(t + i * 0.085, 'square', 120, 80, 0.07, 0.09, 0.004);
    }
  };

  A.lockerIn = function () {
    playEl('creak', { rate: 1.45, gain: 0.5 });
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t + 0.16, dur: 0.22, filt: 'bandpass', f0: 520, f1: 210, q: 2.2, gain: 0.34, attack: 0.006, distort: 3 });
    sub(t + 0.16, 'sine', 84, 48, 0.2, 0.24, 0.006);
    nz({ when: t + 0.34, dur: 0.05, filt: 'bandpass', f0: 1900, f1: 1300, q: 5, gain: 0.1, attack: 0.003 });
  };
  A.lockerOut = function () {
    playEl('creak', { rate: 1.6, gain: 0.45 });
    if (!A.ctx || A.muted) return;
    nz({ when: now() + 0.05, dur: 0.2, filt: 'bandpass', f0: 420, f1: 700, q: 2, gain: 0.24, attack: 0.01 });
  };
  A.lockerRattle = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    for (var i = 0; i < 5; i++) {
      nz({ when: t + i * 0.075 + rand(0, 0.02), dur: 0.06, filt: 'bandpass', f0: 700 + rand(-150, 350), q: 3, gain: 0.24, attack: 0.004, distort: 2 });
      sub(t + i * 0.075, 'sine', 70, 44, 0.09, 0.15, 0.005);
    }
  };

  A.flash = function (on) {
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t, dur: 0.035, filt: 'bandpass', f0: on ? 1500 : 1100, f1: on ? 900 : 600, q: 4, gain: 0.26, attack: 0.002 });
    sub(t, 'sine', 92, 58, 0.06, 0.12, 0.003);
  };

  A.searchRustle = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t, dur: 0.22, filt: 'bandpass', f0: 900, f1: 1500, q: 0.9, gain: 0.16, attack: 0.05 });
    nz({ when: t + 0.2, dur: 0.26, filt: 'bandpass', f0: 1300, f1: 700, q: 1.2, gain: 0.14, attack: 0.04 });
  };
  A.pickCoin = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    for (var i = 0; i < 3; i++) { nz({ when: t + i * 0.055, dur: 0.06, filt: 'bandpass', f0: 2300 + rand(-200, 400), q: 7, gain: 0.12, attack: 0.002 }); }
  };
  A.pickBattery = function () {
    playEl('creak', { rate: 2.2, gain: 0.25 });
    if (!A.ctx || A.muted) return;
    nz({ when: now(), dur: 0.05, filt: 'bandpass', f0: 1500, q: 4, gain: 0.18, attack: 0.002 });
  };
  A.pickKey = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    for (var i = 0; i < 4; i++) {
      nz({ when: t + i * 0.06, dur: 0.07, filt: 'bandpass', f0: 1700 + rand(-300, 500), q: 6, gain: 0.2, attack: 0.002 });
      sub(t + i * 0.06, 'sine', 130, 90, 0.05, 0.06, 0.002);
    }
  };
  A.pickTalisman = function () {
    if (!A.ctx || A.muted) return;
    nz({ dur: 0.5, filt: 'bandpass', f0: 500, f1: 1200, q: 1.4, gain: 0.16, attack: 0.12 });
    sub(now(), 'sine', 64, 52, 0.6, 0.12, 0.12);
  };

  /* ---------------------------------------------------------------- RUSH : 불 깜빡임 예고 + 도플러 패스바이 */
  A.warnRush = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    sub(t, 'sine', 36, 54, 1.4, 0.5, 0.35);        // 저역 드론 상승
    sub(t, 'sawtooth', 27, 31, 1.4, 0.16, 0.5);
    nz({ when: t, dur: 1.5, filt: 'lowpass', f0: 110, f1: 420, q: 0.9, gain: 0.3, attack: 0.9 });
    nz({ when: t + 0.05, dur: 0.12, filt: 'bandpass', f0: 900, q: 1.2, gain: 0.14, attack: 0.004 });
    sub(t + 0.05, 'sine', 110, 52, 0.3, 0.32, 0.006);  // 예고 쿵
  };
  A.passRush = function () {
    playEl('boom', { rate: 0.82, gain: 0.9 });
    if (!A.ctx || A.muted) return;
    var t = now();
    /* 고속 도플러 패스바이: 밴드패스가 위→아래로 스윕하며 좌→우로 빠져나감 */
    try {
      var s = noiseSrc(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(), pan = null;
      f.type = 'bandpass'; f.Q.value = 0.9;
      f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.28); f.frequency.exponentialRampToValueAtTime(160, t + 0.85);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.0, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      s.connect(f); f.connect(g);
      if (A.ctx.createStereoPanner) { pan = A.ctx.createStereoPanner(); pan.pan.setValueAtTime(-0.9, t); pan.pan.linearRampToValueAtTime(0.9, t + 0.8); g.connect(pan); pan.connect(A.master); }
      else { g.connect(A.master); }
      s.start(t, 0.2); s.stop(t + 1.0);
    } catch (e) {}
    sub(t, 'sine', 82, 26, 1.0, 0.75, 0.02);
    nz({ when: t, dur: 0.9, filt: 'lowpass', f0: 700, f1: 120, q: 0.7, gain: 0.5, attack: 0.05, distort: 4 });
  };

  /* ---------------------------------------------------------------- AMBUSH : 금속성 왜곡 사이렌 + 이중 굉음 */
  function ambSiren(when, dur, g0) {
    if (!A.ctx || A.muted) return;
    try {
      var t = when || now(), d = dur || 0.7;
      var o = A.ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(64, t); o.frequency.linearRampToValueAtTime(92, t + d * 0.45); o.frequency.linearRampToValueAtTime(58, t + d);
      var l = A.ctx.createOscillator(); l.type = 'sine'; l.frequency.value = 7.5;
      var lg = A.ctx.createGain(); lg.gain.value = 22; l.connect(lg); lg.connect(o.frequency);
      var sh = shaper(14); var f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = 1.6;
      var g = A.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0 || 0.5, t + 0.08); g.gain.setValueAtTime(g0 || 0.5, t + d - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(sh); sh.connect(f); f.connect(g); g.connect(A.master);
      o.start(t); o.stop(t + d + 0.05); l.start(t); l.stop(t + d + 0.05);
      A.stats.synth++;
    } catch (e) {}
  }
  A.warnAmbush = function (idx, final) {
    if (!A.ctx || A.muted) return;
    var t = now();
    ambSiren(t, 0.75, final ? 0.55 : 0.42);
    sub(t, 'sine', 40, 58, 1.2, 0.45, 0.25);
    nz({ when: t, dur: 0.16, filt: 'bandpass', f0: 520, q: 2.4, gain: 0.26, attack: 0.005, distort: 5 });
    sub(t, 'sine', 100, 50, 0.28, 0.3, 0.006);
  };
  A.passAmbush = function (idx) {
    playEl('boom', { rate: idx % 2 ? 1.0 : 0.68, gain: 0.92 });
    playEl('scream', { rate: idx % 2 ? 1.25 : 0.58, gain: 0.32 + 0.08 * idx, lp: 1600 });
    if (!A.ctx || A.muted) return;
    var t = now();
    ambSiren(t, 0.55, 0.5);
    sub(t, 'sine', 86, 24, 0.85, 0.8, 0.02);
    nz({ when: t, dur: 0.7, filt: 'bandpass', f0: 1400, f1: 180, q: 0.8, gain: 0.42, attack: 0.06, distort: 6 });
  };

  /* ---------------------------------------------------------------- SCREECH : 속삭임 "psst" + 글리치 치찰음 */
  A.whisper = function () {
    if (!A.ctx || A.muted) return;
    try {
      var t = now();
      /* 두 번의 짧은 "psst" — 밴드패스 노이즈 버스트 */
      for (var i = 0; i < 3; i++) {
        var at = t + i * 0.36;
        nz({ when: at, dur: 0.16, filt: 'bandpass', f0: 2500 + i * 260, f1: 1900, q: 7, gain: 0.42, attack: 0.03 });
        nz({ when: at + 0.17, dur: 0.09, filt: 'bandpass', f0: 3300, f1: 2300, q: 9, gain: 0.3, attack: 0.02 });
      }
      var s = noiseSrc(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(), pan = null;
      f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1700, t); f.frequency.linearRampToValueAtTime(2600, t + 1.2);
      /* 속삭임 리듬(음절) — 8Hz 진폭 변조 */
      var l = A.ctx.createOscillator(); l.type = 'sine'; l.frequency.value = 8.3;
      var lg = A.ctx.createGain(); lg.gain.value = 0.035;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.3);
      l.connect(lg); lg.connect(g.gain);
      s.connect(f); f.connect(g);
      if (A.ctx.createStereoPanner) { pan = A.ctx.createStereoPanner(); pan.pan.value = 0.75; g.connect(pan); pan.connect(A.master); } else { g.connect(A.master); }
      s.start(t, 0.7); s.stop(t + 1.35); l.start(t); l.stop(t + 1.35);
    } catch (e) {}
  };
  A.repel = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    /* 고역 글리치 치찰음 (노이즈) */
    nz({ when: t, dur: 0.34, filt: 'bandpass', f0: 5200, f1: 1400, q: 3.5, gain: 0.42, attack: 0.008, distort: 8 });
    nz({ when: t + 0.04, dur: 0.2, filt: 'highpass', f0: 2800, f1: 4200, q: 1.4, gain: 0.2, attack: 0.006, distort: 6 });
    sub(t, 'sine', 120, 60, 0.2, 0.3, 0.006);
    /* 격퇴 셔터음 — 금속 셔터가 내려 닫히는 소리 */
    nz({ when: t + 0.24, dur: 0.3, filt: 'bandpass', f0: 760, f1: 300, q: 2.6, gain: 0.5, attack: 0.006, distort: 7 });
    sub(t + 0.24, 'sine', 92, 40, 0.34, 0.45, 0.008);
    playEl('creak', { rate: 1.9, gain: 0.4, when: 240 });
  };

  /* ---------------------------------------------------------------- EYES : 불안 화음 허밍 + 심박 가속 */
  A.eyesStart = function () {
    A.eyesStop();
    if (!A.ctx || A.muted) return;
    try {
      var t = now();
      var g = A.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 1.2);
      var lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 230; lp.Q.value = 1.2;
      var freqs = [48, 51.5, 72, 76.5]; var oscs = []; var l = A.ctx.createOscillator(), lg = A.ctx.createGain();
      freqs.forEach(function (f, i) { var o = A.ctx.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'sine'; o.frequency.value = f; o.detune.value = (i - 1.5) * 7; var og = A.ctx.createGain(); og.gain.value = 0.22 / (i + 1); o.connect(og); og.connect(lp); o.start(t); oscs.push(o); });
      l.type = 'sine'; l.frequency.value = 0.22; lg.gain.value = 0.09; l.connect(lg); lg.connect(g.gain); l.start(t);
      lp.connect(g); g.connect(A.master);
      A._eyes = { g: g, oscs: oscs, l: l, lp: lp };
      A.heartStart(118);
    } catch (e) {}
  };
  A.eyesStop = function () {
    try {
      if (A._eyes) {
        var t = now(); A._eyes.g.gain.cancelScheduledValues(t); A._eyes.g.gain.setTargetAtTime(0.0001, t, 0.15);
        var e = A._eyes; A._eyes = null;
        setTimeout(function () { try { e.oscs.forEach(function (o) { o.stop(); }); e.l.stop(); } catch (x) {} }, 700);
      }
    } catch (x2) {}
    A.heartStop();
  };

  /* ---------------------------------------------------------------- 심박 */
  A.heartStart = function (bpm) {
    try {
      if (!A.ctx || A.muted) return;
      if (A._heart && A._heart.bpm === bpm) return;
      A.heartStop();
      var period = 60000 / (bpm || 90);
      var beat = function () {
        if (!A.ctx || A.muted) return;
        var t = now();
        sub(t, 'sine', 52, 30, 0.15, 0.42, 0.008);
        sub(t + 0.155, 'sine', 46, 28, 0.13, 0.3, 0.008);
        A.stats.heart++;
      };
      var h = setInterval(beat, period);
      A._heart = { bpm: bpm, id: h };
      beat();
    } catch (e) {}
  };
  A.heartStop = function () {
    try { if (A._heart) { clearInterval(A._heart.id); A._heart = null; } } catch (e) {}
  };

  /* ---------------------------------------------------------------- SEEK */
  A.seekStart = function (pan) {
    if (!A.ctx || A.muted) return;
    /* 진짜 문 쪽에서만 들리는 미세한 문풍(빛 새는 소리) — 스테레오 패닝 */
    try {
      var t = now();
      var s = noiseSrc(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(880, t + 1.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075, t + 0.7);
      var l = A.ctx.createOscillator(); l.type = 'sine'; l.frequency.value = 0.8; var lg = A.ctx.createGain(); lg.gain.value = 0.045; l.connect(lg); lg.connect(g.gain);
      s.connect(f); f.connect(g);
      if (A.ctx.createStereoPanner) { var p = A.ctx.createStereoPanner(); p.pan.value = (pan == null ? 0 : pan); g.connect(p); p.connect(A.master); } else { g.connect(A.master); }
      s.start(t, 0.4); l.start(t);
      A._seekSrc = { s: s, l: l, g: g };
      ambSiren(t, 0.9, 0.16);
    } catch (e) {}
  };
  A.seekStop = function () {
    try { if (A._seekSrc) { var e = A._seekSrc; A._seekSrc = null; e.g.gain.setTargetAtTime(0.0001, now(), 0.08); setTimeout(function () { try { e.s.stop(); e.l.stop(); } catch (x) {} }, 400); } } catch (x2) {}
  };
  A.seekChase = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    ambSiren(t, 1.1, 0.55);
    sub(t, 'sine', 46, 70, 1.0, 0.5, 0.3);
  };
  A.seekTick = function (frac) {
    /* 전진 타격: 진행할수록 높아지는 노크 + 톤 (저역) */
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t, dur: 0.09, filt: 'bandpass', f0: 340 + frac * 260, q: 2.2, gain: 0.42, attack: 0.004, distort: 4 });
    sub(t, 'sine', 84 + frac * 30, 46, 0.16, 0.36, 0.005);
  };
  A.seekSuccess = function () {
    playEl('creak', { rate: 0.8, gain: 0.9 });
    if (!A.ctx || A.muted) return;
    sub(now(), 'sine', 60, 34, 0.8, 0.5, 0.03);
    nz({ dur: 0.6, filt: 'bandpass', f0: 900, f1: 200, q: 1, gain: 0.3, attack: 0.05, distort: 3 });
  };

  /* ---------------------------------------------------------------- 환경음 (구역별) */
  var AMB = {
    school:   { filt: 'bandpass', freq: 330, q: 0.7, gain: 0.10, drone: 0.055, df: 48, lfo: 0.07, sweep: 90 },
    hospital: { filt: 'lowpass',  freq: 190, q: 0.8, gain: 0.10, drone: 0.05,  df: 55, lfo: 0.05, sweep: 40 },
    house:    { filt: 'lowpass',  freq: 260, q: 0.7, gain: 0.11, drone: 0.045, df: 43, lfo: 0.11, sweep: 110 },
    boiler:   { filt: 'bandpass', freq: 860, q: 0.6, gain: 0.10, drone: 0.075, df: 40, lfo: 4.5,  sweep: 260 },
    subway:   { filt: 'lowpass',  freq: 130, q: 0.8, gain: 0.13, drone: 0.08,  df: 36, lfo: 0.18, sweep: 50 },
    park:     { filt: 'bandpass', freq: 540, q: 1.0, gain: 0.075, drone: 0.045, df: 47, lfo: 0.06, sweep: 200 },
    tunnel:   { filt: 'bandpass', freq: 420, q: 1.3, gain: 0.10, drone: 0.06,  df: 38, lfo: 0.13, sweep: 220 },
    parking:  { filt: 'bandpass', freq: 240, q: 2.0, gain: 0.08, drone: 0.04,  df: 62, lfo: 0.03, sweep: 30 }
  };
  A.ambient = function (key) {
    A.stopAmbient(0.05);
    if (!A.ctx || A.muted || !A._noiseBuf) return;
    try {
      var p = AMB[key] || AMB.school; var t = now();
      var s = noiseSrc(); var f = A.ctx.createBiquadFilter(); var g = A.ctx.createGain();
      f.type = p.filt; f.frequency.value = p.freq; f.Q.value = p.q;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p.gain, t + 0.9);
      var l = A.ctx.createOscillator(); l.type = 'sine'; l.frequency.value = p.lfo;
      var lg = A.ctx.createGain(); lg.gain.value = p.sweep;
      l.connect(lg); lg.connect(f.frequency);
      s.connect(f); f.connect(g); g.connect(A.master);
      var d = A.ctx.createOscillator(); d.type = 'sine'; d.frequency.value = p.df;
      var dg = A.ctx.createGain(); dg.gain.setValueAtTime(0.0001, t); dg.gain.linearRampToValueAtTime(p.drone, t + 1.2);
      var dl = A.ctx.createOscillator(); dl.type = 'sine'; dl.frequency.value = 0.09; var dlg = A.ctx.createGain(); dlg.gain.value = p.drone * 0.5;
      dl.connect(dlg); dlg.connect(dg.gain);
      d.connect(dg); dg.connect(A.master);
      s.start(t, Math.random()); l.start(t); d.start(t); dl.start(t);
      A._amb = { s: s, l: l, d: d, dl: dl, g: g, dg: dg, key: key };
    } catch (e) {}
  };
  A.stopAmbient = function (fade) {
    try {
      if (!A._amb) return;
      var a = A._amb; A._amb = null; var t = now(); var fd = fade == null ? 0.25 : fade;
      a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0.0001, t, fd);
      a.dg.gain.cancelScheduledValues(t); a.dg.gain.setTargetAtTime(0.0001, t, fd);
      setTimeout(function () { try { a.s.stop(); a.l.stop(); a.d.stop(); a.dl.stop(); } catch (e) {} }, 1200);
    } catch (e) {}
  };

  /* ---------------------------------------------------------------- 산소 */
  A.oxygenWarn = function (frac) {
    if (!A.ctx || A.muted) return;
    var t = now();
    sub(t, 'sine', 60, 44, 0.5, 0.2 + frac * 0.2, 0.05);
  };
  A.oxygenOut = function () {
    playEl('breath', { rate: 0.78, gain: 0.9 });
    if (!A.ctx || A.muted) return;
    sub(now(), 'sine', 56, 30, 0.5, 0.4, 0.03);
  };

  /* ---------------------------------------------------------------- 0ms 갑툭튀 — 엔티티별로 완전히 다른 레이어 */
  A.jumpscare = function (kind) {
    A.stats.scares++;
    try { A.stats.scareKinds = A.stats.scareKinds || {}; A.stats.scareKinds[kind] = (A.stats.scareKinds[kind] || 0) + 1; } catch (e0) {}
    if (A.muted) return;
    var t = now();
    try {
      switch (kind) {
        case 'RUSH':
          playEl('scream', { rate: 0.70, gain: 1.0, lp: 5200 });
          playEl('boom', { rate: 0.80, gain: 1.0 });
          sub(t, 'sine', 88, 22, 1.25, 0.95, 0.02);
          nz({ when: t, dur: 1.0, filt: 'lowpass', f0: 1200, f1: 140, q: 0.7, gain: 0.6, attack: 0.03, distort: 9 });
          nz({ when: t + 0.03, dur: 0.5, filt: 'bandpass', f0: 3000, f1: 500, q: 0.9, gain: 0.32, attack: 0.03, distort: 5 });
          break;
        case 'AMBUSH':
          playEl('scream', { rate: 1.12, gain: 0.95, lp: 7000 });
          playEl('boom', { rate: 1.0, gain: 0.9 });
          playEl('scream', { rate: 0.58, gain: 0.9, lp: 3000, when: 120 });
          playEl('boom', { rate: 0.62, gain: 0.9, when: 120 });
          ambSiren(t, 1.0, 0.6);
          sub(t, 'sine', 96, 26, 1.0, 0.8, 0.02);
          nz({ when: t, dur: 0.9, filt: 'bandpass', f0: 520, f1: 130, q: 2.2, gain: 0.5, attack: 0.02, distort: 12 });
          break;
        case 'SCREECH':
          playEl('scream', { rate: 1.62, gain: 0.92, hp: 420 });
          nz({ when: t, dur: 0.75, filt: 'bandpass', f0: 6200, f1: 2400, q: 4.5, gain: 0.55, attack: 0.006, distort: 10 });
          nz({ when: t + 0.02, dur: 0.5, filt: 'highpass', f0: 3200, f1: 5000, q: 1, gain: 0.28, attack: 0.01, distort: 6 });
          sub(t, 'sine', 150, 70, 0.3, 0.42, 0.006);
          break;
        case 'EYES':
          playEl('breath', { rate: 0.55, gain: 1.0 });
          playEl('boom', { rate: 0.45, gain: 0.8 });
          sub(t, 'sawtooth', 44, 38, 1.3, 0.4, 0.08);
          sub(t, 'sine', 58, 52, 1.3, 0.35, 0.1);
          nz({ when: t, dur: 1.1, filt: 'lowpass', f0: 300, f1: 120, q: 1.4, gain: 0.4, attack: 0.05, distort: 6 });
          break;
        case 'SEEK':
          playEl('scream', { rate: 0.9, gain: 0.95, lp: 4500 });
          playEl('boom', { rate: 0.88, gain: 0.92 });
          ambSiren(t, 1.2, 0.65);
          sub(t, 'sine', 74, 20, 1.2, 0.8, 0.02);
          nz({ when: t, dur: 0.9, filt: 'bandpass', f0: 1800, f1: 160, q: 0.8, gain: 0.5, attack: 0.04, distort: 8 });
          break;
        case 'STALK':
          playEl('scream', { rate: 0.94, gain: 0.9, lp: 6000 });
          playEl('boom', { rate: 0.72, gain: 0.85 });
          sub(t, 'sine', 72, 26, 0.8, 0.7, 0.02);
          nz({ when: t, dur: 0.6, filt: 'bandpass', f0: 2100, f1: 300, q: 1.0, gain: 0.36, attack: 0.02, distort: 7 });
          break;
        case 'OXYGEN':
        default:
          playEl('breath', { rate: 0.8, gain: 1.0 });
          playEl('boom', { rate: 0.5, gain: 0.6 });
          sub(t, 'sine', 62, 32, 0.9, 0.45, 0.04);
          break;
      }
    } catch (e) {}
  };

  /* ---------------------------------------------------------------- 뒤돌아보기 / 엔딩 */
  A.turn = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t, dur: 0.24, filt: 'bandpass', f0: 420, f1: 1500, q: 1.1, gain: 0.2, attack: 0.03 });
    sub(t, 'sine', 74, 44, 0.24, 0.22, 0.02);
    A.step(true);
  };
  A.turnBack = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    nz({ when: t, dur: 0.2, filt: 'bandpass', f0: 1300, f1: 420, q: 1.1, gain: 0.14, attack: 0.03 });
    A.step(false);
  };
  A.chimeEnding = function () {
    if (!A.ctx || A.muted) return;
    var t = now();
    sub(t, 'sine', 55, 41, 2.4, 0.22, 0.4);
    sub(t, 'sine', 82, 61, 2.2, 0.14, 0.6);
    nz({ when: t, dur: 2.2, filt: 'bandpass', f0: 500, f1: 1200, q: 0.9, gain: 0.08, attack: 0.9 });
  };

  /* ---------------------------------------------------------------- Mute */
  A.setMuted = function (m) {
    A.muted = !!m;
    try { window.localStorage.setItem(LS_KEY, A.muted ? '0' : '1'); } catch (e) {}
    try {
      if (A.master) A.master.gain.value = A.muted ? 0 : 0.9;
      if (A.muted) {
        Object.keys(A.pools).forEach(function (k) { A.pools[k].forEach(function (it) { try { it.el.pause(); } catch (e) {} }); });
        if (A._heart) A.heartStop();
        if (A._eyes) A.eyesStop();
      }
    } catch (e2) {}
  };
  A.isMuted = function () { return A.muted; };

  A.diag = function () {
    var els = 0; Object.keys(A.pools).forEach(function (k) { els += A.pools[k].length; });
    return { ctx: !!A.ctx, state: A.ctx ? A.ctx.state : 'none', graphOK: A.graphOK, muted: A.muted, elements: els, stats: A.stats, ambient: A._amb ? A._amb.key : null };
  };
})(window.HG = window.HG || {});
