/* =====================================================================
 《자정의 폐교동》 HTML5 v1 — audio.js
  Web Audio API 절차적 공포 사운드 엔진 (외부 오디오 파일 0)
  ---------------------------------------------------------------------
  · 모바일 첫 터치에서 unlock() → AudioContext.resume() (필수)
  · 앰비언트: 저역 드론 + 형광등 험(60/120Hz 버즈) + 긴장도 LFO + 바람/증기 히스
  · 원샷: 발소리 · 물방울 · 철문 삐걱임 · 노크 · 둔탁 · 증기 · 숨가쁨 · 심장박동 · 스팅
  · 점프스케어: silenceFor(0.30~0.60s) 완전 정적 → 저역 파열음 + 날카로운 비명/충격
  · 숨참기: setHold(true) → 저역 통과 필터(먹먹함) + 심장박동
  ===================================================================== */
(function () {
  'use strict';

  var HN = (window.HORROR = window.HORROR || {});

  function now() { return (window.performance && performance.now) ? performance.now() / 1000 : Date.now() / 1000; }

  function HorrorAudio() {
    this.ctx = null;
    this.ready = false;
    this.enabled = true;
    this.volume = 0.92;
    this.stage = 0;
    this.tension = 0.25;
    this._humLevel = 0.35;
    this._hold = false;
    this._heartOn = false;
    this._heartT = 0;
    this._heartPeriod = 1.05;
    this._updAcc = 0;
    this._noiseBuf = null;
    this._nodes = {};
    this._silenceUntil = 0;
    this._mp3 = null;
  }

  /* -------- v1.1 — CC0 실사 공포 효과음 MP3 4종 --------
     · assets/sfx_*.mp3 를 HTMLAudioElement 로 재생 (갑툭튀 = boom + scream 동시)
     · 모바일 첫 터치 unlock() 안에서 무음 재생으로 잠금 해제
     · 파일이 없거나 재생이 거부된 경우에만 기존 Web Audio 합성으로 폴백 */
  var MP3_SRC = {
    boom: './assets/sfx_boom_impact.mp3',
    scream: './assets/sfx_jumpscare_scream.mp3',
    creak: './assets/sfx_door_creak.mp3',
    breath: './assets/sfx_heavy_breath.mp3'
  };

  HorrorAudio.prototype._initMp3 = function () {
    if (this._mp3) return;
    var sfx = (HN.MANIFEST && HN.MANIFEST.sfx) || {};
    this._mp3 = {};
    for (var k in MP3_SRC) {
      if (!Object.prototype.hasOwnProperty.call(MP3_SRC, k)) continue;
      var list = [];
      for (var i = 0; i < 2; i++) {
        (function () {
          var a = document.createElement('audio');
          var rec = { el: a, failed: false, unlocked: false };
          a.preload = 'auto';
          a.setAttribute('playsinline', '');
          a.src = sfx[k] || MP3_SRC[k];
          a.addEventListener('error', function () { rec.failed = true; });
          try { a.load(); } catch (e) { }
          list.push(rec);
        })();
      }
      this._mp3[k] = list;
    }
  };

  /* 사용자 제스처(첫 터치) 안에서 호출 — iOS/Android 오디오 잠금 해제 */
  HorrorAudio.prototype._unlockMp3 = function () {
    if (!this._mp3) return;
    for (var k in this._mp3) {
      if (!Object.prototype.hasOwnProperty.call(this._mp3, k)) continue;
      var list = this._mp3[k];
      for (var i = 0; i < list.length; i++) {
        (function (rec) {
          if (rec.unlocked || rec.failed) return;
          var a = rec.el;
          try {
            a.muted = true;
            var p = a.play();
            rec.unlocked = true;
            var settle = function (ok) {
              try { a.pause(); a.currentTime = 0; } catch (e) { }
              a.muted = false;
              if (!ok) rec.unlocked = false;
            };
            if (p && p.then) p.then(function () { settle(true); }, function () { settle(false); });
            else settle(true);
          } catch (e) { }
        })(list[i]);
      }
    }
  };

  /* MP3 재생 시도: 재생을 시작했으면 true, 못 하면 false(호출부가 Web Audio 폴백) */
  HorrorAudio.prototype.playMp3 = function (name, opt) {
    opt = opt || {};
    if (!this.enabled) return true;          // 사운드 OFF — 재생도 폴백도 하지 않음
    this._initMp3();
    var list = this._mp3[name];
    if (!list) return false;
    var rec = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].failed) continue;
      if (!rec) rec = list[i];
      else if (rec.el.paused === false && list[i].el.paused) { rec = list[i]; break; }
    }
    if (!rec) return false;
    var a = rec.el;
    var vol = opt.volume === undefined ? this.volume : opt.volume;
    vol = Math.max(0, Math.min(1, vol));
    try {
      a.volume = vol;
      try { a.currentTime = 0; } catch (e) { }
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          if (opt.onFail) { try { opt.onFail(); } catch (e) { } }
        });
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  HorrorAudio.prototype._stopMp3 = function () {
    if (!this._mp3) return;
    for (var k in this._mp3) {
      if (!Object.prototype.hasOwnProperty.call(this._mp3, k)) continue;
      var list = this._mp3[k];
      for (var i = 0; i < list.length; i++) {
        try { list[i].el.pause(); list[i].el.currentTime = 0; } catch (e) { }
      }
    }
  };

  /* -------- 첫 터치에서 호출 (모바일 자동재생 정책 대응) -------- */
  HorrorAudio.prototype.unlock = function () {
    this._initMp3();
    this._unlockMp3();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { } }
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    try { if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { }
    this._build();
    this.ready = true;
    this._startAmbient();
    this.setEnabled(this.enabled);
    this.setStage(this.stage);
    this.setTension(this.tension);
  };

  HorrorAudio.prototype._build = function () {
    var c = this.ctx, n = this._nodes;

    // 마스터 체인: master → muffle(lowpass) → compressor → destination
    n.master = c.createGain(); n.master.gain.value = this.enabled ? this.volume : 0;
    n.muffle = c.createBiquadFilter(); n.muffle.type = 'lowpass'; n.muffle.frequency.value = 20000; n.muffle.Q.value = 0.4;
    n.comp = c.createDynamicsCompressor();
    n.comp.threshold.value = -16; n.comp.knee.value = 18; n.comp.ratio.value = 6; n.comp.attack.value = 0.004; n.comp.release.value = 0.22;
    n.master.connect(n.muffle); n.muffle.connect(n.comp); n.comp.connect(c.destination);

    // sfx 버스 (점프스케어/원샷 — 정적 구간엔 조용하지만 별도)
    n.sfx = c.createGain(); n.sfx.gain.value = 1.0; n.sfx.connect(n.master);

    // 앰비언트 덕(점프스케어 직전 완전 정적용)
    n.ambDuck = c.createGain(); n.ambDuck.gain.value = 1.0;
    n.ambDuck.connect(n.master);
    n.amb = c.createGain(); n.amb.gain.value = 1.0; n.amb.connect(n.ambDuck);

    // 노이즈 버퍼 (2초 화이트 노이즈)
    var len = Math.floor(c.sampleRate * 2);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;

    // ── 드론 (저역 3겹 + 서브) ──
    n.droneGain = c.createGain(); n.droneGain.gain.value = 0.30; n.droneGain.connect(n.amb);
    n.droneFilter = c.createBiquadFilter(); n.droneFilter.type = 'lowpass'; n.droneFilter.frequency.value = 180; n.droneFilter.Q.value = 1.2;
    n.droneFilter.connect(n.droneGain);

    n.o1 = c.createOscillator(); n.o1.type = 'sine'; n.o1.frequency.value = 55;
    n.o2 = c.createOscillator(); n.o2.type = 'sine'; n.o2.frequency.value = 55.6;
    n.o3 = c.createOscillator(); n.o3.type = 'triangle'; n.o3.frequency.value = 82.4;
    n.o4 = c.createOscillator(); n.o4.type = 'sawtooth'; n.o4.frequency.value = 27.5;
    var o4g = c.createGain(); o4g.gain.value = 0.35;
    n.o1.connect(n.droneFilter); n.o2.connect(n.droneFilter); n.o3.connect(n.droneFilter); n.o4.connect(o4g); o4g.connect(n.droneFilter);

    // 드론 LFO (느린 숨쉬기)
    n.droneLfo = c.createOscillator(); n.droneLfo.type = 'sine'; n.droneLfo.frequency.value = 0.085;
    n.droneLfoG = c.createGain(); n.droneLfoG.gain.value = 0.10;
    n.droneLfo.connect(n.droneLfoG); n.droneLfoG.connect(n.droneGain.gain);

    // ── 히스/바람 (밴드패스 노이즈 루프) ──
    n.hissGain = c.createGain(); n.hissGain.gain.value = 0.05; n.hissGain.connect(n.amb);
    n.hissF = c.createBiquadFilter(); n.hissF.type = 'bandpass'; n.hissF.frequency.value = 520; n.hissF.Q.value = 0.7;
    n.hissF.connect(n.hissGain);
    n.hissSrc = c.createBufferSource(); n.hissSrc.buffer = buf; n.hissSrc.loop = true;
    n.hissSrc.connect(n.hissF);
    n.hissLfo = c.createOscillator(); n.hissLfo.type = 'sine'; n.hissLfo.frequency.value = 0.06;
    n.hissLfoG = c.createGain(); n.hissLfoG.gain.value = 0.025;
    n.hissLfo.connect(n.hissLfoG); n.hissLfoG.connect(n.hissGain.gain);

    // ── 형광등 험 (60Hz + 120Hz 버즈) ──
    n.humGain = c.createGain(); n.humGain.gain.value = 0.35; n.humGain.connect(n.amb);
    n.hum1 = c.createOscillator(); n.hum1.type = 'sawtooth'; n.hum1.frequency.value = 60;
    n.hum1F = c.createBiquadFilter(); n.hum1F.type = 'bandpass'; n.hum1F.frequency.value = 240; n.hum1F.Q.value = 2.5;
    n.hum1.connect(n.hum1F); n.hum1F.connect(n.humGain);
    n.hum2 = c.createOscillator(); n.hum2.type = 'square'; n.hum2.frequency.value = 120;
    n.hum2F = c.createBiquadFilter(); n.hum2F.type = 'bandpass'; n.hum2F.frequency.value = 720; n.hum2F.Q.value = 7;
    n.hum2G = c.createGain(); n.hum2G.gain.value = 0.25;
    n.hum2.connect(n.hum2F); n.hum2F.connect(n.hum2G); n.hum2G.connect(n.humGain);

    // ── 비상등 버저 (타이밍 미니게임) ──
    n.buzzGain = c.createGain(); n.buzzGain.gain.value = 0; n.buzzGain.connect(n.amb);
    n.buzz = c.createOscillator(); n.buzz.type = 'sawtooth'; n.buzz.frequency.value = 110;
    n.buzzF = c.createBiquadFilter(); n.buzzF.type = 'bandpass'; n.buzzF.frequency.value = 880; n.buzzF.Q.value = 4;
    n.buzz.connect(n.buzzF); n.buzzF.connect(n.buzzGain);

    // 심장박동 버스
    n.heart = c.createGain(); n.heart.gain.value = 1; n.heart.connect(n.master);
  };

  HorrorAudio.prototype._startAmbient = function () {
    var n = this._nodes, t = this.ctx.currentTime;
    var srcs = [n.o1, n.o2, n.o3, n.o4, n.droneLfo, n.hissSrc, n.hissLfo, n.hum1, n.hum2, n.buzz];
    for (var i = 0; i < srcs.length; i++) { try { srcs[i].start(t); } catch (e) { } }
  };

  /* ------------------------------ 기본 제어 ------------------------------ */
  HorrorAudio.prototype.setEnabled = function (b) {
    this.enabled = !!b;
    if (!this.enabled) this._stopMp3();
    if (!this.ctx) return;
    var g = this._nodes.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.enabled ? this.volume : 0, t, 0.04);
  };

  HorrorAudio.prototype.setStage = function (idx) {
    this.stage = idx | 0;
    if (!this.ctx) return;
    var n = this._nodes, t = this.ctx.currentTime;
    // 구역별 음색: 폐교(55Hz) · 병원(49Hz, 험 강) · 폐가(43Hz, 바람) · 보일러(36.7Hz, 증기)
    var table = [
      { f: [55.0, 55.6, 82.4, 27.5], hum: 0.38, hiss: 0.05, drone: 0.30 },
      { f: [49.0, 49.55, 73.4, 24.5], hum: 0.58, hiss: 0.07, drone: 0.32 },
      { f: [43.0, 43.5, 64.5, 21.5], hum: 0.16, hiss: 0.10, drone: 0.30 },
      { f: [36.7, 37.2, 55.0, 18.3], hum: 0.28, hiss: 0.13, drone: 0.36 }
    ];
    var s = table[Math.max(0, Math.min(3, this.stage))];
    n.o1.frequency.setTargetAtTime(s.f[0], t, 0.6);
    n.o2.frequency.setTargetAtTime(s.f[1], t, 0.6);
    n.o3.frequency.setTargetAtTime(s.f[2], t, 0.6);
    n.o4.frequency.setTargetAtTime(s.f[3], t, 0.6);
    this._humLevel = s.hum;
    n.hissGain.gain.setTargetAtTime(s.hiss, t, 0.8);
    n.droneGain.gain.setTargetAtTime(s.drone, t, 0.8);
    this.setTension(this.tension);
  };

  HorrorAudio.prototype.setTension = function (v) {
    this.tension = Math.max(0, Math.min(1, v));
    if (!this.ctx) return;
    var n = this._nodes, t = this.ctx.currentTime;
    n.droneFilter.frequency.setTargetAtTime(140 + this.tension * 420, t, 0.5);
  };

  /* 저역통과 필터로 주변을 먹먹하게 (숨 참기) */
  HorrorAudio.prototype.setHold = function (b) {
    this._hold = !!b;
    if (!this.ctx) return;
    var n = this._nodes, t = this.ctx.currentTime;
    n.muffle.frequency.setTargetAtTime(this._hold ? 430 : 20000, t, 0.05);
  };

  /* 비상등 버저 on/off */
  HorrorAudio.prototype.setBuzz = function (on) {
    if (!this.ctx) return;
    var g = this._nodes.buzzGain.gain, t = this.ctx.currentTime;
    g.setTargetAtTime(on ? 0.10 : 0, t, 0.03);
  };

  /* 점프스케어 직전 완전 정적: 즉시(20ms) 앰비언트 0 → totalSec 뒤 복귀 */
  HorrorAudio.prototype.silenceFor = function (totalSec) {
    if (!this.ctx) return;
    var g = this._nodes.ambDuck.gain, t = this.ctx.currentTime;
    var total = Math.max(0.2, totalSec || 2.0);
    g.cancelScheduledValues(t);
    try { g.setValueAtTime(g.value, t); } catch (e) { }
    g.linearRampToValueAtTime(0.0001, t + 0.02);
    g.setValueAtTime(0.0001, t + total - 0.25);
    g.linearRampToValueAtTime(1.0, t + total + 0.5);
    this._silenceUntil = now() + total;
  };
  /* 스케어 종료 후 앰비언트 즉시 복구 */
  HorrorAudio.prototype.restoreAmbient = function () {
    if (!this.ctx) return;
    var g = this._nodes.ambDuck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1.0, t, 0.25);
    this._silenceUntil = 0;
  };

  /* ------------------------------ 원샷 헬퍼 ------------------------------ */
  HorrorAudio.prototype._burst = function (o) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime + (o.delay || 0), dur = o.dur || 0.2;
    var src = c.createBufferSource(); src.buffer = this._noiseBuf; src.loop = true;
    var f = c.createBiquadFilter(); f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    if (o.sweepTo) { try { f.frequency.exponentialRampToValueAtTime(Math.max(20, o.sweepTo), t + dur); } catch (e) { } }
    f.Q.value = o.q || 1;
    var g = c.createGain();
    var peak = Math.max(0.0002, o.gain || 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || this._nodes.sfx);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  };

  HorrorAudio.prototype._tone = function (o) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime + (o.delay || 0), dur = o.dur || 0.3;
    var osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0 || 440, t);
    if (o.f1) { try { osc.frequency.exponentialRampToValueAtTime(Math.max(10, o.f1), t + dur); } catch (e) { } }
    var node = osc;
    if (o.filter) {
      var f = c.createBiquadFilter(); f.type = o.filter.type || 'lowpass';
      f.frequency.setValueAtTime(o.filter.freq || 800, t); f.Q.value = o.filter.q || 1;
      node.connect(f); node = f;
    }
    var g = c.createGain();
    var peak = Math.max(0.0002, o.gain || 0.3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g); g.connect(o.bus || this._nodes.sfx);
    // 비브라토
    if (o.vib) {
      var lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = o.vib.f || 12;
      var lg = c.createGain(); lg.gain.value = o.vib.depth || 20;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    osc.start(t); osc.stop(t + dur + 0.05);
  };

  /* ------------------------------ 원샷 사운드 ------------------------------ */
  HorrorAudio.prototype.footstep = function (soft) {
    if (!this.ctx) return;
    var v = soft ? 0.55 : 1;
    this._burst({ freq: 260, sweepTo: 80, gain: 0.32 * v, dur: 0.13, attack: 0.004 });
    this._tone({ type: 'sine', f0: 80, f1: 42, gain: 0.28 * v, dur: 0.16 });
    this._burst({ freq: 1900, q: 2, gain: 0.04 * v, dur: 0.05, delay: 0.02 });
  };
  HorrorAudio.prototype.waterDrop = function () {
    if (!this.ctx) return;
    this._tone({ type: 'sine', f0: 1650, f1: 620, gain: 0.16, dur: 0.14, attack: 0.003 });
    this._tone({ type: 'sine', f0: 1500, f1: 560, gain: 0.07, dur: 0.18, attack: 0.004, delay: 0.16 });
  };
  HorrorAudio.prototype.creak = function (long) {
    if (this.playMp3('creak', { volume: long ? 0.80 : 0.60 })) return;
    if (!this.ctx) return;
    var d = long ? 1.5 : 0.9;
    this._tone({ type: 'sawtooth', f0: 170, f1: 96, gain: 0.045, dur: d, attack: 0.12,
      filter: { type: 'bandpass', freq: 640, q: 11 }, vib: { f: 9, depth: 26 } });
    this._tone({ type: 'triangle', f0: 340, f1: 190, gain: 0.03, dur: d * 0.8, attack: 0.2, delay: 0.1,
      filter: { type: 'bandpass', freq: 1300, q: 14 }, vib: { f: 5, depth: 40 } });
    this._burst({ type: 'bandpass', freq: 900, q: 6, gain: 0.05, dur: d * 0.7, attack: 0.15 });
  };
  HorrorAudio.prototype.knock = function () {
    if (!this.ctx) return;
    for (var i = 0; i < 2; i++) {
      this._tone({ type: 'sine', f0: 120, f1: 60, gain: 0.45, dur: 0.14, delay: i * 0.2 });
      this._burst({ freq: 500, gain: 0.3, dur: 0.06, delay: i * 0.2 });
    }
  };
  HorrorAudio.prototype.thud = function (v) {
    if (!this.ctx) return;
    var k = v || 1;
    this._tone({ type: 'sine', f0: 95, f1: 34, gain: 0.55 * k, dur: 0.42, attack: 0.004 });
    this._burst({ freq: 420, sweepTo: 90, gain: 0.35 * k, dur: 0.22, attack: 0.003 });
  };
  HorrorAudio.prototype.click = function () {
    if (!this.ctx) return;
    this._tone({ type: 'square', f0: 1100, f1: 800, gain: 0.04, dur: 0.03, attack: 0.002 });
  };
  HorrorAudio.prototype.pickup = function () {
    if (!this.ctx) return;
    this._burst({ freq: 1500, q: 2, gain: 0.12, dur: 0.12 });
    this._tone({ type: 'triangle', f0: 520, f1: 760, gain: 0.08, dur: 0.16, delay: 0.04 });
  };
  HorrorAudio.prototype.steam = function () {
    if (!this.ctx) return;
    this._burst({ type: 'highpass', freq: 500, sweepTo: 2800, gain: 0.16, dur: 1.2, attack: 0.08 });
    this._burst({ type: 'bandpass', freq: 1100, q: 1.2, gain: 0.22, dur: 1.5, attack: 0.12, sweepTo: 300 });
  };
  HorrorAudio.prototype.gasp = function () {
    if (!this.ctx) return;
    this._burst({ type: 'bandpass', freq: 950, q: 1.5, gain: 0.20, dur: 0.40, attack: 0.09, sweepTo: 420 });
    this._tone({ type: 'sine', f0: 240, f1: 150, gain: 0.10, dur: 0.35, attack: 0.08 });
  };
  HorrorAudio.prototype.breath = function () {
    if (this.playMp3('breath', { volume: 0.85 })) return;
    if (!this.ctx) return;
    this._burst({ type: 'bandpass', freq: 620, q: 1.2, gain: 0.10, dur: 0.55, attack: 0.14, sweepTo: 300 });
  };
  HorrorAudio.prototype.heartbeat = function (v) {
    if (!this.ctx) return;
    var k = v || 1;
    this._tone({ type: 'sine', f0: 68, f1: 40, gain: 0.42 * k, dur: 0.16, attack: 0.01, bus: this._nodes.heart });
    this._tone({ type: 'sine', f0: 58, f1: 36, gain: 0.30 * k, dur: 0.18, attack: 0.01, delay: 0.16, bus: this._nodes.heart });
  };
  HorrorAudio.prototype.sting = function () {
    /* v1.1: 전자음 대신 낮은 문 삐걱임(CC0)으로 대체 — 실패 시에만 합성 폴백 */
    if (this.playMp3('creak', { volume: 0.30 })) return;
    if (!this.ctx) return;
    this._tone({ type: 'sawtooth', f0: 1380, f1: 1850, gain: 0.055, dur: 0.55, attack: 0.01, filter: { type: 'bandpass', freq: 1600, q: 2 }, vib: { f: 31, depth: 60 } });
    this._tone({ type: 'sawtooth', f0: 1410, f1: 1900, gain: 0.05, dur: 0.5, attack: 0.01, filter: { type: 'bandpass', freq: 1900, q: 2 }, vib: { f: 27, depth: 60 } });
    this._burst({ type: 'highpass', freq: 2500, gain: 0.15, dur: 0.25 });
  };
  HorrorAudio.prototype.whisper = function () {
    if (!this.ctx) return;
    this._burst({ type: 'bandpass', freq: 1700, q: 3, gain: 0.05, dur: 1.2, attack: 0.4, sweepTo: 700 });
  };

  /* ------------------------------ 점프스케어 ------------------------------ */
  /* Web Audio 합성 폴백 (MP3 로드·재생 실패 시에만 사용) */
  HorrorAudio.prototype._jumpscareBoomSynth = function (max) {
    if (!this.ctx) return;
    var k = max ? 1.0 : 0.72;
    // 저역 파열음 (서브 드롭 + 노이즈 슬램)
    this._tone({ type: 'sine', f0: 115, f1: 22, gain: 0.95 * k, dur: 1.5, attack: 0.003 });
    this._tone({ type: 'triangle', f0: 72, f1: 17, gain: 0.62 * k, dur: 1.7, attack: 0.004 });
    this._burst({ type: 'lowpass', freq: 1400, sweepTo: 60, gain: 0.92 * k, dur: 0.85, attack: 0.002 });
    this._burst({ type: 'bandpass', freq: 3200, q: 7, gain: 0.75 * k, dur: 0.32, attack: 0.002 }); // 금속 충격
    if (max) {
      this._tone({ type: 'sine', f0: 34, f1: 24, gain: 0.55, dur: 2.3, attack: 0.02 });
      this._burst({ type: 'lowpass', freq: 500, sweepTo: 50, gain: 0.6, dur: 1.0, attack: 0.01, delay: 0.25 });
      this._burst({ type: 'bandpass', freq: 2600, q: 10, gain: 0.35, dur: 0.45, attack: 0.004, delay: 0.4 });
    }
  };
  HorrorAudio.prototype._jumpscareScreamSynth = function (max) {
    if (!this.ctx) return;
    var k = max ? 1.0 : 0.72;
    // 날카로운 비명 (고역 톱니 + 비브라토) + 고역 스크레이프
    this._tone({ type: 'sawtooth', f0: 2300, f1: 1150, gain: 0.26 * k, dur: 0.95, attack: 0.004, filter: { type: 'bandpass', freq: 2400, q: 2.4 }, vib: { f: 37, depth: 240 } });
    this._tone({ type: 'sawtooth', f0: 3100, f1: 1500, gain: 0.17 * k, dur: 0.75, attack: 0.004, delay: 0.03, filter: { type: 'bandpass', freq: 3300, q: 3 }, vib: { f: 43, depth: 320 } });
    this._tone({ type: 'square', f0: 1760, f1: 900, gain: 0.10 * k, dur: 0.55, attack: 0.003, delay: 0.02, filter: { type: 'bandpass', freq: 2100, q: 4 }, vib: { f: 23, depth: 180 } });
    this._burst({ type: 'highpass', freq: 1800, sweepTo: 8000, gain: 0.28 * k, dur: 0.7, attack: 0.004 });
    this._burst({ type: 'bandpass', freq: 5200, q: 9, gain: 0.22 * k, dur: 0.5, attack: 0.01, delay: 0.06, sweepTo: 900 });
    if (max) {
      this._tone({ type: 'sawtooth', f0: 1900, f1: 700, gain: 0.16, dur: 1.15, attack: 0.01, delay: 0.18, filter: { type: 'bandpass', freq: 1500, q: 3 }, vib: { f: 17, depth: 140 } });
    }
  };

  HorrorAudio.prototype.jumpscare = function (level) {
    var max = level === 'max';
    var self = this;
    var k = max ? 1.0 : 0.78;
    /* v1.1: 실제 CC0 효과음(저역 파열음 + 비명) 재생. 실패 시에만 합성 폴백 */
    var okBoom = this.playMp3('boom', {
      volume: Math.min(1, 0.80 + 0.20 * k),
      onFail: function () { self._jumpscareBoomSynth(max); }
    });
    var okScream = this.playMp3('scream', {
      volume: Math.min(1, 0.78 + 0.22 * k),
      onFail: function () { self._jumpscareScreamSynth(max); }
    });
    if (!okBoom) this._jumpscareBoomSynth(max);
    if (!okScream) this._jumpscareScreamSynth(max);
  };

  HorrorAudio.prototype.setHeart = function (on, period) {
    this._heartOn = !!on;
    if (period) this._heartPeriod = period;
  };

  /* ------------------------------ 프레임 업데이트 ------------------------------ */
  HorrorAudio.prototype.update = function (dt) {
    if (!this.ready || !this.ctx) return;
    this._updAcc += dt;
    // 심장박동 (숨참기/러시)
    if (this._heartOn) {
      this._heartT -= dt;
      if (this._heartT <= 0) {
        this._heartT = this._heartPeriod;
        this.heartbeat(this.stage === 3 ? 1.0 : 0.8);
      }
    }
    if (this._updAcc < 0.06) return;
    var n = this._nodes, t = this.ctx.currentTime;
    this._updAcc = 0;
    // 형광등 험 불규칙 깜빡임 (주기적으로 확 떨어졌다 회복)
    var flick = (Math.random() < 0.035) ? 0.35 : (0.85 + 0.15 * Math.random());
    if (this._silenceUntil > now()) flick = 0;
    try {
      n.humGain.gain.setTargetAtTime(0.06 + this._humLevel * 0.20 * flick, t, 0.03);
      n.hum2G.gain.setTargetAtTime(0.10 + 0.20 * flick, t, 0.03);
    } catch (e) { }
  };

  HorrorAudio.prototype.stopAll = function () {
    this._stopMp3();
    if (!this.ctx) return;
    try {
      this.setBuzz(false);
      this.setHold(false);
      this.setHeart(false);
      this.restoreAmbient();
    } catch (e) { }
  };

  HN.HorrorAudio = HorrorAudio;
})();
