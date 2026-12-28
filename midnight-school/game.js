/* =====================================================================
   《자정의 폐교동》 v2.0 — DOORS 리부트 · game.js
   상태머신 · 1인칭 문 열기/전진 연출(walk-bob + door swing + dolly) ·
   핫스팟/독 입력 · 0ms 갑툭튀 · 뒤돌아보기(rearView) · HUD · 저장 · QA 훅.
   외부 URL·CDN·네트워크 요청 없음 — 에셋은 전부 로컬 상대경로(assets/).
   ===================================================================== */
(function (HG) {
  'use strict';

  var R = HG.ROOMS, ZONES = HG.ZONES, A = HG.Audio, E = HG.Entities, D = E.DEATHS;

  function $(id) { return document.getElementById(id); }
  function perf() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function pad3(n) { return ('00' + n).slice(-3); }
  function pad2(n) { return ('0' + n).slice(-2); }
  function fmtMs(ms) { ms = Math.max(0, ms || 0); var s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------------------------------------------------------------- 상수 */
  var LS_SAVE = 'hg2_doors_save_v1';
  var SCARE_MS = 1300;        // 갑툭튀 → 사망 원인 카드
  var STALK_MS = 780;         // 뒤돌아보기 미니 갑툭튀 길이(비살상)
  var REVEAL_MS = 560;        // SCREECH 격퇴 공개 길이
  var TURN_MS = 220;          // 뒤돌아보기 회전 시간 (끝나는 0ms 순간에 갑툭튀!)
  var DOOR_MS = 1080;         // 문 열기 + 전진 줌인 전체
  var OXY_DRAIN = 11;         // 숨는 동안 산소 %/s → 약 9.1초
  var OXY_REGEN = 34;
  var BATT_DRAIN = 1.5;       // 손전등 %/s → 약 67초
  var STALK_CHANCE = 0.3;     // 호기심 뒤돌아보기 미니 갑툭튀 확률
  var LOOK_COOLDOWN = 2600;   // 무사건 뒤돌아보기 후 재시도 쿨다운
  var STALK_COOLDOWN = 6000;

  /* ---------------------------------------------------------------- 상태 */
  var state = {
    screen: 'title',          // title | play | dead | ending
    door: 1, zone: 0, phase: 'idle',
    hidden: false, lightOn: false, battery: 100, coins: 0, keys: 0, talismans: 0,
    oxygen: 100, rear: false, dead: false, cause: null,
    searched: false, locked: false, unlocked: false, encounterDone: true, lastRattleAt: -9999,
    runStart: 0, deaths: 0, ended: false,
    bestDoor: 1, bestTimeMs: 0, everCleared: false, savedDoor: 1,
    view: null, forceLook: null, rearCooldownUntil: 0, heartBoostUntil: 0,
    rearEndAt: 0, lookBusy: false, scare: false
  };

  var HGq = HG.qa = {
    lastScare: null, events: [], log: function (ev, extra) {
      var o = { t: +perf().toFixed(1), ev: ev, door: state.door, phase: state.phase };
      if (extra) { for (var k in extra) { o[k] = extra[k]; } }
      HGq.events.push(o);
      if (HGq.events.length > 400) { HGq.events.shift(); }
    }
  };

  /* ---------------------------------------------------------------- 엘리먼트 */
  var stage, world, inner, bgA, bgB, toneEl, fxRushImg,
      eyesLayer, eyesArt, hotspots, hsDoor, hsHide, hsSearch, rearLayer, bgRear, rearFar,
      doorScene, dsImg, dsPlate,
      hideView, hideArt, seekPanel, seekDoors, seekTimerFill, chaseHud, chaseTimeFill, chasePips,
      hud, hudDoor, hudZone, hudBest, hudCoins, hudBattFill, btnSound, oxygen, oxyFill,
      goalHud, goalTxt, goalCur, goalOn, suggested,
      dock, btnLight, btnLook, btnHide, btnGo, toast, toastImg, toastK, toastV,
      scare, scareImg, scareR, scareC, deathCard, deathEmoji, deathTitle, deathTip, deathStats,
      btnRetry, btnToTitle, titleScreen, titleBest, btnStart, btnContinue, btnSoundTitle,
      endingScreen, esTime, esBest, esCoins, esDoor, btnAgain, btnEndTitle;

  /* 타이머 */
  var roomTimers = [];      // 방 단위 (enterRoom/transition 시 전부 해제)
  var deathTimer = null, toastTimer = null, litTimers = [];
  function rt(fn, ms) { var id = setTimeout(fn, ms); roomTimers.push(id); return id; }
  function clearRoomTimers() { for (var i = 0; i < roomTimers.length; i++) { clearTimeout(roomTimers[i]); } roomTimers = []; }

  /* ---------------------------------------------------------------- 러너 */
  var runner = new E.Runner({
    now: perf,
    isHidden: function () { return state.hidden; },
    onWarn: onWarn, onPass: onPass, onGap: onGap, onClear: onClear, onIdle: onIdle,
    onWhisper: onWhisper, onRepelled: onRepelled, onEyesStart: onEyesStart,
    onSeekStart: onSeekStart, onSeekChase: onSeekChase, onSeekSuccess: onSeekSuccess,
    onChaseProgress: onChaseProgress, onDeath: onDeath
  });

  /* ---------------------------------------------------------------- 드롭인 슬롯
     4종 신규 이미지(사물함 안 시야 · 돌진 잔상 · 붉은 눈 군집 · 닫힌 문 프레임)는
     assets/ 에 실제 파일이 있으면 자동 사용, 없으면 CSS/기존 에셋 폴백.
     (파일이 있으니 200 OK — 네트워크 fetch 미사용, Image naturalWidth 로 판별) */
  HG.Assets = { has: { locker: false, rushBlur: false, eyes: false, door: false } };
  function probeDropins() {
    ['locker', 'rushBlur', 'eyes', 'door'].forEach(function (k) {
      var d = HG.DROPIN[k];
      try {
        var im = new Image();
        im.onload = function () {
          if (im.naturalWidth > 4 && im.naturalHeight > 4) {
            HG.Assets.has[k] = true;
            document.body.classList.add(d.cls);
            if (k === 'eyes') { eyesArt.src = d.file; }
            if (k === 'locker') { hideArt.src = d.file; }
            if (k === 'door') { dsImg.src = d.file; }
            HGq.log('dropin', { slot: k, w: im.naturalWidth, h: im.naturalHeight });
          }
        };
        im.onerror = function () { /* 슬롯 파일 없음 → 폴백 유지 */ };
        im.src = d.file;
      } catch (e) {}
    });
  }

  /* ---------------------------------------------------------------- 부팅 */
  function init() {
    stage = $('stage'); world = $('world'); inner = $('world-inner'); bgA = $('bg-a'); bgB = $('bg-b');
    toneEl = $('tone');
    fxRushImg = $('fx-rush-img'); eyesLayer = $('eyes-layer'); eyesArt = $('eyes-art');
    hotspots = $('hotspots'); hsDoor = $('hs-door'); hsHide = $('hs-hide'); hsSearch = $('hs-search');
    rearLayer = $('rear-layer'); bgRear = $('bg-rear'); rearFar = $('rear-far');
    doorScene = $('door-scene'); dsImg = $('ds-img'); dsPlate = $('ds-plate');
    hideView = $('hide-view'); hideArt = $('hide-art');
    seekPanel = $('seek-panel'); seekDoors = [$('seek-0'), $('seek-1'), $('seek-2')];
    seekTimerFill = $('seek-timer-fill'); chaseHud = $('chase-hud'); chaseTimeFill = $('chase-time-fill'); chasePips = $('chase-pips');
    hud = $('hud'); hudDoor = $('hud-door'); hudZone = $('hud-zone'); hudBest = $('hud-best');
    hudCoins = $('hud-coins'); hudBattFill = $('hud-batt-fill'); btnSound = $('btn-sound');
    oxygen = $('oxygen'); oxyFill = $('oxygen-fill');
    goalHud = $('goalHud'); goalTxt = $('goal-txt'); goalCur = ''; goalOn = false; suggested = null;
    dock = $('dock');
    btnLight = $('btn-light'); btnLook = $('btn-look'); btnHide = $('btn-hide'); btnGo = $('btn-go');
    toast = $('toast'); toastImg = $('toast-img'); toastK = $('toast-k'); toastV = $('toast-v');
    scare = $('scare'); scareImg = $('scare-img'); scareR = $('scare-r'); scareC = $('scare-c');
    deathCard = $('death-card'); deathEmoji = $('death-emoji'); deathTitle = $('death-title'); deathTip = $('death-tip');
    deathStats = $('death-stats'); btnRetry = $('btn-retry'); btnToTitle = $('btn-to-title');
    titleScreen = $('title-screen'); titleBest = $('title-best'); btnStart = $('btn-start'); btnContinue = $('btn-continue');
    btnSoundTitle = $('btn-sound-title');
    endingScreen = $('ending-screen'); esTime = $('es-time'); esBest = $('es-best'); esCoins = $('es-coins'); esDoor = $('es-door');
    btnAgain = $('btn-again'); btnEndTitle = $('btn-end-title');

    loadSave();
    probeDropins();
    preloadRoom(1);

    /* 첫 제스처에서 오디오 잠금 해제 */
    window.addEventListener('pointerdown', function () { A.unlock(); }, { capture: true, passive: true });

    /* 독 버튼 — pointerdown 즉시 반응 (0ms) */
    bindTap(btnLight, function (t) { actLight(t); });
    bindTap(btnLook, function (t) { actLook(t); });
    bindTap(btnHide, function (t) { actHide(t); });
    bindTap(btnGo, function (t) { actDoor(t); });
    bindTap(hsDoor, function (t) { actDoor(t); });
    bindTap(hsHide, function (t) { actHide(t); });
    bindTap(hsSearch, function (t) { actSearch(t); });
    seekDoors.forEach(function (el, i) { bindTap(el, function (t) { seekChoose(i, t); }); });
    bindTap(eyesLayer, function (t) { if (state.screen === 'play' && !state.dead && state.phase === 'eyes') { die('EYES', { actionAt: t }); } });

    /* 타이틀 / 카드 / 엔딩 버튼 */
    btnStart.addEventListener('click', function () { A.unlock(); startRun(1); });
    btnContinue.addEventListener('click', function () { A.unlock(); startRun(state.savedDoor || 1); });
    btnRetry.addEventListener('click', function () { retry(); });
    btnToTitle.addEventListener('click', function () { showTitle(); });
    btnAgain.addEventListener('click', function () { startRun(1); });
    btnEndTitle.addEventListener('click', function () { showTitle(); });
    btnSoundTitle.addEventListener('click', function () { toggleMute(); });
    btnSound.addEventListener('click', function () { toggleMute(); });

    /* 스와이프 다운 = 뒤돌아보기 */
    bindSwipe();

    /* 포인터 시차 패럴랙스 */
    stage.addEventListener('pointermove', function (ev) {
      var r = stage.getBoundingClientRect();
      var nx = (ev.clientX - r.left) / r.width - 0.5, ny = (ev.clientY - r.top) / r.height - 0.5;
      world.style.setProperty('--px', (nx * -14).toFixed(1) + 'px');
      world.style.setProperty('--py', (ny * -10).toFixed(1) + 'px');
    }, { passive: true });

    window.addEventListener('resize', function () { updateGoalUi(true); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && state.screen === 'play' && !state.dead) { /* 타이머는 러너가 관리 */ } });

    refreshSoundUi();
    showTitle();
    requestAnimationFrame(tick);
  }

  function bindTap(el, fn) {
    el.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      A.unlock();
      fn(perf());
    }, { passive: false });
  }

  /* ---------------------------------------------------------------- 스와이프 다운 → 뒤돌아보기 */
  function bindSwipe() {
    var sx = 0, sy = 0, tracking = false;
    $('viewport').addEventListener('pointerdown', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.hotspot')) { tracking = false; return; }
      tracking = true; sx = ev.clientX; sy = ev.clientY;
    }, { passive: true });
    $('viewport').addEventListener('pointermove', function (ev) {
      if (!tracking) return;
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (dy > 64 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        tracking = false;
        actLook(perf());
      }
    }, { passive: true });
    $('viewport').addEventListener('pointerup', function () { tracking = false; }, { passive: true });
    $('viewport').addEventListener('pointercancel', function () { tracking = false; }, { passive: true });
  }

  /* ---------------------------------------------------------------- 저장 */
  function loadSave() {
    try {
      var s = JSON.parse(window.localStorage.getItem(LS_SAVE) || 'null') || {};
      state.bestDoor = Math.max(1, s.bestDoor || 1);
      state.bestTimeMs = s.bestTimeMs || 0;
      state.savedDoor = Math.min(30, Math.max(1, s.door || 1));
      state.everCleared = !!s.cleared;
    } catch (e) {}
  }
  function saveRun() {
    try {
      window.localStorage.setItem(LS_SAVE, JSON.stringify({
        bestDoor: state.bestDoor, bestTimeMs: state.bestTimeMs, door: state.door,
        coins: state.coins, cleared: state.everCleared
      }));
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- 프리로드 */
  function preloadRoom(n) {
    if (n < 1 || n > 30) { return; }
    var r = R[n];
    try { var a = new Image(); a.src = 'assets/' + r.bg; } catch (e) {}
    if (r.entity) {
      try { var b = new Image(); b.src = 'assets/' + E.faceFor(r.entity.type === 'AMBUSH' ? 'AMBUSH' : r.entity.type, n); } catch (e2) {}
      if (r.entity.type === 'AMBUSH' || r.entity.type === 'RUSH') { try { var c = new Image(); c.src = 'assets/' + E.passFaceFor(r.entity.type, n); } catch (e3) {} }
    }
    try { var d = new Image(); d.src = 'assets/' + E.faceFor('RUSH', n); } catch (e4) {}
    try { var f = new Image(); f.src = 'assets/' + E.faceFor('STALK', n); } catch (e5) {}
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function showTitle() {
    state.screen = 'title';
    state.dead = false; state.rear = false;
    clearRoomTimers(); runner.clear(); cancelDeathTimer();
    hideScare();
    deathCard.classList.remove('on'); endingScreen.classList.remove('on');
    stage.classList.remove('flicker', 'passing', 'whisper', 'eyes', 'hidden-view', 'door-opening', 'in-hide', 'rear', 'scare-on', 'light-on');
    rearLayer.classList.remove('on');
    doorScene.classList.remove('on');
    seekPanel.classList.remove('on'); chaseHud.classList.remove('on'); oxygen.classList.remove('on');
    clearEyes(); stage.classList.remove('eyes');
    titleScreen.classList.add('on');
    stage.dataset.screen = 'title';
    bgA.src = 'assets/' + HG.TITLE_BG;
    titleBest.textContent = state.everCleared || state.bestDoor > 1
      ? 'BEST DOOR ' + pad3(state.bestDoor) + (state.bestTimeMs ? ' · 클리어 ' + fmtMs(state.bestTimeMs) : '')
      : 'BEST DOOR —';
    if (state.savedDoor > 1 && !(state.everCleared && state.savedDoor >= HG.TOTAL_DOORS)) {
      btnContinue.classList.remove('hidden');
      btnContinue.textContent = '이어하기 · DOOR ' + pad3(state.savedDoor);
    } else {
      btnContinue.classList.add('hidden');
    }
    A.stopAmbient(0.1); A.eyesStop(); A.heartStop();
    A.setMuted(A.isMuted());
    updateGoalUi();
  }

  /* ---------------------------------------------------------------- 런 시작 */
  function startRun(door) {
    clearRoomTimers(); cancelDeathTimer();
    hideScare(); deathCard.classList.remove('on'); titleScreen.classList.remove('on'); endingScreen.classList.remove('on');
    state.coins = 0; state.battery = 100; state.keys = 0; state.talismans = 0;
    state.deaths = 0; state.ended = false; state.dead = false; state.cause = null;
    state.lightOn = false; state.hidden = false; state.rear = false; state.oxygen = 100;
    state.runStart = perf();
    state.screen = 'play';
    stage.dataset.screen = 'play';
    HGq.events.length = 0;
    HGq.log('start', { door: door });
    enterRoom(clamp(door, 1, 30), { fresh: true });
  }

  function retry() {
    cancelDeathTimer(); hideScare();
    deathCard.classList.remove('on');
    state.dead = false; state.cause = null; state.screen = 'play';
    stage.dataset.screen = 'play';
    HGq.log('retry', { door: state.door });
    enterRoom(state.door, { retry: true });
  }
  /* ---------------------------------------------------------------- 방 입장 */
  function enterRoom(n, opts) {
    opts = opts || {};
    if (n > HG.TOTAL_DOORS) { ending(); return; }
    clearRoomTimers(); runner.clear();
    var room = R[n];
    state.door = n; state.zone = room.zone;
    state.phase = 'idle'; state.hidden = false; state.rear = false; state.lookBusy = false;
    state.oxygen = 100; state.dead = false; state.cause = null; state.searched = false;
    state.locked = !!room.locked; state.unlocked = !room.locked; state.scare = false;
    state.encounterDone = !room.entity;   /* 엔티티가 있는 방은 조우가 끝나기 전엔 문이 열리지 않는다(스킵 방지) */
    state.rearCooldownUntil = perf() + 900;
    if (state.bestDoor < n - 1) { state.bestDoor = n - 1; }

    stage.classList.remove('flicker', 'passing', 'whisper', 'eyes', 'hidden-view', 'door-opening', 'in-hide', 'rear', 'scare-on', 'light-on');
    rearLayer.classList.remove('on'); doorScene.classList.remove('on'); seekPanel.classList.remove('on'); chaseHud.classList.remove('on');
    oxygen.classList.remove('on'); hideScare(); clearEyes();
    btnLook.classList.remove('urgent'); btnHide.classList.remove('urgent');
    btnHide.querySelector('.db-txt').textContent = '숨기';
    btnHide.querySelector('.db-ico').textContent = '🗄';

    /* 2.5D 뷰 (줌·오프셋·반전) + 조명 색온도 */
    state.view = fitView(room);
    applyView(room, state.view);
    /* 배경 크로스페이드 */
    swapBg('assets/' + room.bg, !!(opts.fromDoor || opts.retry));

    /* 핫스팟 배치 — 투명 히트영역 + 알약형 다이이제틱 마커 (🚪 001 · 🔒 잠김 · 🗄 사물함 · 🔍 서랍/🔑 열쇠) */
    placeHotspot(hsDoor, room.door); placeHotspot(hsHide, room.hide); placeHotspot(hsSearch, room.search);
    hsSearch.classList.remove('done', 'hint');
    hsDoor.classList.toggle('locked', !!room.locked);
    markerSet(hsDoor, room.locked ? '🔒' : '🚪', room.locked ? '잠김' : pad3(n));
    if (room.locked) { markerSet(hsSearch, '🔑', '열쇠'); hsSearch.classList.add('hint'); }
    else { markerSet(hsSearch, '🔍', '서랍'); }
    markerSet(hsHide, '🗄', '사물함');
    dsPlate.textContent = pad3(n);

    /* 걷기(walk-bob) 입장 연출 */
    world.style.setProperty('--fo', (room.door.x + room.door.w / 2) + '% ' + (room.door.y + room.door.h / 2) + '%');
    retrigger(world, 'enter');
    hsDoor.classList.add('lit'); later(function () { hsDoor.classList.remove('lit'); }, 1700);
    A.step(false); rt(function () { A.step(true); }, 250); rt(function () { A.step(false); }, 520);
    rt(function () { world.classList.remove('enter'); }, 860);

    /* HUD · 사운드 */
    updateHud(); updateLightUi();
    A.ambient(ZONES[room.zone].amb);
    preloadRoom(n + 1); preloadRoom(n + 2);

    /* v2.1 상단 목표 배지 — 방 입장 즉시 갱신. 첫 DOOR 001 은 배지가 가장 먼저 눈에 들어오게 인트로 강조 */
    goalCur = '';
    updateGoalUi(true);
    if (n === 1 && opts.fresh) { retrigger(goalHud, 'intro'); }

    saveRun();
    HGq.log('enter', { zone: room.zone, bg: room.bg, view: state.view, entity: room.entity ? room.entity.type : null });

    /* 엔티티 타임라인 시작 (입장 연출이 끝날 무렵) */
    rt(function () { if (state.screen === 'play' && !state.dead && state.door === n) { runner.start(room); } }, 260);
  }

  /* ---------------------------------------------------------------- 2.5D 뷰 fit */
  function fitView(room) {
    var v = room.view || { z: 1, x: 0, y: 0, flip: false };
    var z = clamp(v.z, 1, 1.35), flip = !!v.flip;
    var rects = [room.door, room.hide, room.search];
    var cs = rects.map(function (r, i) {
      var cx = r.x + r.w / 2; if (flip) { cx = 100 - cx; }
      return { x: cx, y: r.y + r.h / 2, isDoor: i === 0 };
    });
    function bounds(zz) {
      var loX = -1e9, hiX = 1e9, loY = -1e9, hiY = 1e9;
      cs.forEach(function (c) {
        var xb = c.isDoor ? [16, 84] : [10, 90];     /* 문은 번호판까지 다 보이게 조금 더 안쪽으로 */
        var sx = 50 + (c.x - 50) * zz, sy = 50 + (c.y - 50) * zz;
        loX = Math.max(loX, xb[0] - sx); hiX = Math.min(hiX, xb[1] - sx);
        loY = Math.max(loY, 19 - sy); hiY = Math.min(hiY, 74 - sy);
      });
      return { loX: loX, hiX: hiX, loY: loY, hiY: hiY };
    }
    var b = bounds(z), guard = 0;
    while (z > 1.0001 && (b.loX > b.hiX || b.loY > b.hiY) && guard++ < 20) {
      z = Math.max(1, Math.round((z - 0.03) * 100) / 100);
      b = bounds(z);
    }
    var x = (b.loX <= b.hiX) ? clamp(v.x, b.loX, b.hiX) : 0;
    var y = (b.loY <= b.hiY) ? clamp(v.y, b.loY, b.hiY) : 0;
    return { z: +z.toFixed(2), x: +x.toFixed(1), y: +y.toFixed(1), flip: flip, requested: { z: v.z, x: v.x, y: v.y, flip: !!v.flip } };
  }

  function applyView(room, view) {
    inner.style.transform = 'translate(' + view.x + '%,' + view.y + '%) scale(' + view.z + ') scaleX(' + (view.flip ? -1 : 1) + ')';
    inner.style.setProperty('--vx', String(view.x));
    inner.style.setProperty('--vy', String(view.y));
    inner.style.setProperty('--vz', String(view.z));
    inner.style.setProperty('--vf', view.flip ? '-1' : '1');
    inner.classList.toggle('flip', !!view.flip);
    world.className = 'world tone-' + (room.tone || 'none');
  }

  function swapBg(src, crossfade) {
    if (crossfade && bgA.src && bgA.getAttribute('src')) {
      bgB.src = bgA.getAttribute('src');
      bgB.style.transition = 'none';
      bgB.style.opacity = '1';
      /* force reflow */
      void bgB.offsetWidth;
      bgB.style.transition = 'opacity .55s ease';
      bgB.style.opacity = '0';
    } else {
      bgB.style.transition = 'none'; bgB.style.opacity = '0';
    }
    bgA.src = src;
  }

  function placeHotspot(el, r) {
    el.style.left = r.x + '%'; el.style.top = r.y + '%'; el.style.width = r.w + '%'; el.style.height = r.h + '%';
  }
  /* 알약형 마커 글자/아이콘 교체 (문 번호·잠김·열쇠 등) */
  function markerSet(hs, ico, txt) {
    var i = hs.querySelector('.mk-ico'), t = hs.querySelector('.mk-txt');
    if (i) { i.textContent = ico; }
    if (t) { t.textContent = txt; }
  }

  /* ---------------------------------------------------------------- v2.1 목표 HUD · 추천 버튼 */
  /* 지금 상황에서 "무엇을 해야 하는지" 한 줄만 — 스포 없이 행동만 안내 */
  function goalInfo() {
    if (state.screen !== 'play' || state.dead) { return null; }
    var ph = state.phase, room = R[state.door], n = state.door;
    if (ph === 'transition') { return null; }
    if (ph === 'warning') {
      if (state.hidden) { return { text: '🫁 숨 참고 대기 — 곧 지나갑니다!', suggest: null, danger: true }; }
      return { text: '⚠ 불 깜빡인다! 지금 [숨기]!', suggest: 'btn-hide', danger: true, hideUrgent: true };
    }
    if (ph === 'passing') { return { text: '🫁 숨 참고 대기 — 지나가는 중…', suggest: null, danger: true }; }
    if (ph === 'gap') {
      var next = (runner.cur && runner.cur.passIndex) ? runner.cur.passIndex + 1 : 2;
      return { text: '🫁 숨 참고 대기 — ' + next + '차 돌진 주의!', suggest: state.hidden ? null : 'btn-hide', danger: true, hideUrgent: !state.hidden };
    }
    if (ph === 'whisper') { return { text: '👂 등 뒤에서 "psst!" — [뒤돌아보기]!', suggest: 'btn-look', danger: true }; }
    if (ph === 'eyes') {
      if (state.hidden) { return { text: '🫁 숨는 중 — [나오기]로 나와 다음 방으로', suggest: 'btn-hide', danger: false }; }
      return { text: '👁 시선 회피! [손전등 끄기] 후 문 열기', suggest: 'btn-go', danger: false };
    }
    if (ph === 'seek') { return { text: '🏃 현재 번호(' + pad3(n) + ')의 진짜 문을 누르세요!', suggest: null, danger: true }; }
    if (ph === 'chase') { return { text: '🏃 전진 연타로 달려라!', suggest: 'btn-go', danger: true }; }
    /* idle · clear */
    if (state.hidden) {
      return { text: (ph === 'clear' ? '🫁 안전! ' : '🫁 숨는 중 — ') + '[나오기]로 나와 다음 방으로', suggest: 'btn-hide', danger: false };
    }
    if (room && room.locked && !state.unlocked) { return { text: '🔒 문이 잠겼어요 — 서랍에서 열쇠 찾기', suggest: null, danger: false }; }
    if (room && room.locked && state.unlocked) { return { text: '🔑 열쇠 획득! 잠긴 문을 여세요', suggest: 'btn-go', danger: false }; }
    return { text: '🚪 문을 열어 다음 방으로', suggest: 'btn-go', danger: false };
  }
  function applySuggest(id) {
    id = id || null;
    if (id === suggested) { return; }
    suggested = id;
    var btns = [btnLight, btnLook, btnHide, btnGo];
    for (var i = 0; i < btns.length; i++) {
      if (btns[i]) { btns[i].classList.toggle('is-suggested', !!id && btns[i].id === id); }
    }
  }
  function updateGoalUi(force) {
    if (!goalHud) { return; }
    var g = goalInfo();
    if (!g) {
      if (goalOn) { goalHud.classList.remove('on', 'danger', 'intro'); goalOn = false; }
      goalCur = '';
      applySuggest(null);
      if (btnHide) { btnHide.classList.remove('urgent'); }
      return;
    }
    if (!goalOn) { goalHud.classList.add('on'); goalOn = true; }
    if (goalCur !== g.text) {
      goalCur = g.text; goalTxt.textContent = g.text;
      if (force !== 'noflash') { retrigger(goalHud, 'flash'); }
    }
    goalHud.classList.toggle('danger', !!g.danger);
    applySuggest(state.rear ? null : g.suggest);
    /* 숨기 버튼 빨간 긴급 펄스는 "아직 안 숨었을 때"만 — 숨은 뒤 나오기 버튼이 빨갛게 부풀지 않도록 */
    if (btnHide) { btnHide.classList.toggle('urgent', !!g.hideUrgent); }
  }

  /* ---------------------------------------------------------------- HUD */
  function updateHud() {
    var room = R[state.door];
    hudDoor.textContent = pad3(state.door);
    hudZone.textContent = room ? ZONES[room.zone].name : '';
    hudBest.textContent = 'BEST ' + pad3(state.bestDoor);
    hudCoins.textContent = state.coins;
    hudBattFill.style.width = clamp(state.battery, 0, 100) + '%';
    hudBattFill.parentNode.classList.toggle('low', state.battery < 22);
  }
  function updateLightUi() {
    stage.classList.toggle('light-on', !!state.lightOn);
    btnLight.classList.toggle('is-on', !!state.lightOn);
    btnLight.classList.toggle('is-off', !state.lightOn);
  }
  function refreshSoundUi() {
    var m = A.isMuted();
    btnSound.textContent = m ? '🔇' : '🔊';
    btnSoundTitle.textContent = m ? 'OFF' : 'ON';
    btnSoundTitle.classList.toggle('off', m);
  }
  function toggleMute() {
    A.setMuted(!A.isMuted());
    refreshSoundUi();
    if (!A.isMuted() && state.screen === 'play') {
      var room = R[state.door];
      A.ambient(ZONES[room.zone].amb);
      if (state.phase === 'eyes') { A.eyesStart(); }
    }
  }

  /* ---------------------------------------------------------------- 토스트 */
  function showToast(icon, text, img) {
    toastK.textContent = icon; toastV.textContent = text;
    if (img) { toastImg.src = 'assets/' + img; toastImg.style.display = 'block'; } else { toastImg.style.display = 'none'; }
    toast.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 1700);
  }

  function later(fn, ms) { var id = setTimeout(fn, ms); litTimers.push(id); return id; }

  /* CSS 애니메이션 재시작 */
  function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function flashLit(el) { el.classList.add('lit'); later(function () { el.classList.remove('lit'); }, 1400); }

  /* ================================================================ 행동 */
  function onDeath(cause, meta) {
    die(cause, { deadlineAt: meta && meta.deadlineAt });
  }

  function actDoor(t) {
    if (state.screen !== 'play' || state.dead) return;
    if (state.phase === 'transition') return;
    if (state.phase === 'chase') { chaseTap(t); return; }
    if (state.phase === 'seek') return;
    if (state.hidden) return;
    if (state.rear) return;
    if (E.isPanicDanger(state.phase)) { die(state.phase === 'whisper' ? 'SCREECH' : runner.cur.type, { actionAt: t }); return; }
    if (state.phase === 'eyes') { openDoor(t); return; }
    openDoor(t);
  }

  function openDoor(t) {
    var room = R[state.door];
    if (!state.encounterDone) {
      /* 아직 이 방의 조우가 시작/종료되지 않음 — 문이 안 열린다 (엔티티 스킵 방지) */
      if (t - state.lastRattleAt > 260) { state.lastRattleAt = t; A.doorLocked(); }
      retrigger(hsDoor, 'deny'); later(function () { hsDoor.classList.remove('deny'); }, 420);
      HGq.log('doorHeld');
      return;
    }
    if (state.locked && !state.unlocked) {
      A.doorLocked();
      retrigger(hsDoor, 'deny'); later(function () { hsDoor.classList.remove('deny'); }, 420);
      HQlog('locked');
      return;
    }
    beginTransition();
  }
  function HQlog(ev) { HGq.log(ev); }

  function beginTransition() {
    state.phase = 'transition';
    clearRoomTimers(); runner.clear();
    updateGoalUi();
    stage.classList.remove('whisper'); btnLook.classList.remove('urgent');
    seekPanel.classList.remove('on'); chaseHud.classList.remove('on'); A.seekStop();
    A.doorCreak();
    var nextN = state.door + 1;
    HGq.log('door', { next: nextN });
    if (HG.Assets.has.door) {
      /* 실사 닫힌 문 프레임(door_closed_frame.webp) + 동적 번호판 → 3D 스윙 → 어둠으로 돌진 */
      dsPlate.textContent = pad3(state.door);
      doorScene.classList.remove('on');
      void doorScene.offsetWidth;
      doorScene.classList.add('on');
      stage.classList.add('door-opening');
      rt(function () { A.doorSwing(); A.step(false); }, 240);
      rt(function () { A.step(true); }, 610);
      rt(function () {
        stage.classList.remove('door-opening');
        doorScene.classList.remove('on');
        if (nextN > HG.TOTAL_DOORS) { ending(); } else { enterRoom(nextN, { fromDoor: true }); }
      }, DOOR_MS);
      return;
    }
    /* 폴백(아트 미입고 시): CSS 문짝 + 도어 리그 스윙 + dolly */
    retrigger(stage, 'door-opening');
    rt(function () { A.doorSwing(); A.step(false); }, 240);
    rt(function () { A.step(true); }, 610);
    rt(function () {
      stage.classList.remove('door-opening');
      if (nextN > HG.TOTAL_DOORS) { ending(); } else { enterRoom(nextN, { fromDoor: true }); }
    }, DOOR_MS);
  }

  function actHide(t) {
    if (state.screen !== 'play' || state.dead) return;
    if (state.phase === 'transition' || state.phase === 'seek' || state.phase === 'chase') return;
    if (state.rear) { endRear(true); return; }
    if (state.hidden) { exitHide(t); return; }
    enterHide(t);
  }

  function enterHide(t) {
    if (state.hidden) return;
    state.hidden = true;
    stage.classList.add('hidden-view', 'in-hide');
    oxygen.classList.add('on');
    btnHide.querySelector('.db-txt').textContent = '나오기';
    btnHide.querySelector('.db-ico').textContent = '↩';
    A.lockerIn();
    updateGoalUi();
    HGq.log('hide', { phase: state.phase });
  }

  function exitHide(t) {
    if (!state.hidden) return;
    var cur = runner.cur;
    if (cur && E.isHideDanger(cur.phase)) {
      var cause = cur.type === 'AMBUSH' ? 'AMBUSH_EARLY' : 'RUSH_EARLY';
      die(cause, { actionAt: t });
      return;
    }
    state.hidden = false;
    stage.classList.remove('hidden-view', 'in-hide');
    oxygen.classList.remove('on');
    btnHide.querySelector('.db-txt').textContent = '숨기';
    btnHide.querySelector('.db-ico').textContent = '🗄';
    A.lockerOut();
    updateGoalUi();
    HGq.log('unhide', { phase: state.phase });
  }

  function actLight(t) {
    if (state.screen !== 'play' || state.dead) return;
    if (state.phase === 'transition' || state.phase === 'seek' || state.phase === 'chase') return;
    if (E.isPanicDanger(state.phase)) { die(state.phase === 'whisper' ? 'SCREECH' : runner.cur.type, { actionAt: t }); return; }
    if (state.phase === 'eyes') {
      if (state.battery > 0) { die('EYES', { actionAt: t }); return; }
      A.flash(false); return;
    }
    if (!state.lightOn && state.battery <= 0) { A.flash(false); return; }
    state.lightOn = !state.lightOn;
    A.flash(state.lightOn);
    updateLightUi();
    HGq.log(state.lightOn ? 'lightOn' : 'lightOff', { battery: +state.battery.toFixed(0) });
  }

  function actSearch(t) {
    if (state.screen !== 'play' || state.dead) return;
    if (state.hidden || state.rear) return;
    if (state.phase === 'transition' || state.phase === 'seek' || state.phase === 'chase') return;
    if (E.isPanicDanger(state.phase)) { die(state.phase === 'whisper' ? 'SCREECH' : runner.cur.type, { actionAt: t }); return; }
    if (state.searched) { A.searchRustle(); flashLit(hsSearch); return; }
    state.searched = true; hsSearch.classList.add('done'); hsSearch.classList.remove('hint');
    A.searchRustle();
    giveLoot(R[state.door].loot);
    HGq.log('search', { kind: R[state.door].loot.kind });
  }

  function giveLoot(loot) {
    if (!loot) return;
    if (loot.kind === 'coins') { state.coins += (loot.amount || 10); showToast('🪙', '+' + (loot.amount || 10) + ' 코인', null); later(function () { A.pickCoin(); }, 120); }
    else if (loot.kind === 'battery') { state.battery = Math.min(100, state.battery + (loot.amount || 40)); showToast('🔦', '배터리 +' + (loot.amount || 40) + '%', null); A.pickBattery(); }
    else if (loot.kind === 'key') {
      state.keys++; state.unlocked = true; hsDoor.classList.remove('locked');
      markerSet(hsDoor, '🚪', pad3(state.door));
      hsSearch.classList.remove('hint');
      showToast('🔑', '열쇠 획득 — 잠긴 문이 열린다', 'prop02_rusty_key.webp'); A.pickKey();
    }
    else if (loot.kind === 'talisman') { state.talismans++; showToast('🧿', '부적 획득 — 죽음을 한 번 막아준다', 'prop04_talisman_note.webp'); A.pickTalisman(); }
    updateHud();
  }

  /* ================================================================ 뒤돌아보기 (rearView) */
  function actLook(t) {
    if (state.screen !== 'play' || state.dead) return;
    if (state.phase === 'transition' || state.phase === 'seek' || state.phase === 'chase') return;
    if (state.hidden) return;
    if (state.rear) { endRear(true); return; }
    if (state.phase === 'warning' || state.phase === 'passing' || state.phase === 'gap') { die(runner.cur.type, { actionAt: t }); return; }
    if (state.phase === 'eyes') { die('EYES', { actionAt: t }); return; }
    if (state.phase === 'whisper') {
      var ok = runner.repel();
      if (ok) { startRear('repel', t); }
      return;
    }
    if (t < state.rearCooldownUntil) { startRear('empty', t); return; }
    startRear('roll', t);
  }

  function rollLookback() {
    if (state.forceLook === true) return true;
    if (state.forceLook === false) return false;
    return Math.random() < STALK_CHANCE;
  }

  /* startRear(mode): mode = 'repel' | 'roll' | 'empty' */
  function startRear(mode, t) {
    state.rear = true; state.lookBusy = true; state.rearEndAt = 0;
    var prev = R[Math.max(1, state.door - 1)];
    var cur = R[state.door];
    /* 지나온 방 = 직전 방 배경 (1번 문이면 현재 방을 반전) */
    var rbg = (state.door > 1 ? prev.bg : cur.bg);
    bgRear.src = 'assets/' + rbg;
    bgRear.style.transform = 'scaleX(-1) scale(1.22)';
    rearFar.style.display = 'none';
    rearLayer.classList.remove('on');
    void rearLayer.offsetWidth;
    rearLayer.classList.add('on', 'turning');
    stage.classList.add('rear');
    retrigger(rearLayer, 'turning');
    A.turn();

    var outcome = (mode === 'roll') ? (rollLookback() ? 'scare' : 'empty') : mode;
    var at = t;
    if (mode === 'roll') { state.rearCooldownUntil = perf() + (outcome === 'scare' ? STALK_COOLDOWN : LOOK_COOLDOWN); }

    /* 회전이 끝나는 0ms 순간에 결과 발동 */
    var turnTimer = setTimeout(function () {
      state.lookBusy = false;
      rearLayer.classList.remove('turning');
      onRearFacing(outcome, at);
    }, TURN_MS);
    roomTimers.push(turnTimer);
    HGq.log('look', { mode: mode, outcome: outcome, door: state.door });
  }

  function onRearFacing(outcome, at) {
    if (state.screen !== 'play' || state.dead || !state.rear) return;
    if (outcome === 'scare') {
      /* 뒤에서 따라오던 귀신이 코앞에 — 비살상 미니 갑툭튀 + 심박 급상승 */
      var face = E.faceFor('STALK', state.door);
      var shownAt = perf();
      applyScare(face, 'STALK', true, false);
      A.jumpscare('STALK');
      HGq.lastScare = {
        kind: 'STALK', cause: 'STALK', lethal: false, door: state.door, face: face,
        triggerAt: +shownAt.toFixed(2), showAt: +shownAt.toFixed(2), deltaMs: 0, preDelayMs: 0,
        domSync: true, syncStack: true, firstFrameMs: null, actionAt: +at.toFixed(2)
      };
      frameProbe(shownAt);
      HGq.log('stalk', { face: face });
      state.heartBoostUntil = perf() + 4200;
      state.rearEndAt = perf() + STALK_MS + 420;
      var tt = setTimeout(function () { hideScare(); }, STALK_MS);
      roomTimers.push(tt);
      return;
    }
    if (outcome === 'repel') {
      /* SCREECH 정면 0ms 기습 격퇴 */
      var f2 = E.faceFor('SCREECH', state.door);
      var st2 = perf();
      applyScare(f2, 'SCREECH', true, true);
      A.repel();
      HGq.lastScare = {
        kind: 'SCREECH_REPEL', cause: 'SCREECH_REPEL', lethal: false, door: state.door, face: f2,
        triggerAt: +st2.toFixed(2), showAt: +st2.toFixed(2), deltaMs: 0, preDelayMs: 0,
        domSync: true, syncStack: true, firstFrameMs: null, actionAt: +at.toFixed(2)
      };
      frameProbe(st2);
      HGq.log('repel', { face: f2 });
      var t2 = setTimeout(function () { hideScare(); }, REVEAL_MS);
      roomTimers.push(t2);
      state.rearEndAt = perf() + REVEAL_MS + 480;
      return;
    }
    /* empty — 아무 일도 없음. 가끔 멀리 서 있는 그림자만 스친다 */
    if (Math.random() < 0.5) {
      rearFar.src = 'assets/' + (state.door % 2 ? 'js12_park_fog_silhouette.webp' : 'js07_basement_stalker_far.webp');
      rearFar.style.display = 'block';
      rearFar.classList.remove('far-fade'); void rearFar.offsetWidth; rearFar.classList.add('far-fade');
      var t3 = setTimeout(function () { rearFar.style.display = 'none'; }, 900);
      roomTimers.push(t3);
    }
    state.rearEndAt = perf() + 1350;
  }

  function endRear(early) {
    if (!state.rear) return;
    state.rear = false; state.lookBusy = false; state.rearEndAt = 0;
    updateGoalUi();
    rearLayer.classList.remove('on', 'turning');
    stage.classList.remove('rear');
    rearFar.style.display = 'none';
    A.turnBack();
    if (!early && state.rearCooldownUntil < perf() + 1200) { state.rearCooldownUntil = perf() + 1200; }
    HGq.log('lookEnd', { door: state.door });
  }

  /* ================================================================ 엔티티 콜백 */
  function onWarn(info) {
    state.phase = 'warning';
    state.warnDeadline = info.deadline;
    stage.classList.add('flicker');
    if (info.type === 'RUSH') { A.warnRush(); }
    else { A.warnAmbush(info.passIndex, info.final); }
    updateGoalUi();
    HGq.log('warn', { type: info.type, passIndex: info.passIndex, passes: info.passes, window: info.window, deadline: +info.deadline.toFixed(1) });
  }

  function onPass(info) {
    state.phase = 'passing';
    updateGoalUi();
    stage.classList.remove('flicker');
    retrigger(stage, 'passing');
    var room = R[state.door];
    var passFace = E.passFaceFor(info.type, state.door);
    fxRushImg.src = HG.Assets.has.rushBlur ? HG.DROPIN.rushBlur.file : ('assets/' + passFace);
    fxRushImg.style.animationDuration = (info.dur || 800) + 'ms';
    retrigger(fxRushImg, 'run');
    if (info.type === 'RUSH') { A.passRush(); } else { A.passAmbush(info.passIndex); }
    if (state.hidden) { later(function () { A.lockerRattle(); }, 140); }
    rt(function () { stage.classList.remove('passing'); fxRushImg.classList.remove('run'); }, (info.dur || 800) + 40);
    HGq.log('pass', { type: info.type, passIndex: info.passIndex, passes: info.passes, hidden: state.hidden });
  }

  function onGap(info) {
    state.phase = 'gap';
    updateGoalUi();
    stage.classList.remove('passing');
    stage.classList.add('flicker');
    fxRushImg.classList.remove('run');
    A.warnAmbush(info.passIndex + 1, (info.passIndex + 1) >= info.passes);
    if (state.hidden) { A.lockerRattle(); }
    HGq.log('gap', { passIndex: info.passIndex, passes: info.passes });
  }

  function onClear(info) {
    state.phase = 'clear'; state.encounterDone = true;
    updateGoalUi();
    stage.classList.remove('flicker', 'passing');
    fxRushImg.classList.remove('run');
    btnHide.classList.remove('urgent');
    HGq.log('clear', { type: info && info.type });
  }
  function onIdle() {
    if (state.screen === 'play' && !state.dead) { state.phase = 'idle'; }
    updateGoalUi();
  }

  function onWhisper(info) {
    state.phase = 'whisper';
    updateGoalUi();
    state.whisperDeadline = info.deadline;
    stage.classList.add('whisper');
    btnLook.classList.add('urgent');
    A.whisper();
    HGq.log('whisper', { window: info.window, deadline: +info.deadline.toFixed(1) });
  }
  function onRepelled(info) {
    state.phase = 'clear'; state.encounterDone = true;
    updateGoalUi();
    stage.classList.remove('whisper');
    btnLook.classList.remove('urgent');
    HGq.log('repelled');
  }

  /* ------------------------------------------------ EYES */
  function onEyesStart() {
    state.phase = 'eyes'; state.encounterDone = true;
    updateGoalUi();
    if (state.lightOn) { state.lightOn = false; A.flash(false); }
    updateLightUi();
    stage.classList.add('eyes');
    A.eyesStart();
    spawnEyes(R[state.door]);
    HGq.log('eyes', { count: eyesLayer.querySelectorAll('.eye').length, art: HG.Assets.has.eyes });
  }
  function clearEyes() {
    var els = eyesLayer.querySelectorAll('.eye');
    for (var i = 0; i < els.length; i++) { els[i].parentNode.removeChild(els[i]); }
    eyesLayer.classList.remove('art');
  }
  /* 붉은 시선 — 문·숨기·뒤지기 핫스팟과 겹치지 않게 결정적 배치 */
  function spawnEyes(room) {
    clearEyes();
    if (HG.Assets.has.eyes) {
      /* 실사 눈알 군집 아트 — 레이어 전체가 시선 판정(핫스팟 제외) */
      eyesLayer.classList.add('art');
      return;
    }
    var spots = [[22, 26], [70, 24], [15, 62], [84, 58], [50, 14], [66, 70], [33, 72], [88, 34], [10, 40]];
    function overlaps(r, x, y) { return x > r.x - 6 && x < r.x + r.w + 6 && y > r.y - 6 && y < r.y + r.h + 6; }
    var used = 0, i, k = room.n;
    for (i = 0; i < spots.length && used < 7; i++) {
      var idx = (i + k) % spots.length;
      var px = spots[idx][0], py = spots[idx][1];
      if (overlaps(room.door, px, py) || overlaps(room.hide, px, py) || overlaps(room.search, px, py)) { continue; }
      var e = document.createElement('span');
      e.className = 'eye'; e.style.left = px + '%'; e.style.top = py + '%';
      e.style.animationDelay = (-(i * 0.37)).toFixed(2) + 's';
      e.style.setProperty('--es', (0.8 + ((i * 7 + k) % 5) * 0.12).toFixed(2));
      eyesLayer.appendChild(e);
      used++;
    }
    if (used === 0) {
      var e2 = document.createElement('span'); e2.className = 'eye';
      e2.style.left = '50%'; e2.style.top = '10%'; eyesLayer.appendChild(e2);
    }
  }

  /* ------------------------------------------------ SEEK */
  function onSeekStart(info) {
    state.phase = 'seek';
    updateGoalUi();
    state.seekDeadline = info.deadline;
    state.seekChooseMs = info.chooseMs;
    state.seekStart = perf();
    seekPanel.classList.add('on');
    seekTimerFill.style.transition = 'none'; seekTimerFill.style.width = '100%';
    void seekTimerFill.offsetWidth;
    seekTimerFill.style.transition = 'width ' + info.chooseMs + 'ms linear';
    seekTimerFill.style.width = '0%';
    for (var i = 0; i < 3; i++) {
      var el = seekDoors[i];
      el.querySelector('.sd-plate').textContent = pad3(info.plates[i]);
      el.classList.toggle('leak', i === info.real);
      el.classList.remove('picked');
    }
    A.seekStart([-0.85, 0, 0.85][info.real]);
    HGq.log('seek', { real: info.real, plates: info.plates, taps: info.taps, rushMs: info.rushMs, chooseMs: info.chooseMs });
  }
  function seekChoose(i, t) {
    if (state.screen !== 'play' || state.dead || state.phase !== 'seek') return;
    seekDoors[i].classList.add('picked');
    runner.chooseSeek(i);   /* real → onSeekChase / fake → onDeath 즉시 */
  }
  function onSeekChase(info) {
    state.phase = 'chase';
    updateGoalUi();
    state.chaseDeadline = info.deadline;
    state.chaseMs = info.rushMs;
    seekPanel.classList.remove('on'); A.seekStop();
    chaseHud.classList.add('on');
    chasePips.innerHTML = '';
    for (var i = 0; i < info.taps; i++) { var p = document.createElement('i'); p.className = 'pip'; chasePips.appendChild(p); }
    A.seekChase();
    state.chaseStart = perf();
    HGq.log('chase', { taps: info.taps, rushMs: info.rushMs, deadline: +info.deadline.toFixed(1) });
  }
  function onChaseProgress(done, total) {
    var pips = chasePips.querySelectorAll('.pip');
    for (var i = 0; i < pips.length; i++) { pips[i].classList.toggle('on', i < done); }
  }
  function chaseTap(t) {
    if (state.phase !== 'chase' || state.dead) return;
    var cur = runner.cur;
    var total = cur ? cur.taps : 1;
    var before = cur ? cur.tapsDone : 0;
    runner.chaseTick();     /* 완료 → onSeekSuccess 동기 호출 */
    if (state.phase === 'chase') { A.seekTick((before + 1) / total); }
  }
  function onSeekSuccess() {
    state.encounterDone = true;
    updateGoalUi();
    chaseHud.classList.remove('on');
    A.seekSuccess();
    HGq.log('seekSuccess');
    beginTransition();
  }

  /* ================================================================ 0ms 갑툭튀 & 사망 */
  function frameProbe(shownAt) {
    var ls = HGq.lastScare;
    if (!ls) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { ls.firstFrameMs = +(perf() - shownAt).toFixed(1); });
    });
  }

  /* 갑툭튀 오버레이를 같은 호출 스택에서 즉시 켠다 (사전 대기·암전 0ms) */
  function applyScare(face, kind, mini, repel) {
    var src = 'assets/' + face;
    scareR.src = src; scareC.src = src; scareImg.src = src;
    scare.className = 'scare';
    void scare.offsetWidth;
    scare.className = 'scare on k-' + String(kind).toLowerCase() + (mini ? ' mini' : '') + (repel ? ' repel' : '');
    stage.classList.remove('scare-on');
    void stage.offsetWidth;
    stage.classList.add('scare-on');
    stage.dataset.scare = String(kind).toLowerCase();
  }
  function hideScare() {
    if (!scare) return;
    scare.className = 'scare';
    stage.classList.remove('scare-on');
    stage.dataset.scare = '';
    state.scare = false;
  }

  function cancelDeathTimer() { if (deathTimer) { clearTimeout(deathTimer); deathTimer = null; } }

  /* die(cause, {actionAt} | {deadlineAt}) — 트리거 순간 같은 스택에서 동기 발동 */
  function die(cause, meta) {
    meta = meta || {};
    if (state.screen !== 'play' || state.dead) return;
    var triggerAt = meta.actionAt != null ? meta.actionAt : (meta.deadlineAt != null ? meta.deadlineAt : perf());

    /* 부적: 한 번의 죽음을 대신 막아준다 */
    if (state.talismans > 0 && !meta.noRevive) {
      reviveFromTalisman(cause, triggerAt);
      return;
    }

    state.dead = true; state.deaths++; state.cause = cause; state.phase = 'dead'; state.scare = true;
    clearRoomTimers(); runner.clear();
    var def = D[cause] || D.RUSH;
    var face = E.faceFor(def.face, state.door);

    /* ── 같은 스택에서 DOM+사운드 동시 폭발 ── */
    applyScare(face, def.face, false, false);
    A.jumpscare(def.face);
    var shownAt = perf();
    HGq.lastScare = {
      kind: def.face, cause: cause, lethal: true, door: state.door, face: face,
      actionAt: meta.actionAt != null ? +meta.actionAt.toFixed(2) : null,
      deadlineAt: meta.deadlineAt != null ? +meta.deadlineAt.toFixed(2) : null,
      triggerAt: +triggerAt.toFixed(2), showAt: +shownAt.toFixed(2),
      deltaMs: +(shownAt - triggerAt).toFixed(2), preDelayMs: 0, domSync: true, syncStack: true, firstFrameMs: null
    };
    frameProbe(shownAt);
    HGq.log('death', { cause: cause, face: face, deltaMs: HGq.lastScare.deltaMs });

    stage.classList.remove('flicker', 'passing', 'whisper', 'eyes', 'hidden-view', 'in-hide', 'rear', 'door-opening');
    rearLayer.classList.remove('on'); doorScene.classList.remove('on');
    seekPanel.classList.remove('on'); chaseHud.classList.remove('on'); oxygen.classList.remove('on');
    btnLook.classList.remove('urgent'); btnHide.classList.remove('urgent');
    if (state.eyes) {}
    A.stopAmbient(0.04); A.eyesStop(); A.heartStop(); A.seekStop();

    if (state.bestDoor < state.door) { state.bestDoor = state.door; }
    saveRun();
    state.screen = 'dead-pending';
    cancelDeathTimer();
    updateGoalUi();
    deathTimer = setTimeout(function () { showDeathCard(cause); }, SCARE_MS);
  }

  function showDeathCard(cause) {
    var def = D[cause] || D.RUSH;
    hideScare();
    state.screen = 'dead';
    deathEmoji.textContent = def.emoji;
    deathTitle.textContent = def.title;
    deathTip.textContent = def.tip;
    deathStats.textContent = '도달 DOOR ' + pad3(state.door) + ' · BEST DOOR ' + pad3(state.bestDoor);
    deathCard.classList.add('on');
    deathCard.setAttribute('aria-hidden', 'false');
    stage.dataset.screen = 'dead';
  }

  function reviveFromTalisman(cause, triggerAt) {
    state.talismans--; updateHud();
    state.phase = 'transition'; state.dead = false;
    clearRoomTimers(); runner.clear(); cancelDeathTimer();
    stage.classList.remove('flicker', 'passing', 'whisper', 'eyes', 'hidden-view', 'in-hide');
    A.eyesStop(); A.heartStop(); A.seekStop(); A.heartStop();
    clearEyes();
    retrigger(stage, 'charm');
    A.pickTalisman();
    later(function () { stage.classList.remove('charm'); }, 900);
    showToast('🧿', '부적이 대신 타올랐다 — 한 번 더!', 'prop04_talisman_note.webp');
    HGq.log('revive', { cause: cause });
    HGq.lastScare = { kind: 'TALISMAN', cause: cause, lethal: false, blockedDeath: true, door: state.door, triggerAt: +triggerAt.toFixed(2), showAt: +triggerAt.toFixed(2), deltaMs: 0, preDelayMs: 0, domSync: true, syncStack: true, firstFrameMs: 0 };
    rt(function () { enterRoom(state.door, { retry: true }); }, 1100);
  }

  /* ================================================================ 엔딩 */
  function ending() {
    clearRoomTimers(); runner.clear(); cancelDeathTimer();
    hideScare(); deathCard.classList.remove('on');
    state.screen = 'ending'; state.ended = true; state.phase = 'idle'; state.hidden = false; state.lightOn = false;
    stage.className = 'stage'; stage.dataset.screen = 'ending';
    rearLayer.classList.remove('on'); doorScene.classList.remove('on'); seekPanel.classList.remove('on'); chaseHud.classList.remove('on'); oxygen.classList.remove('on');
    A.stopAmbient(0.3); A.eyesStop(); A.heartStop(); A.seekStop();
    var total = perf() - state.runStart;
    state.bestDoor = HG.TOTAL_DOORS;
    if (!state.bestTimeMs || total < state.bestTimeMs) { state.bestTimeMs = total; }
    state.everCleared = true;
    esTime.textContent = fmtMs(total);
    esBest.textContent = fmtMs(state.bestTimeMs);
    esCoins.textContent = String(state.coins);
    esDoor.textContent = '030';
    endingScreen.classList.add('on');
    saveRun();
    updateGoalUi();
    A.chimeEnding();
    HGq.log('ending', { timeMs: Math.round(total), coins: state.coins });
  }

  /* ================================================================ 실시간 루프 */
  var lastTick = 0;
  function tick(ts) {
    requestAnimationFrame(tick);
    var t = perf();
    var dt = lastTick ? Math.min(0.15, (t - lastTick) / 1000) : 0.016;
    lastTick = t;

    if (state.screen === 'play' && !state.dead) {
      updateGoalUi();
      /* 손전등 배터리 */
      if (state.lightOn) {
        if (state.battery > 0) {
          state.battery = Math.max(0, state.battery - BATT_DRAIN * dt);
          if (state.battery <= 0) { state.lightOn = false; A.flash(false); updateLightUi(); }
          hudBattFill.style.width = state.battery + '%';
          hudBattFill.parentNode.classList.toggle('low', state.battery < 22);
        } else { state.lightOn = false; updateLightUi(); }
      }
      /* 산소 */
      if (state.hidden) {
        state.oxygen = Math.max(0, state.oxygen - OXY_DRAIN * dt);
        oxyFill.style.width = state.oxygen + '%';
        oxygen.classList.toggle('low', state.oxygen < 34);
        if (state.oxygen <= 0) { die('OXYGEN', { deadlineAt: t }); return; }
        if (state.oxygen < 34) { oxygen.classList.add('low'); }
      } else if (state.oxygen < 100) {
        state.oxygen = Math.min(100, state.oxygen + OXY_REGEN * dt);
        oxyFill.style.width = state.oxygen + '%';
      }
      /* SEEK 질주 타이머 바 */
      if (state.phase === 'chase' && state.chaseDeadline) {
        var frac = clamp((state.chaseDeadline - t) / state.chaseMs, 0, 1);
        chaseTimeFill.style.width = (frac * 100) + '%';
      }
      /* 심박 */
      updateHeart(t);
      /* 뒤돌아보기 자동 복귀 */
      if (state.rear && !state.lookBusy && state.rearEndAt && t >= state.rearEndAt) { endRear(false); }
    }
  }

  var heartState = 0;
  function updateHeart(t) {
    var bpm = 0;
    var cur = runner.cur;
    if (cur && state.phase !== 'clear') {
      if (state.phase === 'warning' || state.phase === 'passing' || state.phase === 'gap' || state.phase === 'whisper' || state.phase === 'eyes' || state.phase === 'chase') {
        bpm = cur.def.heartBpm || 110;
        if (state.phase === 'eyes' && state.oxygen < 100) { bpm = cur.def.heartBpm; }
        if (state.phase === 'warning' || state.phase === 'gap') { bpm = Math.round(bpm * (0.86 + 0.14 * (1 - clamp((cur.deadline - t) / (cur.window || 2000), 0, 1)))); }
      }
    }
    if (!bpm && t < state.heartBoostUntil) { bpm = 150; }
    if (!bpm) { if (heartState) { A.heartStop(); heartState = 0; } return; }
    if (bpm !== heartState) { heartState = bpm; A.heartStart(bpm); }
  }

  /* ================================================================ QA 훅 (실로직 유지 — 읽기/좌표 보조) */
  HGq.snapshot = function () {
    var cur = runner.cur;
    var room = R[state.door] || R[1];
    return {
      screen: state.screen, door: state.door, zone: state.zone, zoneName: ZONES[room.zone].name,
      phase: state.phase, hidden: state.hidden, lightOn: state.lightOn,
      battery: +state.battery.toFixed(1), coins: state.coins, keys: state.keys, talismans: state.talismans,
      oxygen: +state.oxygen.toFixed(1), rear: state.rear, dead: state.dead, cause: state.cause,
      searched: state.searched, locked: state.locked, unlocked: state.unlocked, encounterDone: state.encounterDone,
      entity: cur ? cur.type : null, curPhase: cur ? cur.phase : null,
      passes: cur ? (cur.passes || 0) : 0, passIndex: cur ? (cur.passIndex || 0) : 0,
      window: cur ? (cur.window || 0) : 0,
      seek: (cur && cur.type === 'SEEK') ? { real: cur.real, plates: cur.plates, taps: cur.taps, tapsDone: cur.tapsDone || 0, realIdx: cur.real } : null,
      view: state.view, bestDoor: state.bestDoor, bestTimeMs: Math.round(state.bestTimeMs || 0), deaths: state.deaths,
      runMs: state.runStart ? Math.round(perf() - state.runStart) : 0,
      muted: A.isMuted(), dropin: HG.Assets.has, scareOn: scare ? scare.classList.contains('on') : false,
      tutorial: '', tutorialOn: false,
      goal: goalHud && goalOn ? goalTxt.textContent : '', goalOn: !!goalOn,
      goalClipped: !!(goalHud && goalOn && goalTxt && goalTxt.scrollWidth > goalTxt.clientWidth + 1),
      goalDanger: goalHud ? goalHud.classList.contains('danger') : false,
      goalIntro: goalHud ? goalHud.classList.contains('intro') : false,
      suggested: suggested,
      suggestedDom: [btnLight, btnLook, btnHide, btnGo].filter(function (b) { return b && b.classList.contains('is-suggested'); }).map(function (b) { return b.id; })
    };
  };
  HGq.setForceLook = function (v) { state.forceLook = v; };
  HGq.setDoor = function (n) { /* 테스트용 바로가기: 실제 enterRoom 로직 그대로 */
    if (state.screen !== 'play') { startRun(n); } else { enterRoom(n, { retry: true }); }
  };
  HGq.hitPoint = function (id) {
    var el = $(id); if (!el) return null;
    var r = el.getBoundingClientRect(); var s = stage.getBoundingClientRect();
    var dockTop = dock.getBoundingClientRect().top;
    var minX = s.left + 14, maxX = s.right - 14, minY = s.top + 76, maxY = dockTop - 14;
    var x0 = Math.max(r.left, minX), x1 = Math.min(r.right, maxX), y0 = Math.max(r.top, minY), y1 = Math.min(r.bottom, maxY);
    if (x1 - x0 < 6 || y1 - y0 < 6) return null;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, raw: { left: r.left, top: r.top, width: r.width, height: r.height } };
  };
  HGq.diag = function () { return { audio: A.diag(), view: state.view, dropin: HG.Assets.has, stageClass: stage.className, events: HGq.events.length }; };
  HGq.bgTransform = function () { return inner.style.transform; };
  HGq.seekPan = function () { var c = runner.cur; return c ? c.real : null; };

  /* ---------------------------------------------------------------- 시작 */
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})(window.HG = window.HG || {});
