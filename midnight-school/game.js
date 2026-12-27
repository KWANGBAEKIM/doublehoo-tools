/* =====================================================================
 《자정의 폐교동》 HTML5 v1 — game.js
  ---------------------------------------------------------------------
  · v1 정식 완결 — 8개 스테이지(폐교 → 폐정신병원 → 폐가 → 보일러실 → 지하철역 → 폐유원지 → 터널·산장 → 지하주차장·엘리베이터)
  · Canvas 실시간 손전등 원뿔 빛 마스킹 + 배터리 저하 깜빡임
  · normal → anomaly(미세 이상현상) → hold 확대 → jumpscare 2단 트리거
  · 미니게임: 비상등 타이밍 이동(Stage2·5) · 숨소리 홀드(Stage3·6) · 철문/엘리베이터 연타 러시(Stage4·8)
  · localStorage 체크포인트 저장 / 이어하기 / 재도전
  · 스테이지별 지연 로딩(현재 + 다음 1개만 프리로드)
  · 외부 연결 0 · 외부 라이브러리 0
 ===================================================================== */
(function () {
  'use strict';

  var HN = window.HORROR;
  var SD = HN.StageData;
  var Assets = new HN.AssetLibrary(HN.MANIFEST);
  var Audio = new HN.HorrorAudio();

  var SAVE_KEY = 'horror_midnight_school_v1_save';
  var SETTINGS_KEY = 'horror_midnight_school_v1_settings';
  var PI2 = Math.PI * 2;

  /* ------------------------------ 유틸 ------------------------------ */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function setText(node, str) { if (node && node.textContent !== str) node.textContent = str; }
  function rad(c, cx, cy, r0, r1, stops) {
    var g = c.createRadialGradient(cx, cy, r0, cx, cy, r1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  /* ------------------------------ DOM ------------------------------ */
  var el = {};
  function cacheDom() {
    el.stage = $('stage');
    el.sceneWrap = $('sceneWrap');
    el.canvas = $('scene');
    el.flash = $('fx-flash');
    el.hud = $('hud');
    el.hudStage = $('hudStage');
    el.hudLoc = $('hudLoc');
    el.hudObjective = $('hudObjective');
    el.hudClues = $('hudClues');
    el.prompt = $('prompt');
    el.toast = $('toast');
    el.minigame = $('minigame');
    el.battery = $('battery');
    el.batteryFill = $('batteryFill');
    el.btnSoundHud = $('btnSoundHud');
    el.btnPause = $('btnPause');
    el.subtitle = $('subtitle');
    el.subtitleText = $('subtitleText');
    el.propcard = $('propcard');
    el.propCanvas = $('propCanvas');
    el.propName = $('propName');
    el.propDesc = $('propDesc');
    el.introOverlay = $('introOverlay');
    el.introMedia = $('introMedia');
    el.introKicker = $('introKicker');
    el.introTitle = $('introTitle');
    el.introSub = $('introSub');
    el.titleScreen = $('titleScreen');
    el.btnContinue = $('btnContinue');
    el.btnNew = $('btnNew');
    el.btnErase = $('btnErase');
    el.saveInfo = $('saveInfo');
    el.segIntensity = $('segIntensity');
    el.segFake = $('segFake');
    el.segSound = $('segSound');
    el.roadmap = $('roadmap');
    el.assetSummary = $('assetSummary');
    el.pauseOverlay = $('pauseOverlay');
    el.pauseInfo = $('pauseInfo');
    el.btnResume = $('btnResume');
    el.btnPauseTitle = $('btnPauseTitle');
    el.btnPauseRestart = $('btnPauseRestart');
    el.gameoverScreen = $('gameoverScreen');
    el.goText = $('goText');
    el.goCheckpoint = $('goCheckpoint');
    el.btnRetry = $('btnRetry');
    el.btnGoTitle = $('btnGoTitle');
    el.previewOverlay = $('previewOverlay');
    el.previewCanvas = $('previewCanvas');
    el.previewTitle = $('previewTitle');
    el.previewTeaser = $('previewTeaser');
    el.previewAssets = $('previewAssets');
    el.endingScreen = $('endingScreen');
    el.endingLines = $('endingLines');
    el.endingRoadmap = $('endingRoadmap');
    el.btnEndingRestart = $('btnEndingRestart');
    el.btnEndingTitle = $('btnEndingTitle');
  }

  /* ------------------------------ 상태 ------------------------------ */
  var W = 540, H = 960;
  var ctx = null, lctx = null;
  var lightCanvas = null, noiseTile = null;

  var G = {
    screen: 'title',
    paused: false,
    stageIdx: 0,
    stage: null,
    beatId: null,
    beat: null,
    flags: {},
    clues: {},
    clueOrder: [],
    settings: { intensity: 'normal', endingFake: true, sound: true },
    playTime: 0,
    time: 0,
    light: { x: 0.5, y: 0.55, tx: 0.5, ty: 0.55, battery: 0.95, flickerT: 0, nextFlicker: 4, still: 0 },
    zoom: { z: 1, tz: 1, fx: 0.5, fy: 0.5, tfx: 0.5, tfy: 0.5 },
    inspect: { hs: null, charge: 0, holding: false, mix: 0, mixTarget: 0 },
    ptr: { down: false, id: null, sx: 0, sy: 0, t: 0, moved: false, hs: null, type: 'touch' },
    dialog: null,
    card: null,
    scare: null,
    mg: null,
    ending: null,
    introState: null,
    fade: { a: 1, target: 0, speed: 2.6 },
    pending: null,
    pendingT: 0,
    toastT: 0,
    ambT: 4,
    beatSnapshot: null,
    cleared: false,
    promptStr: '',
    battAcc: 0,
    lastPromptHtml: '',
    preview: null
  };

  /* ------------------------------ 리사이즈 ------------------------------ */
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.min(vw, vh * 9 / 16);
    var h = Math.min(vh, vw * 16 / 9);
    el.stage.style.width = Math.round(w) + 'px';
    el.stage.style.height = Math.round(h) + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.round(Math.max(270, Math.min(1080, w * dpr)));
    var ch = Math.round(cw * 16 / 9);
    if (cw === W && ch === H && lightCanvas) return;
    W = cw; H = ch;
    el.canvas.width = W; el.canvas.height = H;
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = W; lightCanvas.height = H;
    lctx = lightCanvas.getContext('2d');
  }

  function makeNoiseTile() {
    noiseTile = document.createElement('canvas');
    noiseTile.width = 128; noiseTile.height = 128;
    var x = noiseTile.getContext('2d');
    var id = x.createImageData(128, 128), d = id.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.floor(Math.random() * 255);
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = Math.floor(Math.random() * 46);
    }
    x.putImageData(id, 0, 0);
  }

  /* =====================================================================
     저장 / 설정
  ===================================================================== */
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || d.v !== 1) return null;
      var st = SD.byIndex(d.stageIdx);
      if (!st || st.status !== 'ready') return null;
      if (!d.beatId || !SD.findBeat(st, d.beatId)) return null;
      return d;
    } catch (e) { return null; }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings)); } catch (e) { }
  }
  function loadSettings() {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveGame() {
    if (G.cleared) return;
    if (G.screen === 'title' || G.screen === 'ending' || G.screen === 'gameover' || G.screen === 'intro') return;
    try {
      var data = {
        v: 1, stageIdx: G.stageIdx, beatId: G.beatId,
        flags: G.flags, clues: G.clues, clueOrder: G.clueOrder,
        settings: G.settings, playTime: Math.round(G.playTime), savedAt: Date.now()
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) { }
  }
  function mergeSettings(s) {
    var out = { intensity: 'normal', endingFake: true, sound: true };
    if (s) {
      if (s.intensity === 'max' || s.intensity === 'normal') out.intensity = s.intensity;
      if (typeof s.endingFake === 'boolean') out.endingFake = s.endingFake;
      if (typeof s.sound === 'boolean') out.sound = s.sound;
    }
    return out;
  }
  function applySettings() {
    Audio.setEnabled(G.settings.sound);
    updateSettingsUi();
    updateHud();
  }
  function updateSettingsUi() {
    function setSeg(seg, val) {
      if (!seg) return;
      var bs = seg.querySelectorAll('.seg-btn');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', bs[i].getAttribute('data-v') === val);
    }
    setSeg(el.segIntensity, G.settings.intensity);
    setSeg(el.segFake, G.settings.endingFake ? 'on' : 'off');
    setSeg(el.segSound, G.settings.sound ? 'on' : 'off');
  }

  /* =====================================================================
     타이틀 UI
  ===================================================================== */
  function buildRoadmap() {
    var html = '';
    for (var i = 0; i < SD.stages.length; i++) {
      var s = SD.stages[i];
      html += '<div class="rm-chip ' + s.status + '" data-idx="' + s.index + '">' +
        '<b>' + s.index + '구역</b>' + esc(s.short || s.name) + '</div>';
    }
    el.roadmap.innerHTML = html;
  }
  function buildEndingRoadmap() {
    var html = '<div class="rm-title">v1 정식 완결 — 전 8구역 탈출 성공</div>';
    var next = [];
    for (var i = 0; i < SD.stages.length; i++) {
      var s = SD.stages[i];
      if (s.status === 'ready') continue;
      next.push(s);
    }
    if (next.length) {
      for (var j = 0; j < next.length; j++) {
        var n = next[j];
        html += '<div class="rm-card" data-idx="' + n.index + '">' +
          '<div class="rm-head">' + esc(n.title) + '<span>🔒 개발 예정 · 탭하여 미리보기</span></div>' +
          '<div class="rm-teaser">' + esc(n.teaser || '') + '</div>' +
          '<div class="rm-assets">' + esc(n.plannedHint || '') + '</div>' +
          '</div>';
      }
    } else {
      html += '<div class="rm-card v11">' +
        '<div class="rm-head">v1.1 웹 풀버전<span>✅ 수록</span></div>' +
        '<div class="rm-teaser">실사 CC0 공포 효과음 4종 · 리메이크 점프스케어 6컷 · 공포 영상 8컷 · 반응속도 개선.</div>' +
        '<div class="rm-assets">v1.1 수록: 8개 구역 · 실사 이미지 50컷 + 영상 8컷 + CC0 효과음 4종</div>' +
        '</div>';
    }
    el.endingRoadmap.innerHTML = html;
  }
  function updateTitleUi() {
    var sv = loadSave();
    if (sv) {
      var st = SD.byIndex(sv.stageIdx);
      var beat = SD.findBeat(st, sv.beatId);
      var loc = beat ? (beat.location || st.subtitle) : st.subtitle;
      el.btnContinue.classList.remove('hidden');
      el.btnContinue.textContent = '▶ 이어하기 — ' + st.title + ' · ' + loc;
      el.btnErase.classList.remove('hidden');
      el.saveInfo.classList.remove('hidden');
      var d = new Date(sv.savedAt || Date.now());
      el.saveInfo.textContent = '저장된 진행: 플레이 ' + fmtTime(sv.playTime) + ' · ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
        (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes() + ' 저장';
    } else {
      el.btnContinue.classList.add('hidden');
      el.btnErase.classList.add('hidden');
      el.saveInfo.classList.add('hidden');
    }
    setText(el.btnNew, sv ? '▶ 새로 시작 (기존 기록 덮어쓰기)' : '▶ 새로 시작');
  }
  function updateAssetSummary() {
    if (!el.assetSummary) return;
    var s = Assets.summary();
    var txt = '에셋 이미지 ' + s.images.loaded + '/' + s.images.total + ' · 영상 ' + s.videos.ready + '/' + s.videos.total + ' · CC0 효과음 4종 — 전 8구역 실사 에셋 (지연 로딩)';
    setText(el.assetSummary, txt);
  }

  /* =====================================================================
     오디오 헬퍼
  ===================================================================== */
  function playSfxName(name) {
    switch (name) {
      case 'pickup': Audio.pickup(); break;
      case 'creak': Audio.creak(false); break;
      case 'creakLong': Audio.creak(true); break;
      case 'knock': Audio.knock(); break;
      case 'thud': Audio.thud(1); break;
      case 'drop': Audio.waterDrop(); break;
      case 'steam': Audio.steam(); break;
      case 'sting': Audio.sting(); break;
      case 'click': Audio.click(); break;
      default: Audio.click();
    }
  }
  function tensionFor() {
    var t = [0.22, 0.44, 0.62, 0.80, 0.88, 0.93, 0.96, 1.0];
    return t[clamp(G.stageIdx - 1, 0, 7)];
  }

  /* =====================================================================
     화면 전환
  ===================================================================== */
  function fadeThen(fn, delay) {
    G.fade.target = 1;
    G.fade.speed = 5.2;
    G.pending = fn;
    G.pendingT = (delay === undefined ? 0.09 : delay);
  }

  function hideAllOverlays() {
    el.titleScreen.classList.add('hidden');
    el.pauseOverlay.classList.add('hidden');
    el.gameoverScreen.classList.add('hidden');
    el.endingScreen.classList.add('hidden');
    el.introOverlay.classList.add('hidden');
    el.propcard.classList.add('hidden');
    el.subtitle.classList.add('hidden');
    el.minigame.classList.add('hidden');
    el.previewOverlay.classList.add('hidden');
    G.preview = null;
  }

  /* ---------------- 확장 구역(5~8) 예고 미리보기 ---------------- */
  function openPreview(stage) {
    if (!stage) return;
    var ids = stage.plannedAssets || [];
    var bgId = null, i;
    for (i = 0; i < ids.length; i++) { if (String(ids[i]).indexOf('bg') === 0) { bgId = ids[i]; break; } }
    if (!bgId && ids.length) bgId = ids[0];
    if (!bgId) return;
    G.preview = { stage: stage, bgId: bgId };
    setText(el.previewTitle, stage.title + ' — ' + stage.subtitle);
    setText(el.previewTeaser, stage.teaser || '');
    var draw = function () {
      var e = Assets.resolve(bgId);
      var pc = el.previewCanvas, px = pc.getContext('2d');
      var iw = (e.img && (e.img.naturalWidth || e.img.width)) || 540;
      var ih = (e.img && (e.img.naturalHeight || e.img.height)) || 960;
      var sc = Math.max(pc.width / iw, pc.height / ih);
      var dw = iw * sc, dh = ih * sc;
      px.clearRect(0, 0, pc.width, pc.height);
      try { px.drawImage(e.img, (pc.width - dw) / 2, (pc.height - dh) / 2, dw, dh); } catch (err) { }
      setText(el.previewAssets, (stage.plannedHint || '') + '\n현재: ' + (e.isPlaceholder ? '절차적 플레이스홀더 (에셋 미입고)' : '실사 에셋 로드됨 (' + bgId + ')') +
        '\n구역 로직은 후속 확장 — 파일명은 이미 1:1 매핑');
    };
    draw();
    Assets.preload([bgId], { video: false }).then(function () { if (G.preview && G.preview.bgId === bgId) draw(); });
    el.previewOverlay.classList.remove('hidden');
    Audio.click();
  }
  function closePreview() {
    G.preview = null;
    el.previewOverlay.classList.add('hidden');
  }

  function goTitle() {
    G.paused = false;
    G.scare = null; G.mg = null; G.dialog = null; G.card = null; G.ending = null; G.introState = null;
    G.inspect = { hs: null, charge: 0, holding: false, mix: 0, mixTarget: 0 };
    G.ptr.down = false;
    G.screen = 'title';
    G.fade.a = 1; G.fade.target = 0; G.fade.speed = 2.0;
    hideAllOverlays();
    el.hud.classList.add('hidden');
    removeShake();
    Audio.stopAll();
    Audio.setStage(0);
    clearIntroMedia();
    updateTitleUi();
    updateSettingsUi();
    updateAssetSummary();
    el.titleScreen.classList.remove('hidden');
  }

  /* =====================================================================
     스테이지 / 비트 진입
  ===================================================================== */
  function collectPropsForStage(stage) { return Assets.collectStageIds(stage); }

  function preloadForStage(stage) {
    var ids = collectPropsForStage(stage);
    Assets.preload(ids, { video: true }).then(function () {
      updateAssetSummary();
      var nx = SD.nextStage(stage);
      if (nx) {
        // 지연 로딩: 다음 1개 스테이지만 미리(영상 제외)
        Assets.preload(Assets.collectStageIds(nx), { video: false }).then(updateAssetSummary);
      }
    });
    updateAssetSummary();
  }

  function startStage(index, opts) {
    opts = opts || {};
    var stage = SD.byIndex(index);
    if (!stage || stage.status !== 'ready') {
      toast('아직 개발 예정인 구역입니다.');
      return;
    }
    G.cleared = false;
    G.stageIdx = index;
    G.stage = stage;
    G.flags = opts.flags ? clone(opts.flags) : {};
    G.clues = opts.clues ? clone(opts.clues) : {};
    G.clueOrder = opts.clueOrder ? opts.clueOrder.slice() : [];
    if (typeof opts.playTime === 'number') G.playTime = opts.playTime;
    G.light.battery = 0.95; G.light.x = 0.5; G.light.y = 0.54; G.light.tx = 0.5; G.light.ty = 0.54;
    G.light.flickerT = 0; G.light.nextFlicker = 4;
    G.inspect = { hs: null, charge: 0, holding: false, mix: 0, mixTarget: 0 };
    G.zoom = { z: 1, tz: 1, fx: 0.5, fy: 0.5, tfx: 0.5, tfy: 0.5 };
    G.dialog = null; G.card = null; G.scare = null; G.mg = null; G.ending = null;
    G.ptr.down = false;

    hideAllOverlays();
    el.hud.classList.remove('hidden');
    el.hudClues.innerHTML = '';
    removeShake();
    Audio.setStage(index - 1);
    Audio.setTension(tensionFor());
    updateHud();
    preloadForStage(stage);

    var startBeat = opts.beatId || stage.startBeat;
    var showIntro = !opts.resume && !opts.beatId;
    if (showIntro) {
      showStageIntro(stage, function () {
        enterBeat(startBeat, opts.noSnapshot ? { noSnapshot: true } : undefined);
      });
    } else {
      enterBeat(startBeat, opts.noSnapshot ? { noSnapshot: true, silentEnter: true } : { silentEnter: true });
    }
  }

  function clearIntroMedia() {
    if (!el.introMedia) return;
    var vs = el.introMedia.querySelectorAll('video');
    for (var i = 0; i < vs.length; i++) { try { vs[i].pause(); } catch (e) { } }
    el.introMedia.innerHTML = '';
  }

  function showStageIntro(stage, cb) {
    G.screen = 'intro';
    G.introState = { t: 0, dur: stage.intro.duration || 4.2, cb: cb, video: null };
    setText(el.introKicker, stage.intro.kicker || '');
    setText(el.introTitle, stage.intro.title || stage.name);
    setText(el.introSub, stage.intro.sub || stage.subtitle);
    el.introOverlay.classList.remove('hidden');
    clearIntroMedia();
    G.fade.a = 0; G.fade.target = 0;

    var tryPlay = function (v) {
      if (!v) return false;
      if (el.introMedia.firstChild !== v) {
        el.introMedia.innerHTML = '';
        el.introMedia.appendChild(v);
      }
      /* 모바일 자동재생: 항상 muted + playsinline + autoplay 로 재생 */
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      try { v.currentTime = 0; } catch (e) { }
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { }
      return true;
    };
    var v = Assets.resolveVideo(stage.intro.video);
    if (v && tryPlay(v)) G.introState.video = v;
    else if (stage.intro.video) {
      Assets.preload([stage.intro.video], { video: true }).then(function () {
        if (G.screen !== 'intro' || !G.introState) return;
        var vv = Assets.resolveVideo(stage.intro.video);
        if (vv && tryPlay(vv)) G.introState.video = vv;
      });
    }
  }

  function finishIntro() {
    var ist = G.introState;
    if (!ist) return;
    G.introState = null;
    clearIntroMedia();
    el.introOverlay.classList.add('hidden');
    Audio.click();
    if (ist.cb) ist.cb();
  }

  function updateIntro(dt) {
    var ist = G.introState;
    if (!ist) return;
    ist.t += dt;
    if (ist.t >= ist.dur) finishIntro();
  }

  function snapshotState() {
    return { beatId: G.beatId, flags: clone(G.flags), clues: clone(G.clues), clueOrder: G.clueOrder.slice(), battery: G.light.battery };
  }

  function enterBeat(beatId, opts) {
    opts = opts || {};
    var stage = G.stage;
    var beat = SD.findBeat(stage, beatId);
    if (!beat) return;
    G.beatId = beatId;
    G.beat = beat;
    G.inspect = { hs: null, charge: 0, holding: false, mix: 0, mixTarget: 0 };
    G.zoom = { z: 1, tz: 1, fx: 0.5, fy: 0.5, tfx: 0.5, tfy: 0.5 };
    G.ptr.down = false;
    G.dialog = null; G.card = null; G.mg = null;
    el.subtitle.classList.add('hidden');
    el.propcard.classList.add('hidden');
    el.minigame.classList.add('hidden');
    var firstVisit = !G.flags['entered_' + stage.id + '_' + beat.id];
    if (!opts.noSnapshot) G.beatSnapshot = snapshotState();
    el.hud.classList.remove('hidden');
    el.titleScreen.classList.add('hidden');
    el.gameoverScreen.classList.add('hidden');
    el.introOverlay.classList.add('hidden');
    updateHud();
    G.fade.a = 1; G.fade.target = 0; G.fade.speed = 4.6;
    saveGame();

    if (beat.type && beat.type !== 'explore') {
      startMinigame(beat);
    } else {
      G.screen = 'explore';
      Audio.setTension(tensionFor());
      if (beat.enterText && beat.enterText.length && !opts.silentEnter && firstVisit) {
        G.flags['entered_' + stage.id + '_' + beat.id] = true;
        saveGame();
        say(beat.enterText);
      }
    }
  }

  function transitionToBeat(beatId) {
    if (G.beat && G.beat.type !== 'explore') { fadeThen(function () { enterBeat(beatId); }, 0.09); return; }
    fadeThen(function () { enterBeat(beatId); }, 0.07);
  }
  function transitionToStage(index) {
    fadeThen(function () { startStage(index); }, 0.1);
  }

  /* =====================================================================
     HUD
  ===================================================================== */
  function updateHud() {
    if (!G.stage) return;
    setText(el.hudStage, G.stage.title);
    setText(el.hudLoc, G.beat ? (G.beat.location || G.stage.subtitle) : G.stage.subtitle);
    var obj = '';
    if (G.beat && G.beat.objective) {
      obj = (typeof G.beat.objective === 'function')
        ? G.beat.objective({ flags: G.flags, clues: G.clues, clueCount: G.clueOrder.length })
        : G.beat.objective;
    }
    setText(el.hudObjective, obj);
    var html = '';
    for (var i = 0; i < G.clueOrder.length; i++) {
      var c = G.clues[G.clueOrder[i]];
      if (c) html += '<span class="clue-chip">' + esc(c.name) + '</span>';
    }
    if (el.hudClues.innerHTML !== html) el.hudClues.innerHTML = html;
    setText(el.btnSoundHud, G.settings.sound ? '🔊' : '🔇');
    el.btnSoundHud.classList.toggle('off', !G.settings.sound);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    G.toastT = 1.9;
  }

  function updateBatteryUi() {
    var b = G.light.battery;
    el.batteryFill.style.width = Math.round(clamp(b, 0, 1) * 100) + '%';
    el.battery.classList.toggle('low', b < 0.26);
  }

  /* =====================================================================
     자막 / 단서 카드
  ===================================================================== */
  function say(lines, cb) {
    if (!lines) lines = [];
    if (typeof lines === 'string') lines = [lines];
    if (!lines.length) { if (cb) cb(); return; }
    G.dialog = { lines: lines, idx: 0, full: lines[0], shown: 0, cb: cb || null };
    el.subtitle.classList.remove('hidden');
    el.subtitleText.textContent = '';
    setPrompt('');
  }
  function updateDialog(dt) {
    var d = G.dialog;
    if (!d) return;
    if (d.shown < d.full.length) {
      d.shown = Math.min(d.full.length, d.shown + dt * 52);
      el.subtitleText.textContent = d.full.slice(0, Math.floor(d.shown));
    }
  }
  function advanceDialog() {
    var d = G.dialog;
    if (!d) return;
    if (d.shown < d.full.length) {
      d.shown = d.full.length;
      el.subtitleText.textContent = d.full;
      return;
    }
    if (d.idx < d.lines.length - 1) {
      d.idx++;
      d.full = d.lines[d.idx];
      d.shown = 0;
      el.subtitleText.textContent = '';
      Audio.click();
      return;
    }
    G.dialog = null;
    el.subtitle.classList.add('hidden');
    el.subtitleText.textContent = '';
    if (d.cb) d.cb();
  }

  function showCard(card, cb) {
    if (!card) { if (cb) cb(); return; }
    if (card.id) addClue(card);
    G.card = { cb: cb || null };
    var e = Assets.resolve(card.prop);
    var pc = el.propCanvas, px = pc.getContext('2d');
    px.setTransform(1, 0, 0, 1, 0, 0);
    px.clearRect(0, 0, pc.width, pc.height);
    try { px.drawImage(e.img, 0, 0, pc.width, pc.height); } catch (err) { }
    setText(el.propName, card.name || '');
    setText(el.propDesc, card.desc || '');
    el.propcard.classList.remove('hidden');
    Audio.pickup();
  }
  function closeCard() {
    var cb = G.card && G.card.cb;
    G.card = null;
    el.propcard.classList.add('hidden');
    if (cb) cb();
  }
  function addClue(clue) {
    if (!clue || !clue.id) return;
    if (G.clues[clue.id]) return;
    G.clues[clue.id] = { id: clue.id, prop: clue.prop, name: clue.name, desc: clue.desc };
    G.clueOrder.push(clue.id);
    updateHud();
    saveGame();
  }

  /* =====================================================================
     steps DSL 실행기
  ===================================================================== */
  function runSteps(steps, i) {
    if (!steps || i >= steps.length) return;
    var s = steps[i];
    switch (s.t) {
      case 'say':
        say(s.lines, function () { runSteps(steps, i + 1); });
        break;
      case 'card':
        showCard(s.card, function () { runSteps(steps, i + 1); });
        break;
      case 'set':
        for (var k in s.flags) { if (Object.prototype.hasOwnProperty.call(s.flags, k)) G.flags[k] = s.flags[k]; }
        updateHud(); saveGame(); checkBeatCompletion();
        runSteps(steps, i + 1);
        break;
      case 'sfx':
        playSfxName(s.name);
        runSteps(steps, i + 1);
        break;
      case 'goto':
        transitionToBeat(s.beat);
        break;
      case 'stage':
        transitionToStage(s.index);
        break;
      case 'ending':
        showEnding();
        break;
      case 'wait':
        setTimeout(function () { runSteps(steps, i + 1); }, s.ms || 200);
        break;
      case 'shake':
        cssShake('shake-sm');
        runSteps(steps, i + 1);
        break;
      default:
        runSteps(steps, i + 1);
    }
  }

  function checkBeatCompletion() {
    var b = G.beat;
    if (!b || !b.completeWhen || !b.completeSteps) return;
    var cw = b.completeWhen, ok = true, i;
    if (cw.flags) for (i = 0; i < cw.flags.length; i++) if (!G.flags[cw.flags[i]]) ok = false;
    if (cw.flag && !G.flags[cw.flag]) ok = false;
    if (ok && !G.flags['completed_' + b.id]) {
      G.flags['completed_' + b.id] = true;
      saveGame();
      updateHud();
      runSteps(b.completeSteps, 0);
    }
  }

  /* =====================================================================
     핫스팟 로직
  ===================================================================== */
  function hsDist(hs, px, py) {
    var ar = H / W;
    var dx = px - hs.x, dy = (py - hs.y) * ar;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function hotspotAt(px, py) {
    var b = G.beat;
    if (!b || !b.hotspots) return null;
    var best = null, bestD = 9;
    for (var i = 0; i < b.hotspots.length; i++) {
      var hs = b.hotspots[i];
      var d = hsDist(hs, px, py);
      if (d <= hs.r && d < bestD) { best = hs; bestD = d; }
    }
    return best;
  }
  function usedKey(hs) { return 'used_' + G.beat.id + '_' + hs.id; }
  function peekKey(hs) { return 'peek_' + G.beat.id + '_' + hs.id; }
  function isUsed(hs) { return !!G.flags[usedKey(hs)]; }
  function markUsed(hs) { G.flags[usedKey(hs)] = true; G.flags[peekKey(hs)] = false; saveGame(); }
  function canUse(hs) {
    var req = hs.require;
    if (!req) return true;
    var i;
    if (req.flag && !G.flags[req.flag]) return false;
    if (req.flags) for (i = 0; i < req.flags.length; i++) if (!G.flags[req.flags[i]]) return false;
    if (req.clue && !G.clues[req.clue]) return false;
    if (req.clues !== undefined && G.clueOrder.length < req.clues) return false;
    return true;
  }
  function lockedResponse(hs) {
    Audio.knock();
    say([hs.lockedText || '지금은 쓸 수 없다.']);
  }
  function valveCount() {
    return (G.flags.v1 ? 1 : 0) + (G.flags.v2 ? 1 : 0) + (G.flags.v3 ? 1 : 0);
  }

  function tapHotspot(hs) {
    if (hs.mode === 'hold') {
      if (isUsed(hs)) { if (hs.repeatText) say([hs.repeatText]); return; }
      if (hs.kind === 'valve' && G.flags[hs.flag]) return;
      if (!canUse(hs)) { lockedResponse(hs); return; }
      if (hs.anomalyBg) {
        Audio.sting();
      } else {
        Audio.creak(false);
      }
      /* v1.1: 한 번 탭해서 본 대상은 '발견됨'으로 표시 → 이후에만 다음 동작(길게) 안내 */
      if (!G.flags[peekKey(hs)]) {
        G.flags[peekKey(hs)] = true;
        saveGame();
      }
      say([hs.peekText || '…조금 더 가까이.']);
      return;
    }
    // tap
    if (isUsed(hs)) { if (hs.repeatText) say([hs.repeatText]); return; }
    if (!canUse(hs)) { lockedResponse(hs); return; }
    Audio.click();
    if (hs.once) markUsed(hs);
    if (hs.goto) { transitionToBeat(hs.goto); return; }
    runSteps(hs.steps || [], 0);
  }

  function startHold(hs) {
    if (!hs) return;
    if (isUsed(hs)) return;
    if (hs.kind === 'valve' && G.flags[hs.flag]) return;
    if (!canUse(hs)) return;
    G.inspect.hs = hs;
    G.inspect.holding = true;
    G.inspect.charge = 0;
    G.ptr.hs = hs;
    Audio.click();
    if (hs.anomalyBg && !G.flags[peekKey(hs)]) { G.flags[peekKey(hs)] = true; saveGame(); }
  }
  function cancelHold() {
    G.inspect.holding = false;
    G.inspect.charge = 0;
  }
  function completeHold(hs) {
    var ins = G.inspect;
    ins.holding = false;
    ins.charge = 1;
    var beatId = G.beat.id;
    if (hs.kind === 'valve') {
      G.flags[hs.flag] = true;
      ins.hs = null; ins.charge = 0; ins.mix = 0; ins.mixTarget = 0;
      Audio.steam(); Audio.thud(0.8);
      cssShake('shake-sm');
      toast((hs.valName || hs.label) + ' 잠김 (' + valveCount() + '/3)');
      updateHud();
      saveGame();
      checkBeatCompletion();
      return;
    }
    // inspect → 점프스케어 (통과형)
    var scareJs = hs.scare;
    G.scare = null;
    startScare({
      js: scareJs, mode: 'pass', onDone: function () {
        G.flags[usedKey(hs)] = true;
        G.flags[peekKey(hs)] = false;
        G.inspect = { hs: null, charge: 0, holding: false, mix: 0, mixTarget: 0 };
        G.zoom.tz = 1; G.zoom.tfx = 0.5; G.zoom.tfy = 0.5;
        saveGame(); updateHud();
        var steps = hs.steps || [];
        runSteps(steps, 0);
      }
    });
  }

  /* =====================================================================
     포인터 입력
  ===================================================================== */
  function stagePoint(ev) {
    var r = el.stage.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height };
  }

  function onPointerDown(ev) {
    Audio.unlock();
    if (G.paused) return;
    if (G.preview) { closePreview(); return; }
    if (ev.target && ev.target.closest && ev.target.closest('button')) return;
    if (G.screen === 'title' || G.screen === 'coming') return;
    if (G.card) { closeCard(); return; }
    if (G.dialog) { advanceDialog(); return; }
    if (G.screen === 'intro') { finishIntro(); return; }
    var p = stagePoint(ev);
    if (G.screen === 'explore') {
      if (G.scare) return;
      G.ptr.down = true; G.ptr.id = ev.pointerId;
      G.ptr.sx = p.x; G.ptr.sy = p.y; G.ptr.t = G.time; G.ptr.moved = false; G.ptr.hs = null;
      G.ptr.type = ev.pointerType || 'touch';
      G.light.tx = clamp(p.x, 0.03, 0.97); G.light.ty = clamp(p.y, 0.05, 0.95);
      G.light.still = 0;
      var hs = hotspotAt(p.x, p.y);
      if (hs && hs.mode === 'hold') startHold(hs);
    } else if (G.screen === 'minigame') {
      G.ptr.down = true; G.ptr.id = ev.pointerId;
      onMinigameDown(ev, p);
    }
  }

  function onPointerMove(ev) {
    if (G.paused) return;
    var p = stagePoint(ev);
    if (G.screen === 'explore' && !G.dialog && !G.card) {
      if (G.ptr.down && ev.pointerId === G.ptr.id) {
        var dx = p.x - G.ptr.sx, dy = p.y - G.ptr.sy;
        if (dx * dx + dy * dy > 0.0006) G.ptr.moved = true;
        if (G.inspect.hs && G.inspect.holding) {
          if (hsDist(G.inspect.hs, p.x, p.y) > G.inspect.hs.r * 1.6) cancelHold();
        } else {
          G.light.tx = clamp(p.x, 0.03, 0.97); G.light.ty = clamp(p.y, 0.05, 0.95);
          G.light.still = 0;
        }
      } else if (ev.pointerType === 'mouse' && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) {
        G.light.tx = clamp(p.x, 0.03, 0.97); G.light.ty = clamp(p.y, 0.05, 0.95);
        G.light.still = 0;
      }
    } else if (G.screen === 'minigame' && G.mg) {
      if (G.ptr.down && ev.pointerId === G.ptr.id) {
        G.light.tx = clamp(p.x, 0.03, 0.97); G.light.ty = clamp(p.y, 0.05, 0.95);
      }
    }
  }

  function onPointerUp(ev) {
    if (!G.ptr.down) return;
    if (ev.pointerId !== undefined && G.ptr.id !== null && ev.pointerId !== G.ptr.id) return;
    G.ptr.down = false;
    if (G.paused) return;
    var p = stagePoint(ev);
    if (G.screen === 'explore' && !G.dialog && !G.card && !G.scare) {
      var dur = G.time - G.ptr.t;
      var ins = G.inspect;
      if (ins.hs && ins.holding && ins.charge < 1) {
        var hsHold = ins.hs;
        var wasQuick = dur < 0.38 && !G.ptr.moved;
        cancelHold();
        if (wasQuick) tapHotspot(hsHold);
        return;
      }
      if (!G.ptr.moved && dur < 0.55) {
        var hs = hotspotAt(p.x, p.y);
        if (hs && hs.mode !== 'hold') tapHotspot(hs);
      }
    } else if (G.screen === 'minigame') {
      onMinigameUp(ev);
    }
  }

  /* =====================================================================
     탐색 업데이트
  ===================================================================== */
  function currentLightPower() {
    var L = G.light;
    if (L.flickerT > 0) {
      return L.battery < 0.3 ? (0.22 + Math.random() * 0.35) : (0.45 + Math.random() * 0.32);
    }
    return 0.93 + 0.07 * Math.sin(G.time * 1.4);
  }

  function setPrompt(html) {
    if (html === G.lastPromptHtml) return;
    G.lastPromptHtml = html;
    if (!html) {
      el.prompt.classList.remove('show');
      el.prompt.innerHTML = '';
    } else {
      el.prompt.innerHTML = html;
      el.prompt.classList.add('show');
    }
  }

  function updateExplore(dt) {
    var b = G.beat, L = G.light, ins = G.inspect;

    // 손전등 부드러운 추적
    var k = Math.min(1, dt * 14);
    L.x += (L.tx - L.x) * k;
    L.y += (L.ty - L.y) * k;
    if (!G.ptr.down) L.still += dt; else L.still = 0;

    // 배터리 / 깜빡임
    if (!G.dialog) {
      L.battery = Math.max(0, L.battery - dt * 0.0042);
      L.nextFlicker -= dt;
      if (L.nextFlicker <= 0) {
        L.flickerT = 0.05 + Math.random() * 0.13;
        L.nextFlicker = L.battery < 0.32 ? rand(0.5, 1.9) : rand(3.5, 9);
      }
      if (L.flickerT > 0) L.flickerT -= dt;
    }
    G.battAcc += dt;
    if (G.battAcc > 0.25) { G.battAcc = 0; updateBatteryUi(); }

    // 홀드 확대 / 해제
    if (ins.hs && ins.holding) {
      var ht = ins.hs.holdTime || (ins.hs.kind === 'valve' ? 0.9 : 0.8);
      ins.charge += dt / ht;
      var fxp = (ins.hs.focusX !== undefined) ? ins.hs.focusX : ins.hs.x;
      var fyp = (ins.hs.focusY !== undefined) ? ins.hs.focusY : ins.hs.y;
      G.zoom.tz = ins.hs.anomalyBg ? 2.15 : 1.9;
      G.zoom.tfx = fxp; G.zoom.tfy = fyp;
      ins.mixTarget = ins.hs.anomalyBg ? 1 : 0.55;
      L.tx = fxp; L.ty = fyp;
      if (ins.hs.scare && Math.random() < dt * 3.2) { L.flickerT = 0.04 + Math.random() * 0.06; }
      if (ins.charge >= 1) {
        completeHold(ins.hs);
      }
    } else {
      if (ins.charge > 0 && !ins.holding) ins.charge = Math.max(0, ins.charge - dt * 2.4);
      G.zoom.tz = 1; G.zoom.tfx = 0.5; G.zoom.tfy = 0.5;
      ins.mixTarget = 0;
      if (!ins.holding && ins.charge <= 0) ins.hs = null;
    }
    G.zoom.z += (G.zoom.tz - G.zoom.z) * Math.min(1, dt * 7);
    G.zoom.fx += (G.zoom.tfx - G.zoom.fx) * Math.min(1, dt * 7);
    G.zoom.fy += (G.zoom.tfy - G.zoom.fy) * Math.min(1, dt * 7);
    ins.mix += (ins.mixTarget - ins.mix) * Math.min(1, dt * 5);

    // 프롬프트 (v1.1: 숨은 핫스팟을 미리 알려주는 안내 문구 제거 —
    //   이미 발견한 대상(탭해서 본 대상·밸브)의 다음 동작과 홀드 중 진행률만 표시)
    if (G.dialog || G.card) {
      setPrompt('');
    } else if (ins.hs && ins.holding) {
      var h2 = ins.hs;
      var pct = Math.round(clamp(ins.charge, 0, 1) * 100);
      if (h2.kind === 'valve') setPrompt('<span class="key">유지</span>' + esc(h2.valName || h2.label) + ' ' + pct + '%');
      else setPrompt('<span class="key">확대</span>' + esc(h2.label) + ' ' + pct + '%');
    } else {
      var hs = hotspotAt(L.x, L.y);
      var revealed = hs && !isUsed(hs) && canUse(hs) && (hs.kind === 'valve' || (hs.mode === 'hold' && G.flags[peekKey(hs)]));
      if (revealed) {
        setPrompt('<span class="key">길게</span>' + esc(hs.kind === 'valve' ? (hs.valName || hs.label) : hs.label));
      } else {
        setPrompt('');
      }
    }
  }

  function updateAmbient(dt) {
    if (G.screen !== 'explore' && G.screen !== 'intro') return;
    if (G.dialog || G.paused) return;
    G.ambT -= dt;
    if (G.ambT > 0) return;
    var st = G.stageIdx, r = Math.random();
    if (st === 1) {
      if (r < 0.45) Audio.waterDrop(); else if (r < 0.75) Audio.creak(false); else if (r < 0.9) Audio.whisper(); else Audio.knock();
    } else if (st === 2) {
      if (r < 0.35) Audio.knock(); else if (r < 0.6) Audio.waterDrop(); else if (r < 0.85) Audio.creak(true); else Audio.whisper();
    } else if (st === 3) {
      if (r < 0.4) Audio.creak(true); else if (r < 0.68) Audio.whisper(); else if (r < 0.86) Audio.knock(); else Audio.waterDrop();
    } else if (st === 4) {
      if (r < 0.4) Audio.steam(); else if (r < 0.7) Audio.thud(0.45); else if (r < 0.9) Audio.creak(false); else Audio.whisper();
    } else if (st === 5) {
      if (r < 0.35) Audio.knock(); else if (r < 0.62) Audio.creak(false); else if (r < 0.85) Audio.whisper(); else Audio.waterDrop();
    } else if (st === 6) {
      if (r < 0.4) Audio.whisper(); else if (r < 0.68) Audio.creak(true); else if (r < 0.86) Audio.knock(); else Audio.waterDrop();
    } else if (st === 7) {
      if (r < 0.38) Audio.creak(true); else if (r < 0.66) Audio.thud(0.5); else if (r < 0.86) Audio.knock(); else Audio.whisper();
    } else {
      if (r < 0.35) Audio.steam(); else if (r < 0.62) Audio.thud(0.5); else if (r < 0.86) Audio.knock(); else Audio.whisper();
    }
    G.ambT = rand(3.5, 8.5);
  }

  /* =====================================================================
     점프스케어
  ===================================================================== */
  function triggerFlash() {
    el.flash.classList.remove('flash');
    void el.flash.offsetWidth;
    el.flash.classList.add('flash');
  }
  function cssShake(cls) {
    var w = el.sceneWrap;
    w.classList.remove('shake-1', 'shake-max', 'shake-sm');
    void w.offsetWidth;
    w.classList.add(cls);
  }
  function removeShake() {
    el.sceneWrap.classList.remove('shake-1', 'shake-max', 'shake-sm');
  }

  function startScare(opts) {
    var intensity = G.settings.intensity === 'max' ? 'max' : 'normal';
    var preDur = clamp((intensity === 'max' ? 0.55 : 0.42) + Math.random() * 0.03, 0.30, 0.60);
    var holdDur = intensity === 'max' ? 1.35 : 0.95;
    var entry = Assets.resolve(opts.js);
    var bgEntry = G.beat ? Assets.resolve(G.beat.bg) : null;
    G.scare = {
      js: opts.js, entry: entry, bgEntry: bgEntry, mode: opts.mode || 'pass',
      onDone: opts.onDone || null, failText: opts.failText || '',
      t: 0, phase: 'pre', preDur: preDur, holdDur: holdDur, intensity: intensity
    };
    G.screen = 'scare';
    G.inspect.holding = false; G.inspect.charge = 0;
    G.ptr.down = false;
    el.minigame.classList.add('hidden');
    el.hud.classList.add('hidden');
    setPrompt('');
    Audio.setBuzz(false);
    Audio.setHold(false);
    Audio.setHeart(false);
    // 0.30~0.60초 완전 정적 → 파열음
    Audio.silenceFor(preDur + holdDur + 0.45);
  }

  function updateScare(dt) {
    var s = G.scare;
    if (!s) return;
    s.t += dt;
    if (s.phase === 'pre') {
      if (s.t >= s.preDur) {
        s.phase = 'flash'; s.t = 0;
        triggerFlash();
        cssShake(s.intensity === 'max' ? 'shake-max' : 'shake-1');
        Audio.jumpscare(s.intensity);
      }
    } else if (s.phase === 'flash') {
      if (s.t >= 0.085) { s.phase = 'hold'; s.t = 0; }
    } else if (s.phase === 'hold') {
      if (s.t >= s.holdDur) { s.phase = 'out'; s.t = 0; removeShake(); }
    } else if (s.phase === 'out') {
      if (s.t >= 0.2) {
        var done = s;
        G.scare = null;
        Audio.restoreAmbient();
        if (done.mode === 'fail') {
          showGameOver(done.failText);
        } else {
          G.screen = 'explore';
          el.hud.classList.remove('hidden');
          if (done.onDone) done.onDone();
        }
      }
    }
  }

  function drawScareImageFrame(entry, splitDx, z, opts) {
    opts = opts || {};
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    var jit = opts.jitter === undefined ? 8 : opts.jitter;
    var jx = (Math.random() - 0.5) * jit, jy = (Math.random() - 0.5) * jit;
    drawCoverZoom(entry.img, z, 0.5, 0.5, 1.0, jx, jy);
    if (splitDx > 0.5) {
      var tR = Assets.getTinted(entry, '#ff0000');
      var tC = Assets.getTinted(entry, '#00ffff');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = opts.alpha || 0.85;
      drawCoverZoom(tR, z, 0.5, 0.5, 1.0, jx + splitDx, jy + splitDx * 0.3);
      drawCoverZoom(tC, z, 0.5, 0.5, 1.0, jx - splitDx, jy - splitDx * 0.3);
      ctx.restore();
    }
    if (opts.red) {
      ctx.fillStyle = rad(ctx, W / 2, H * 0.45, W * 0.2, H * 0.62, [[0, 'rgba(120,0,0,0)'], [0.7, 'rgba(110,0,0,0.26)'], [1, 'rgba(40,0,0,0.7)']]);
      ctx.fillRect(0, 0, W, H);
    }
    if (opts.fade) { ctx.fillStyle = 'rgba(0,0,0,' + clamp(opts.fade, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function renderScare() {
    var s = G.scare;
    if (!s) return;
    if (s.phase === 'pre') {
      if (s.bgEntry) drawCoverZoom(s.bgEntry.img, 1.05 + 0.06 * (s.t / s.preDur), 0.5, 0.5, 1.05);
      var k = Math.min(1, s.t / s.preDur);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.5 + 0.46 * k) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rad(ctx, W / 2, H * 0.46, W * 0.1, H * 0.6, [[0, 'rgba(90,0,0,0)'], [1, 'rgba(70,0,0,' + (0.28 * k) + ')']]);
      ctx.fillRect(0, 0, W, H);
      return;
    }
    var isMax = s.intensity === 'max';
    var z = 1.10 + 0.06 * Math.min(1, s.t * 12) + (s.phase === 'hold' ? 0.06 * Math.min(1, s.t / s.holdDur) : 0);
    var dx;
    if (s.phase === 'flash') dx = isMax ? 24 : 15;
    else if (s.phase === 'hold') dx = (isMax ? 24 : 15) * Math.max(0, 1 - s.t / (s.holdDur * 0.7));
    else dx = 0;
    drawScareImageFrame(s.entry, dx, z, {
      jitter: isMax ? 16 : 9, alpha: isMax ? 0.95 : 0.82, red: isMax,
      fade: s.phase === 'out' ? Math.min(1, s.t / 0.2) : 0
    });
  }

  /* =====================================================================
     게임 오버
  ===================================================================== */
  function showGameOver(text) {
    G.screen = 'gameover';
    G.ptr.down = false;
    removeShake();
    el.hud.classList.add('hidden');
    el.minigame.classList.add('hidden');
    el.subtitle.classList.add('hidden');
    setPrompt('');
    setText(el.goText, text || '어둠 속에서 붙잡혔다.');
    var snap = G.beatSnapshot;
    if (snap && G.stage && G.stage.beats[snap.beatId]) {
      var sb = G.stage.beats[snap.beatId];
      setText(el.goCheckpoint, '체크포인트: ' + G.stage.title + ' · ' + (sb.location || G.stage.subtitle));
    } else {
      setText(el.goCheckpoint, '');
    }
    el.gameoverScreen.classList.remove('hidden');
  }

  function retryCheckpoint() {
    var snap = G.beatSnapshot;
    el.gameoverScreen.classList.add('hidden');
    if (!snap) { startStage(G.stageIdx); return; }
    G.flags = clone(snap.flags);
    G.clues = clone(snap.clues);
    G.clueOrder = snap.clueOrder.slice();
    G.light.battery = clamp(snap.battery || 0.9, 0.6, 1);
    el.hud.classList.remove('hidden');
    enterBeat(snap.beatId, { noSnapshot: true, silentEnter: true });
  }

  /* =====================================================================
     미니게임 공통
  ===================================================================== */
  function startMinigame(beat) {
    G.screen = 'minigame';
    G.ptr.down = false;
    el.minigame.classList.remove('hidden');
    setPrompt('');
    el.lastPromptHtml = '';
    G.light.x = 0.5; G.light.y = 0.5; G.light.tx = 0.5; G.light.ty = 0.5;
    G.light.flickerT = 0; G.light.nextFlicker = 6;
    if (beat.type === 'timing') {
      G.mg = { type: 'timing', beat: beat, t: 0, phase: 'intro', introTime: 1.5, progress: 0, alert: 0, lightOn: true, nextSwitch: 99, pressing: false, grace: 0, stepT: 0, dom: {}, last: {} };
    } else if (beat.type === 'breath') {
      G.mg = { type: 'breath', beat: beat, t: 0, phase: 'intro', introTime: 1.7, breath: 1, holding: false, alert: 0, lock: 0, danger: false, waveWarned: false, dom: {}, last: {} };
    } else if (beat.type === 'rush') {
      G.mg = { type: 'rush', beat: beat, t: 0, phase: 'intro', introTime: 1.4, taps: 0, timeLeft: beat.timeLimit, tapFlash: 0, pulseT: 0.4, dom: {}, last: {} };
    } else {
      G.screen = 'explore';
      return;
    }
    buildMinigameDom(G.mg);
    updateMinigameHud(G.mg);
  }

  function buildMinigameDom(mg) {
    var b = mg.beat, html = '';
    if (mg.type === 'timing') {
      html = '<div id="mgStatus" class="mg-status">잠시 후 시작…</div>' +
        '<div class="mg-row"><div class="mg-lab">이동 거리</div><div class="mg-track"><span id="mgProgress" class="mg-fill progress"></span></div></div>' +
        '<div class="mg-row"><div class="mg-lab">들킴</div><div class="mg-track"><span id="mgAlert" class="mg-fill alert"></span></div></div>' +
        '<div class="mg-sub" id="mgSub">' + esc(b.subRule || '') + '</div>';
    } else if (mg.type === 'breath') {
      html = '<div id="mgStatus" class="mg-status">잠시 후 시작…</div>' +
        '<div class="mg-row"><div class="mg-lab">숨 참기</div><div class="mg-track"><span id="mgBreath" class="mg-fill breath"></span></div></div>' +
        '<div class="mg-row"><div class="mg-lab">들킴</div><div class="mg-track"><span id="mgAlert" class="mg-fill alert"></span></div></div>' +
        '<div class="mg-sub" id="mgSub">' + esc(b.subRule || '') + '</div>';
    } else {
      var dl = b.doorLabel || '철문';
      html = '<div id="mgStatus" class="mg-status">' + esc(dl) + '이 덜컹거린다…</div>' +
        '<div class="mg-row"><div class="mg-lab">' + esc(b.doorShort || dl) + '</div><div class="mg-track"><span id="mgProgress" class="mg-fill progress"></span></div></div>' +
        '<div class="mg-row"><div class="mg-lab">남은 시간</div><div class="mg-track"><span id="mgTime" class="mg-fill time"></span></div></div>' +
        '<div class="mg-taps" id="mgTaps">연타 <b>0</b> / ' + b.needTaps + '</div>';
    }
    el.minigame.innerHTML = html;
    mg.dom = {
      status: $('mgStatus'), progress: $('mgProgress'), alert: $('mgAlert'),
      breath: $('mgBreath'), time: $('mgTime'), taps: $('mgTaps'), sub: $('mgSub')
    };
  }

  function setStatus(mg, text, cls) {
    if (mg.last.status === text + '|' + (cls || '')) return;
    mg.last.status = text + '|' + (cls || '');
    setText(mg.dom.status, text);
    mg.dom.status.className = 'mg-status' + (cls ? ' ' + cls : '');
  }
  function setBar(node, pct, lowClass) {
    if (!node) return;
    var p = Math.round(clamp(pct, 0, 1) * 100);
    if (node._w !== p) { node._w = p; node.style.width = p + '%'; }
    if (lowClass !== undefined) node.classList.toggle('low', !!lowClass);
  }

  function updateMinigameHud(mg) {
    if (!mg || !mg.dom || !mg.dom.status) return;
    var b = mg.beat;
    if (mg.type === 'timing') {
      if (mg.phase === 'intro') {
        setStatus(mg, '잠시 후 시작…', '');
      } else if (mg.lightOn) {
        setStatus(mg, '비상등 ON — 멈춰!', 'danger');
      } else {
        setStatus(mg, '어둠 — 지금 이동!', 'safe');
      }
      setBar(mg.dom.progress, mg.progress);
      setBar(mg.dom.alert, mg.alert, mg.alert > 0.55);
    } else if (mg.type === 'breath') {
      var waves = b.waves || [];
      var nextW = null, i;
      for (i = 0; i < waves.length; i++) { if (mg.t < waves[i][0]) { nextW = waves[i]; break; } }
      if (mg.phase === 'intro') {
        setStatus(mg, '잠시 후 시작…', '');
      } else if (mg.danger) {
        setStatus(mg, '👂 숨소리가 가깝다 — 숨을 참아!', 'danger');
      } else if (mg.holding) {
        setStatus(mg, '숨 참는 중…', 'safe');
      } else if (nextW && (nextW[0] - mg.t) < 1.35) {
        setStatus(mg, '…뭔가 다가온다', 'warn');
      } else {
        setStatus(mg, '숨을 쉬어라', 'safe');
      }
      setBar(mg.dom.breath, mg.breath, mg.breath < 0.3);
      setBar(mg.dom.alert, mg.alert, mg.alert > 0.5);
    } else {
      var dl2 = b.doorLabel || '철문';
      if (mg.phase === 'intro') {
        setStatus(mg, '잠시 후 시작…', '');
      } else if (mg.timeLeft < 3.2) {
        setStatus(mg, '지금이다!! ' + dl2 + '을 밀어!!', 'danger');
      } else {
        setStatus(mg, '연타! ' + dl2 + '을 밀어라!', 'warn');
      }
      setBar(mg.dom.progress, mg.taps / b.needTaps);
      setBar(mg.dom.time, mg.timeLeft / b.timeLimit, mg.timeLeft < b.timeLimit * 0.3);
      if (mg.dom.taps) {
        var t = '연타 <b>' + mg.taps + '</b> / ' + b.needTaps;
        if (mg.last.taps !== t) { mg.last.taps = t; mg.dom.taps.innerHTML = t; }
      }
    }
  }

  function updateMinigame(dt) {
    var mg = G.mg;
    if (!mg) return;
    mg.t += dt;
    var b = mg.beat;
    if (mg.phase === 'intro') {
      updateMinigameHud(mg);
      if (mg.t >= mg.introTime) {
        mg.phase = 'run'; mg.t = 0;
        if (mg.type === 'timing') { mg.lightOn = true; mg.nextSwitch = 1.2; Audio.setBuzz(true); }
        if (mg.type === 'breath') { mg.breath = 1; mg.alert = 0; }
        if (mg.type === 'rush') { mg.timeLeft = b.timeLimit; }
        Audio.click();
      }
      return;
    }
    if (mg.type === 'timing') updateTiming(mg, b, dt);
    else if (mg.type === 'breath') updateBreath(mg, b, dt);
    else updateRush(mg, b, dt);
    if (G.mg !== mg) return;
    updateMinigameHud(mg);
  }

  function updateTiming(mg, b, dt) {
    mg.nextSwitch -= dt;
    if (mg.nextSwitch <= 0) {
      mg.lightOn = !mg.lightOn;
      if (mg.lightOn) { mg.nextSwitch = rand(b.lightOnMin, b.lightOnMax); Audio.setBuzz(true); }
      else { mg.nextSwitch = rand(b.lightOffMin, b.lightOffMax); Audio.setBuzz(false); Audio.creak(false); }
    }
    var moving = !!mg.pressing;
    mg.moving = moving;
    if (moving && mg.lightOn) {
      mg.grace += dt;
      if (mg.grace > (b.grace || 0.1)) mg.alert += dt / (b.alertTime || 0.5);
    } else {
      mg.grace = Math.max(0, mg.grace - dt * 2);
      mg.alert = Math.max(0, mg.alert - dt * 0.85);
    }
    if (moving && !mg.lightOn) {
      mg.progress += dt * (b.speed || 0.3);
      mg.stepT -= dt;
      if (mg.stepT <= 0) { mg.stepT = 0.4; Audio.footstep(false); }
    }
    if (mg.alert >= 1) { failMinigame(mg, b); return; }
    if (mg.progress >= 1) { succeedMinigame(mg, b); return; }
  }

  function updateBreath(mg, b, dt) {
    var waves = b.waves || [];
    var danger = false, i;
    for (i = 0; i < waves.length; i++) {
      if (mg.t >= waves[i][0] && mg.t <= waves[i][1]) { danger = true; break; }
    }
    mg.danger = danger;
    if (mg.lock > 0) mg.lock -= dt;
    if (mg.holding) {
      mg.breath -= dt * (b.drain || 0.245);
      if (mg.breath <= 0) {
        mg.breath = 0; mg.holding = false; mg.lock = 0.7;
        mg.alert += 0.42;
        Audio.setHold(false); Audio.setHeart(false); Audio.gasp();
        toast('숨이 새어 나왔다!');
      }
    } else {
      mg.breath = Math.min(1, mg.breath + dt * (b.recover || 0.48));
    }
    if (danger) {
      if (!mg.holding) mg.alert += dt / (b.alertTime || 0.85);
      else mg.alert = Math.max(0, mg.alert - dt * 0.8);
      if (!mg.waveWarned) { mg.waveWarned = true; Audio.breath(); }
    } else {
      mg.alert = Math.max(0, mg.alert - dt * 0.7);
      mg.waveWarned = false;
    }
    Audio.setHeart(danger || mg.holding, danger ? 0.56 : 0.78);
    if (mg.alert >= 1) { failMinigame(mg, b); return; }
    var last = waves[waves.length - 1];
    if (last && mg.t > last[1] + 1.7) { succeedMinigame(mg, b); return; }
  }

  function updateRush(mg, b, dt) {
    mg.timeLeft -= dt;
    if (mg.tapFlash > 0) mg.tapFlash -= dt;
    if (mg.taps >= b.needTaps) { succeedMinigame(mg, b); return; }
    if (mg.timeLeft <= 0) { failMinigame(mg, b); return; }
    mg.pulseT -= dt;
    if (mg.pulseT <= 0) {
      mg.pulseT = Math.max(0.26, (mg.timeLeft / b.timeLimit) * 0.95);
      Audio.thud(0.32);
    }
    G.light.tx = 0.46 + Math.sin(G.time * 15) * 0.022;
    G.light.ty = 0.54;
  }

  function onMinigameDown(ev, p) {
    var mg = G.mg;
    if (!mg || mg.phase !== 'run') return;
    G.light.tx = clamp(p.x, 0.03, 0.97);
    G.light.ty = clamp(p.y, 0.05, 0.95);
    if (mg.type === 'timing') {
      mg.pressing = true;
    } else if (mg.type === 'breath') {
      if (mg.lock <= 0 && mg.breath > 0.06) {
        mg.holding = true;
        Audio.setHold(true);
      }
    } else if (mg.type === 'rush') {
      mg.taps++;
      mg.tapFlash = 0.09;
      Audio.thud(0.42 + Math.random() * 0.22);
      updateMinigameHud(mg);
    }
  }

  function onMinigameUp() {
    var mg = G.mg;
    if (!mg) return;
    if (mg.type === 'timing') mg.pressing = false;
    else if (mg.type === 'breath') {
      if (mg.holding) { mg.holding = false; Audio.setHold(false); Audio.setHeart(false); }
    }
  }

  function cleanupMinigame() {
    Audio.setBuzz(false);
    Audio.setHold(false);
    Audio.setHeart(false);
    el.minigame.classList.add('hidden');
  }

  function failMinigame(mg, b) {
    if (mg.phase === 'done') return;
    mg.phase = 'done';
    cleanupMinigame();
    startScare({ js: b.failScare, mode: 'fail', failText: b.failText || '' });
  }

  function succeedMinigame(mg, b) {
    if (mg.phase === 'done') return;
    mg.phase = 'done';
    cleanupMinigame();
    G.mg = null;
    G.screen = 'explore';
    G.flags['completed_' + b.id] = true;
    saveGame();
    G.fade.a = 0.85; G.fade.target = 0; G.fade.speed = 2.6;
    runSteps(b.successSteps || [], 0);
  }

  /* =====================================================================
     엔딩
  ===================================================================== */
  var ENDING_LINES = [
    '새벽 5시 47분. 멈춰 서 있던 엘리베이터 문이 열리자, 차가운 새벽 공기가 쏟아진다.',
    '뒤돌아보지 않았다. — 폐교에서 시작된 자정은, 여덟 구역을 지나 끝났다.',
    '…뒤에서 문이 한 번, 아주 작게 삐걱거린 것 같았다.'
  ];

  function showEnding() {
    G.screen = 'ending';
    G.cleared = true;
    clearSave();
    el.hud.classList.add('hidden');
    el.minigame.classList.add('hidden');
    el.subtitle.classList.add('hidden');
    el.propcard.classList.add('hidden');
    el.gameoverScreen.classList.add('hidden');
    setPrompt('');
    removeShake();
    G.ending = { t: 0, phase: 'dawn', ft: 0, fake: !!G.settings.endingFake, fakeDone: false, shownLines: 0, roadShown: false, overlayShown: false, btnShown: false };
    el.endingLines.innerHTML = '';
    el.endingRoadmap.classList.add('hidden');
    el.endingRoadmap.innerHTML = '';
    el.endingScreen.classList.add('hidden');
    el.flash.classList.remove('flash');
    G.fade.a = 1; G.fade.target = 0; G.fade.speed = 1.6;
    Audio.setBuzz(false); Audio.setHold(false); Audio.setHeart(false);
    Audio.setStage(0); Audio.setTension(0.12);
    buildEndingRoadmap();
  }

  function addEndingLine(idx) {
    var p = document.createElement('p');
    p.textContent = ENDING_LINES[idx];
    el.endingLines.appendChild(p);
  }

  function updateEnding(dt) {
    var e = G.ending;
    if (!e) return;
    e.t += dt;
    if (e.phase === 'dawn') {
      if (e.t >= 0.7 && !e.overlayShown) {
        e.overlayShown = true;
        el.endingScreen.classList.remove('hidden');
        G.fade.a = 0;
      }
      if (e.shownLines === 0 && e.t >= 0.9) { e.shownLines = 1; addEndingLine(0); }
      if (e.shownLines === 1 && e.t >= 2.0) { e.shownLines = 2; addEndingLine(1); }
      if (e.fake && !e.fakeDone && e.t >= 3.2) {
        e.fakeDone = true;
        e.phase = 'fake_pre'; e.ft = 0;
        Audio.silenceFor(0.3 + 0.95 + 0.4);
      } else if (!e.fake && e.shownLines === 2 && e.t >= 3.0) {
        e.shownLines = 3; addEndingLine(2);
      }
      if (!e.fake && !e.roadShown && e.t >= 3.6) { e.roadShown = true; el.endingRoadmap.classList.remove('hidden'); }
    } else if (e.phase === 'fake_pre') {
      e.ft += dt;
      if (e.ft >= 0.34) {
        e.phase = 'fake_flash'; e.ft = 0;
        triggerFlash();
        cssShake('shake-1');
        Audio.jumpscare('normal');
      }
    } else if (e.phase === 'fake_flash') {
      e.ft += dt;
      if (e.ft >= 0.10) { e.phase = 'fake_hold'; e.ft = 0; }
    } else if (e.phase === 'fake_hold') {
      e.ft += dt;
      if (e.ft >= 0.42) {
        e.phase = 'dawn'; e.ft = 0;
        removeShake();
        Audio.restoreAmbient();
        e.t = 4.0;
        e.shownLines = 3; addEndingLine(2);
        e.roadShown = true; el.endingRoadmap.classList.remove('hidden');
      }
    }
    if (!e.roadShown && e.phase === 'dawn' && e.fake && e.fakeDone && e.t >= 5.0) {
      e.roadShown = true; el.endingRoadmap.classList.remove('hidden');
    }
  }

  function renderEnding() {
    var e = G.ending;
    if (!e) return;
    if (e.phase === 'fake_pre') {
      var bgE = Assets.resolve('fx02_ending_dawn_shadow');
      drawCoverZoom(bgE.img, 1.06, 0.5, 0.5, 1.05);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.45 + 0.5 * Math.min(1, e.ft / 0.34)) + ')';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    if (e.phase === 'fake_flash' || e.phase === 'fake_hold') {
      var je = Assets.resolve('js01_school_girl_closeup');
      var dx = e.phase === 'fake_flash' ? 15 : Math.max(0, 15 * (1 - e.ft / 0.42));
      drawScareImageFrame(je, dx, 1.12, { jitter: 9, alpha: 0.82, red: true });
      return;
    }
    var da = Assets.resolve('fx02_ending_dawn_shadow');
    var z = 1.04 + Math.min(0.09, e.t * 0.012);
    drawCoverZoom(da.img, z, 0.5, 0.56, 1.04);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rad(ctx, W * 0.5, H * 0.40, 0, W * 0.75, [[0, 'rgba(255,190,130,0.12)'], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // 아주 옅은 손전등 스윕(탈출 직후 여운)
    var sw = 0.5 + Math.sin(G.time * 0.4) * 0.12;
    drawDarkness({ lx: sw, ly: 0.56, power: 0.75, dark: 0.55, amb: 0.55, radius: 0.8 });
  }

  /* =====================================================================
     렌더러 — 공통 드로잉
  ===================================================================== */
  function drawCoverZoom(img, z, fx, fy, over, dx, dy) {
    if (!img) return;
    var iw = img.naturalWidth || img.width || 540;
    var ih = img.naturalHeight || img.height || 960;
    var sc = Math.max(W / iw, H / ih) * (over || 1) * z;
    var dw = iw * sc, dh = ih * sc;
    var ox = W / 2 - fx * dw + (dx || 0);
    var oy = H / 2 - fy * dh + (dy || 0);
    if (dw >= W) ox = Math.min(0, Math.max(W - dw, ox)); else ox = (W - dw) / 2;
    if (dh >= H) oy = Math.min(0, Math.max(H - dh, oy)); else oy = (H - dh) / 2;
    ctx.drawImage(img, ox, oy, dw, dh);
  }

  function drawDarkness(o) {
    if (!lctx) return;
    var lc = lctx;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, W, H);
    var dark = o.dark === undefined ? 0.955 : o.dark;
    lc.fillStyle = 'rgba(2,3,5,' + dark + ')';
    lc.fillRect(0, 0, W, H);
    lc.globalCompositeOperation = 'destination-out';
    var lx = o.lx * W, ly = o.ly * H;
    var power = clamp(o.power === undefined ? 1 : o.power, 0, 1.2);
    var R = W * (o.radius || 0.60) * (0.72 + 0.28 * power);
    // 메인 원뿔 빛 (세로로 긴 타원)
    var g = lc.createRadialGradient(lx, ly, 0, lx, ly, R);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.22, 'rgba(0,0,0,0.97)');
    g.addColorStop(0.40, 'rgba(0,0,0,0.80)');
    g.addColorStop(0.58, 'rgba(0,0,0,0.42)');
    g.addColorStop(0.78, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.save();
    lc.translate(lx, ly); lc.scale(0.86, 1.30); lc.translate(-lx, -ly);
    lc.fillStyle = g;
    lc.beginPath(); lc.arc(lx, ly, R, 0, PI2); lc.fill();
    lc.restore();
    // 중심 핫스팟
    var g2 = lc.createRadialGradient(lx, ly, 0, lx, ly, R * 0.40);
    g2.addColorStop(0, 'rgba(0,0,0,0.92)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g2;
    lc.beginPath(); lc.arc(lx, ly, R * 0.40, 0, PI2); lc.fill();
    // 아주 약한 주변광(휴대폰 화면에서 방 구조 실루엣만 보이도록)
    var amb = (o.amb === undefined ? 0.18 : o.amb) * Math.min(1, power + 0.1);
    if (amb > 0.005) {
      var g3 = lc.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.62);
      g3.addColorStop(0, 'rgba(0,0,0,' + amb + ')');
      g3.addColorStop(0.7, 'rgba(0,0,0,' + (amb * 0.35) + ')');
      g3.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = g3;
      lc.fillRect(0, 0, W, H);
    }
    ctx.drawImage(lightCanvas, 0, 0);
    // 손전등 색온 (따뜻한 백열)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g4 = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 0.8);
    g4.addColorStop(0, 'rgba(255,228,178,' + (0.085 * power) + ')');
    g4.addColorStop(0.55, 'rgba(255,214,150,' + (0.032 * power) + ')');
    g4.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g4;
    ctx.fillRect(lx - R, ly - R * 1.5, R * 2, R * 3);
    ctx.restore();
  }

  function drawGrainCanvas() {
    if (!noiseTile) return;
    ctx.save();
    ctx.globalAlpha = G.scare ? 0.16 : (G.screen === 'ending' ? 0.05 : 0.075);
    ctx.globalCompositeOperation = 'lighter';
    var ox = Math.floor(Math.random() * 128), oy = Math.floor(Math.random() * 128);
    ctx.translate(-ox, -oy);
    ctx.fillStyle = ctx.createPattern(noiseTile, 'repeat');
    ctx.fillRect(0, 0, W + 128, H + 128);
    ctx.restore();
  }

  /* ------------------------------ 화면별 렌더 ------------------------------ */
  function renderTitleBg() {
    var e = Assets.resolve('bg01_school_hall_normal');
    var t = G.time;
    drawCoverZoom(e.img, 1.08 + Math.sin(t * 0.11) * 0.015, 0.5, 0.47, 1.03);
    var lx = 0.5 + Math.sin(t * 0.23) * 0.27;
    var ly = 0.47 + Math.sin(t * 0.17 + 1.1) * 0.10;
    drawDarkness({ lx: lx, ly: ly, power: 0.95, dark: 0.93, amb: 0.14, radius: 0.5 });
  }

  function renderIntroBg() {
    if (!G.stage) return;
    var e = Assets.resolve(G.stage.intro.bg);
    var ist = G.introState;
    var z = 1.04 + (ist ? Math.min(0.07, ist.t * 0.012) : 0);
    drawCoverZoom(e.img, z, 0.5, 0.5, 1.03);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 0, W, H);
  }

  function renderExplore() {
    var b = G.beat;
    if (!b) return;
    var entry = Assets.resolve(b.bg);
    var z = G.zoom.z, fx = G.zoom.fx, fy = G.zoom.fy;
    drawCoverZoom(entry.img, z, fx, fy, 1.035);

    // 이상현상 컷 블렌드
    var mix = 0, anomId = null;
    if (G.inspect.hs && G.inspect.hs.anomalyBg && !isUsed(G.inspect.hs)) {
      anomId = G.inspect.hs.anomalyBg;
      mix = G.inspect.mix;
    } else if (b.hotspots) {
      for (var i = 0; i < b.hotspots.length; i++) {
        var h = b.hotspots[i];
        if (h.anomalyBg && G.flags[peekKey(h)] && !isUsed(h)) { anomId = h.anomalyBg; mix = 0.55; break; }
      }
    }
    if (anomId && mix > 0.01) {
      var ae = Assets.resolve(anomId);
      ctx.save();
      ctx.globalAlpha = clamp(mix, 0, 1);
      drawCoverZoom(ae.img, z, fx, fy, 1.035);
      ctx.restore();
    }

    // 손전등 마스킹
    var L = G.light;
    var sway = Math.min(1, L.still * 0.25);
    var swx = Math.sin(G.time * 1.05) * 0.008 * sway;
    var swy = Math.cos(G.time * 0.8) * 0.006 * sway;
    drawDarkness({
      lx: clamp(L.x + swx, 0, 1), ly: clamp(L.y + swy, 0, 1),
      power: currentLightPower(), dark: 0.966, amb: 0.105, radius: 0.52
    });

    // 아주 희미한 안개/먼지 층
    var mistA = (G.zoom.z - 1) * 0.06;
    if (mistA > 0.005) {
      ctx.fillStyle = rad(ctx, fx * W, fy * H, 0, W * 0.8, [[0, 'rgba(170,185,175,' + mistA + ')'], [1, 'rgba(0,0,0,0)']]);
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTimingFigure(mg) {
    // 복도 끝에 서 있는 환자 — alert/진행도에 따라 서서히 가까워짐 (부드러운 컷아웃 + 얼굴 중심 앵커)
    var e = Assets.resolve(mg.beat.failScare);
    var cut = Assets.getCutout(e);
    var iw = cut.width, ih = cut.height;
    var k = 0.34 + mg.alert * 0.85 + mg.progress * 0.12;
    var base = Math.max(W / iw, H / ih) * k * 0.62;
    var dw = iw * base, dh = ih * base;
    var ox = W * 0.5 - 0.36 * dw;
    var oy = H * (0.40 + mg.progress * 0.08) - 0.42 * dh;
    ctx.save();
    ctx.globalAlpha = (mg.lightOn ? 0.88 : 0.12) * Math.min(1, k * 1.5);
    ctx.drawImage(cut, ox, oy, dw, dh);
    ctx.restore();
  }

  function renderMinigame() {
    var mg = G.mg;
    if (!mg) return;
    var b = mg.beat;
    var bg = Assets.resolve(b.bg);

    if (mg.type === 'timing') {
      var zz = 1.04 + clamp(mg.progress, 0, 1) * 0.07;
      drawCoverZoom(bg.img, zz, 0.5, 0.5, 1.03);
      drawTimingFigure(mg);
      if (mg.phase === 'run' && mg.lightOn) {
        // 비상등 초록 불빛이 복도를 물들임
        ctx.fillStyle = rad(ctx, W * 0.5, H * 0.38, 0, H * 0.72, [[0, 'rgba(70,230,140,0.24)'], [1, 'rgba(0,0,0,0)']]);
        ctx.fillRect(0, 0, W, H);
        drawDarkness({ lx: G.light.x, ly: G.light.y, power: 1, dark: 0.60, amb: 0.55, radius: 0.9 });
      } else if (mg.phase === 'run') {
        drawDarkness({ lx: G.light.x, ly: G.light.y, power: currentLightPower(), dark: 0.985, amb: 0.045, radius: 0.5 });
      } else {
        drawCoverZoom(bg.img, zz, 0.5, 0.5, 1.03);
        drawDarkness({ lx: G.light.x, ly: G.light.y, power: 1, dark: 0.62, amb: 0.5, radius: 0.9 });
      }
      if (mg.alert > 0.45) {
        ctx.fillStyle = rad(ctx, W * 0.5, H * 0.5, W * 0.2, H * 0.66, [[0, 'rgba(120,0,0,0)'], [1, 'rgba(110,0,0,' + (0.25 + 0.4 * mg.alert) + ')']]);
        ctx.fillRect(0, 0, W, H);
      }
      return;
    }

    if (mg.type === 'breath') {
      drawCoverZoom(bg.img, 1.06, 0.80, 0.46, 1.05);
      // 다가오는 형체 (문 너머)
      var waves = b.waves || [], wp = 0;
      for (var i = 0; i < waves.length; i++) {
        if (mg.t >= waves[i][0] && mg.t <= waves[i][1]) {
          wp = (mg.t - waves[i][0]) / Math.max(0.01, waves[i][1] - waves[i][0]);
          break;
        }
      }
      var prox = clamp(mg.alert * 0.55 + (mg.danger ? 0.45 * wp : 0), 0, 1);
      var fe = Assets.resolve(mg.beat.failScare);
      var fcut = Assets.getCutout(fe);
      var iw2 = fcut.width, ih2 = fcut.height;
      var fbase = Math.max(W / iw2, H / ih2) * (0.42 + prox * 1.05);
      var fw = iw2 * fbase, fh = ih2 * fbase;
      var fox = W * (0.64 + prox * 0.03) - 0.60 * fw;
      var foy = H * 0.42 - 0.42 * fh;
      ctx.save();
      ctx.globalAlpha = 0.14 + prox * 0.74;
      ctx.drawImage(fcut, fox, foy, fw, fh);
      ctx.restore();
      var flick = mg.holding ? 0.42 : 0.85;
      drawDarkness({
        lx: 0.82, ly: 0.46, power: flick * (0.92 + 0.08 * Math.sin(G.time * 9)),
        dark: 0.972, amb: 0.06 + prox * 0.05, radius: 0.44 - prox * 0.08
      });
      if (mg.danger) {
        ctx.fillStyle = rad(ctx, W * 0.5, H * 0.5, W * 0.22, H * 0.68, [[0, 'rgba(110,0,0,0)'], [1, 'rgba(90,0,0,' + (0.12 + 0.35 * mg.alert) + ')']]);
        ctx.fillRect(0, 0, W, H);
      }
      return;
    }

    // rush
    var kk = clamp(1 - mg.timeLeft / b.timeLimit, 0, 1);
    drawCoverZoom(bg.img, 1.03 + kk * 0.10, 0.49, 0.50, 1.03);
    var st = Assets.resolve(b.stalkerFar);
    var siw = st.img.naturalWidth || st.img.width || 540;
    var sih = st.img.naturalHeight || st.img.height || 960;
    var sbase = Math.max(W / siw, H / sih) * (0.60 + kk * 1.05);
    var dw = siw * sbase, dh = sih * sbase;
    var sox = W * 0.48 - 0.42 * dw;
    var soy = H * (0.44 + kk * 0.03) - 0.32 * dh;
    ctx.save();
    ctx.globalAlpha = clamp(0.34 + kk * 0.66, 0, 1);
    ctx.drawImage(st.img, sox, soy, dw, dh);
    ctx.restore();
    drawDarkness({ lx: G.light.x, ly: G.light.y, power: 1, dark: 0.952, amb: 0.22, radius: 0.62 });
    if (kk > 0.45) {
      ctx.fillStyle = rad(ctx, W * 0.5, H * 0.5, W * 0.24, H * 0.68, [[0, 'rgba(110,0,0,0)'], [1, 'rgba(100,0,0,' + (0.2 * (kk - 0.45) * 2 + mg.tapFlash * 2) + ')']]);
      ctx.fillRect(0, 0, W, H);
    }
    if (mg.tapFlash > 0) {
      ctx.fillStyle = 'rgba(255,240,220,' + (mg.tapFlash * 0.9) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#030507';
    ctx.fillRect(0, 0, W, H);
    var s = G.screen;
    if (s === 'title' || s === 'coming') renderTitleBg();
    else if (s === 'intro') renderIntroBg();
    else if (s === 'explore') renderExplore();
    else if (s === 'minigame') renderMinigame();
    else if (s === 'scare') renderScare();
    else if (s === 'ending') renderEnding();
    else if (s === 'gameover') { ctx.fillStyle = '#050607'; ctx.fillRect(0, 0, W, H); }
    drawGrainCanvas();
    if (G.fade.a > 0.003) {
      ctx.fillStyle = 'rgba(0,0,0,' + clamp(G.fade.a, 0, 1) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* =====================================================================
     메인 업데이트 / 루프
  ===================================================================== */
  function update(dt) {
    G.time += dt;
    if (G.paused) { return; }

    // 페이드
    G.fade.a += (G.fade.target - G.fade.a) * Math.min(1, dt * G.fade.speed * 3.2);
    if (G.fade.target === 0 && G.fade.a < 0.012) G.fade.a = 0;

    // 예약 전환
    if (G.pending) {
      G.pendingT -= dt;
      if (G.pendingT <= 0) {
        var fn = G.pending;
        G.pending = null;
        fn();
      }
    }

    if (G.toastT > 0) {
      G.toastT -= dt;
      if (G.toastT <= 0) el.toast.classList.remove('show');
    }

    if (G.screen === 'title' || G.screen === 'coming') { Audio.update(dt); return; }

    if (G.screen === 'explore' || G.screen === 'minigame' || G.screen === 'ending') G.playTime += dt;

    if (G.dialog) updateDialog(dt);

    if (G.scare) { updateScare(dt); Audio.update(dt); return; }

    if (G.screen === 'explore') {
      if (!G.dialog && !G.card) updateExplore(dt);
      else setPrompt('');
      updateAmbient(dt);
    } else if (G.screen === 'minigame') {
      updateMinigame(dt);
    } else if (G.screen === 'ending') {
      updateEnding(dt);
    } else if (G.screen === 'intro') {
      updateIntro(dt);
    }
    Audio.update(dt);
  }

  var lastTs = 0;
  function loop(ts) {
    var t = ts / 1000;
    if (!lastTs) lastTs = t;
    var dt = clamp(t - lastTs, 0.001, 0.05);
    lastTs = t;
    try {
      update(dt);
      render();
    } catch (e) {
      if (window.console && console.error) console.error('[horror] loop error', e);
    }
    window.requestAnimationFrame(loop);
  }

  /* =====================================================================
     일시정지
  ===================================================================== */
  function openPause() {
    if (G.screen !== 'explore' && G.screen !== 'minigame') return;
    if (G.scare) return;
    G.paused = true;
    G.ptr.down = false;
    if (G.mg) {
      if (G.mg.type === 'timing') G.mg.pressing = false;
      if (G.mg.type === 'breath' && G.mg.holding) { G.mg.holding = false; Audio.setHold(false); Audio.setHeart(false); }
      Audio.setBuzz(false);
    }
    var b = G.beat;
    setText(el.pauseInfo,
      G.stage.title + ' — ' + (b ? (b.location || '') : '') + '\n' +
      '플레이 시간 ' + fmtTime(G.playTime) + ' · 진행은 자동 저장됩니다.');
    el.pauseInfo.style.whiteSpace = 'pre-line';
    el.pauseOverlay.classList.remove('hidden');
  }
  function closePause() {
    G.paused = false;
    el.pauseOverlay.classList.add('hidden');
  }

  /* =====================================================================
     UI 바인딩
  ===================================================================== */
  function bindUi() {
    // 세그먼트 토글
    function bindSeg(seg, handler) {
      seg.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('.seg-btn') : null;
        if (!btn) return;
        handler(btn.getAttribute('data-v'));
      });
    }
    bindSeg(el.segIntensity, function (v) {
      G.settings.intensity = v === 'max' ? 'max' : 'normal';
      updateSettingsUi();
      saveSettings(); saveGame();
      Audio.unlock(); Audio.click();
    });
    bindSeg(el.segFake, function (v) {
      G.settings.endingFake = (v === 'on');
      updateSettingsUi();
      saveSettings(); saveGame();
      Audio.unlock(); Audio.click();
    });
    bindSeg(el.segSound, function (v) {
      G.settings.sound = (v === 'on');
      Audio.unlock();
      Audio.setEnabled(G.settings.sound);
      updateSettingsUi();
      updateHud();
      saveSettings(); saveGame();
    });

    // 타이틀
    el.btnContinue.addEventListener('click', function () {
      Audio.unlock();
      continueGame();
    });
    el.btnNew.addEventListener('click', function () {
      Audio.unlock();
      Audio.click();
      startStage(1, { flags: {}, clues: {}, clueOrder: [], playTime: 0 });
    });
    el.btnErase.addEventListener('click', function () {
      clearSave();
      updateTitleUi();
      toast('저장 기록을 삭제했습니다.');
    });

    // 로드맵 칩 (타이틀)
    el.roadmap.addEventListener('click', function (ev) {
      var chip = ev.target.closest ? ev.target.closest('.rm-chip') : null;
      if (!chip) return;
      var idx = parseInt(chip.getAttribute('data-idx'), 10);
      var st = SD.byIndex(idx);
      if (!st) return;
      Audio.unlock(); Audio.click();
      if (st.status === 'coming') openPreview(st);
      else toast(st.title + (loadSave() && loadSave().stageIdx === idx ? ' — "이어하기"로 이어서 플레이' : ' — "새로 시작"으로 진입 (1구역부터)'));
    });
    // 엔딩 로드맵 카드 → 확장 구역 예고 미리보기
    el.endingRoadmap.addEventListener('click', function (ev) {
      var card = ev.target.closest ? ev.target.closest('.rm-card') : null;
      if (!card) return;
      var st = SD.byIndex(parseInt(card.getAttribute('data-idx'), 10));
      if (st) openPreview(st);
    });

    // HUD 버튼
    el.btnSoundHud.addEventListener('click', function () {
      G.settings.sound = !G.settings.sound;
      Audio.unlock();
      Audio.setEnabled(G.settings.sound);
      updateSettingsUi();
      updateHud();
      saveSettings(); saveGame();
    });
    el.btnPause.addEventListener('click', function () { Audio.click(); openPause(); });

    // 일시정지
    el.btnResume.addEventListener('click', function () { Audio.click(); closePause(); });
    el.btnPauseTitle.addEventListener('click', function () { closePause(); saveGame(); goTitle(); });
    el.btnPauseRestart.addEventListener('click', function () { closePause(); Audio.click(); startStage(G.stageIdx, { flags: {}, clues: {}, clueOrder: [], playTime: G.playTime, noSnapshot: true }); });

    // 게임오버
    el.btnRetry.addEventListener('click', function () { Audio.unlock(); Audio.click(); retryCheckpoint(); });
    el.btnGoTitle.addEventListener('click', function () { Audio.click(); saveGame(); goTitle(); });

    // 엔딩
    el.btnEndingRestart.addEventListener('click', function () { Audio.unlock(); Audio.click(); startStage(1, { flags: {}, clues: {}, clueOrder: [], playTime: 0 }); });
    el.btnEndingTitle.addEventListener('click', function () { Audio.click(); goTitle(); });

    // 포인터
    el.stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // 백그라운드 전환 시 자동 일시정지
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && (G.screen === 'explore' || G.screen === 'minigame') && !G.paused) openPause();
    });

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });
  }

  function continueGame() {
    var sv = loadSave();
    if (!sv) { updateTitleUi(); return; }
    if (!loadSettings() && sv.settings) G.settings = mergeSettings(sv.settings);
    applySettings();
    startStage(sv.stageIdx, {
      beatId: sv.beatId, flags: sv.flags || {}, clues: sv.clues || {}, clueOrder: sv.clueOrder || [],
      playTime: sv.playTime || 0, resume: true, noSnapshot: true
    });
  }

  /* =====================================================================
     부트
  ===================================================================== */
  function boot() {
    cacheDom();
    ctx = el.canvas.getContext('2d');
    resize();
    makeNoiseTile();

    // 저장된 설정 복원 (설정 전용 키 우선, 없으면 세이브의 설정 사용)
    var sv = loadSave();
    var stSaved = loadSettings();
    if (stSaved) G.settings = mergeSettings(stSaved);
    else if (sv && sv.settings) G.settings = mergeSettings(sv.settings);
    Audio.enabled = G.settings.sound;

    buildRoadmap();
    bindUi();
    updateSettingsUi();
    updateTitleUi();
    updateAssetSummary();
    Assets._onChange = function () { updateAssetSummary(); };

    G.screen = 'title';
    G.fade.a = 1; G.fade.target = 0; G.fade.speed = 1.8;
    el.hud.classList.add('hidden');
    el.titleScreen.classList.remove('hidden');

    // 지연 로딩: 타이틀 배경 1장만 먼저 (현재/저장된 스테이지는 필요 시 로드)
    Assets.preload(['bg01_school_hall_normal'], { video: false });
    if (sv) {
      var st = SD.byIndex(sv.stageIdx);
      if (st) Assets.preload(Assets.collectStageIds(st), { video: false }).then(updateAssetSummary);
    }
    window.requestAnimationFrame(loop);
  }

  // 로컬 QA용 디버그 훅 (콘솔에서 구역 점프·에셋 상태 확인 — 배포 UI에는 노출되지 않음)
  HN.__debug = {
    assets: Assets, state: G, audio: Audio, stages: SD,
    startStage: startStage, enterBeat: enterBeat, showEnding: showEnding, startMinigame: startMinigame
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
