/* =====================================================================
   《자정의 폐교동》 v2.0 — DOORS 리부트 · entities.js
   도어즈 핵심 5종 엔티티의 고유 규칙 + 타임라인 러너 + 사망 원인 데이터.

     ① RUSH    돌진형 : 불 깜빡임 예고 → 1.8~2.5초 안에 숨기 (못 숨으면 0ms 즉사)
     ② AMBUSH  왕복형 : 첫 통과 후 2~3회 재돌진 (일찍 나오거나 계속 숨으면 산소 0 즉사)
     ③ SCREECH 기습형 : 어두운 방 뒤쪽 속삭임 "psst" → 1.5초 안에 뒤돌아보기로 격퇴
     ④ EYES    응시형 : 붉은 시선 다수 → 손전등 OFF / 시선 회피 상태로 다음 문 열기
     ⑤ SEEK    문 선택형 : 마지막 025~030 구간 — 3개 중 빛이 새는 진짜 문 + 전진 연타 질주
     + STALK   (뒤돌아보기 미니 갑툭튀) — 비살상. game.js 가 직접 처리.
   ===================================================================== */
(function (HG) {
  'use strict';

  HG.Entities = {};

  var E = HG.Entities;

  /* ---------------------------------------------------------------- 규칙 데이터 */
  E.RULES = {
    RUSH:    { id: 'RUSH',    name: 'RUSH',    grace: 800,  passMs: 900, clearHold: 1300, hideable: true,  heartBpm: 132 },
    AMBUSH:  { id: 'AMBUSH',  name: 'AMBUSH',  grace: 800,  passMs: 680, gapMs: 520, clearHold: 1300, hideable: true, heartBpm: 140 },
    SCREECH: { id: 'SCREECH', name: 'SCREECH', grace: 900,  clearHold: 800, hideable: false, heartBpm: 120 },
    EYES:    { id: 'EYES',    name: 'EYES',    hideable: false, heartBpm: 112 },
    SEEK:    { id: 'SEEK',    name: 'SEEK',    hideable: false, heartBpm: 138 }
  };

  /* ---------------------------------------------------------------- 사망 원인 카드 */
  E.DEATHS = {
    RUSH:          { face: 'RUSH',    title: 'RUSH에게 당했습니다',       tip: '불이 깜빡이면 바로 사물함에 숨으세요!',                               emoji: '🩸' },
    RUSH_EARLY:    { face: 'RUSH',    title: 'RUSH에게 당했습니다',       tip: '아직 놈이 지나가는 중이었습니다 — 소리가 완전히 멈춘 뒤에 나오세요!',   emoji: '🩸' },
    AMBUSH:        { face: 'AMBUSH',  title: 'AMBUSH에게 당했습니다',     tip: '한 번 지나갔다고 끝이 아닙니다 — 두세 번 다시 돌아옵니다!',           emoji: '🔁' },
    AMBUSH_EARLY:  { face: 'AMBUSH',  title: 'AMBUSH에게 당했습니다',     tip: '놈이 다시 돌아오기 전에 나왔습니다 — 경고음이 완전히 끝날 때까지 숨어 있으세요!', emoji: '🔁' },
    SCREECH:       { face: 'SCREECH', title: 'SCREECH에게 당했습니다',    tip: '뒤에서 속삭임이 들리면 1.5초 안에 뒤돌아보기(↺)를 누르세요!',          emoji: '👁' },
    EYES:          { face: 'EYES',    title: 'EYES에게 당했습니다',       tip: '붉은 시선이 보이면 손전등을 끄고, 시선을 건드리거나 뒤돌아보지 마세요!', emoji: '👀' },
    SEEK:          { face: 'SEEK',    title: 'SEEK에게 당했습니다',       tip: '빛이 새고 문풍이 들리는 진짜 문을 고르고, 놈이 오기 전에 전진(🚪)을 연타하세요!', emoji: '🚪' },
    OXYGEN:        { face: 'OXYGEN',  title: '산소가 바닥났습니다',       tip: '숨은 채로 너무 오래 버틸 수 없습니다 — 놈이 지나가면 바로 나오세요!',   emoji: '🫁' }
  };

  /* ---------------------------------------------------------------- 갑툭튀 얼굴 풀 (엔티티별로 다름) */
  E.FACES = {
    RUSH:    ['js08_basement_stalker_jump.webp', 'js13_tunnel_oncoming_figure.webp', 'js04_hospital_crawler.webp'],
    AMBUSH:  ['js16_parking_pillar_lurk.webp', 'js15_elevator_mirror_passenger.webp', 'js06_house_ceiling_stare.webp'],
    SCREECH: ['js01_school_girl_closeup.webp', 'js10_subway_door_face.webp', 'js14_cabin_window_knock.webp'],
    EYES:    ['js02_school_locker_peek.webp', 'js05_house_wardrobe_face.webp', 'js12_park_fog_silhouette.webp', 'js07_basement_stalker_far.webp'],
    SEEK:    ['js11_park_doll_tilt.webp', 'js03_hospital_patient_tilt.webp', 'js09_subway_track_crawler.webp'],
    OXYGEN:  ['js05_house_wardrobe_face.webp', 'js06_house_ceiling_stare.webp'],
    STALK:   ['js08_basement_stalker_jump.webp', 'js16_parking_pillar_lurk.webp', 'js13_tunnel_oncoming_figure.webp', 'js07_basement_stalker_far.webp']
  };

  E.faceFor = function (type, n) {
    var pool = E.FACES[type] || E.FACES.RUSH;
    return pool[(n * 3 + 1) % pool.length];
  };
  /* 통과(passing) 잔상에 쓸 얼굴 */
  E.passFaceFor = function (type, n) {
    var pool = E.FACES[type === 'AMBUSH' ? 'AMBUSH' : 'RUSH'] || E.FACES.RUSH;
    return pool[(n * 5 + 2) % pool.length];
  };

  /* ---------------------------------------------------------------- 타임라인 러너
     api: { now, isHidden, onWarn, onPass, onGap, onClear, onWhisper, onRepelled,
            onEyesStart, onSeekStart, onSeekChase, onSeekSuccess, onChaseProgress,
            onDeath(cause, meta) }
  */
  function Runner(api) {
    this.api = api;
    this.cur = null;
    this.timers = [];
    this.gen = 0;
  }
  Runner.prototype.t = function (ms, fn) {
    var self = this, g = this.gen;
    var id = setTimeout(function () { if (self.gen !== g) return; fn(); }, ms);
    this.timers.push(id);
    return id;
  };
  Runner.prototype.cancelTimers = function () {
    for (var i = 0; i < this.timers.length; i++) { clearTimeout(this.timers[i]); }
    this.timers = [];
  };
  Runner.prototype.clear = function () {
    this.gen++;
    this.cancelTimers();
    this.cur = null;
  };

  Runner.prototype.start = function (room) {
    this.clear();
    var e = room.entity;
    if (!e) return;
    var def = E.RULES[e.type];
    if (!def) return;
    var cur = this.cur = { type: e.type, phase: 'idle', n: room.n, def: def };

    if (e.type === 'EYES') {
      cur.phase = 'eyes';
      this.api.onEyesStart();
      return;
    }
    if (e.type === 'SEEK') {
      this.startSeek(room, e, cur);
      return;
    }
    if (e.type === 'RUSH') {
      cur.window = e.window || 2100;
      cur.passes = 1;
      var self = this;
      this.t(def.grace, function () { self.warnRush(cur); });
      return;
    }
    if (e.type === 'AMBUSH') {
      cur.window = e.window || 2200;
      cur.passes = e.passes || 3;
      var self2 = this;
      this.t(def.grace, function () { self2.warnAmbush(cur, 1); });
      return;
    }
    if (e.type === 'SCREECH') {
      cur.window = e.window || 1500;
      var self3 = this;
      this.t(def.grace, function () { self3.whisper(cur); });
      return;
    }
  };

  /* ------------------------------------------------ RUSH */
  Runner.prototype.warnRush = function (cur) {
    var now = this.api.now();
    cur.phase = 'warning';
    cur.passIndex = 1;
    cur.deadline = now + cur.window;
    this.api.onWarn({ type: 'RUSH', deadline: cur.deadline, window: cur.window, passIndex: 1, passes: 1, final: true });
    var self = this;
    this.t(cur.window, function () { self.rushPass(cur); });
  };
  Runner.prototype.rushPass = function (cur) {
    if (!this.api.isHidden()) {
      this.api.onDeath('RUSH', { deadlineAt: cur.deadline });
      return;
    }
    var now = this.api.now(), def = cur.def;
    cur.phase = 'passing';
    cur.passStart = now; cur.passEnd = now + def.passMs;
    this.api.onPass({ type: 'RUSH', passIndex: 1, passes: 1, dur: def.passMs, passEnd: cur.passEnd });
    var self = this;
    this.t(def.passMs, function () {
      cur.phase = 'clear';
      cur.clearAt = self.api.now();
      self.api.onClear({ type: 'RUSH' });
      self.t(def.clearHold, function () { if (self.cur === cur) { self.cur = null; self.api.onIdle(); } });
    });
  };

  /* ------------------------------------------------ AMBUSH */
  Runner.prototype.warnAmbush = function (cur, idx) {
    var now = this.api.now();
    cur.phase = 'warning';
    cur.passIndex = idx;
    cur.deadline = now + cur.window;
    this.api.onWarn({ type: 'AMBUSH', deadline: cur.deadline, window: cur.window, passIndex: idx, passes: cur.passes, final: idx === cur.passes });
    var self = this;
    this.t(cur.window, function () { self.ambushPass(cur, idx); });
  };
  Runner.prototype.ambushPass = function (cur, idx) {
    if (!this.api.isHidden()) {
      this.api.onDeath('AMBUSH', { deadlineAt: cur.deadline });
      return;
    }
    var now = this.api.now(), def = cur.def, self = this;
    cur.phase = 'passing';
    cur.passIndex = idx;
    cur.passStart = now; cur.passEnd = now + def.passMs;
    this.api.onPass({ type: 'AMBUSH', passIndex: idx, passes: cur.passes, dur: def.passMs, passEnd: cur.passEnd });
    this.t(def.passMs, function () {
      if (idx >= cur.passes) {
        cur.phase = 'clear';
        cur.clearAt = self.api.now();
        self.api.onClear({ type: 'AMBUSH' });
        self.t(def.clearHold, function () { if (self.cur === cur) { self.cur = null; self.api.onIdle(); } });
        return;
      }
      cur.phase = 'gap';
      var g = now + def.passMs;
      cur.gapEnd = self.api.now() + def.gapMs;
      cur.deadline = cur.gapEnd;      /* 갭이 끝나는 순간 = 다음 재돌진 (숨어 있지 않으면 그 순간 즉사) */
      self.api.onGap({ type: 'AMBUSH', passIndex: idx, passes: cur.passes, gapEnd: cur.gapEnd });
      self.t(def.gapMs, function () { self.ambushPass(cur, idx + 1); });
    });
  };

  /* ------------------------------------------------ SCREECH */
  Runner.prototype.whisper = function (cur) {
    var now = this.api.now();
    cur.phase = 'whisper';
    cur.deadline = now + cur.window;
    this.api.onWhisper({ deadline: cur.deadline, window: cur.window });
    var self = this;
    this.t(cur.window, function () {
      self.api.onDeath('SCREECH', { deadlineAt: cur.deadline });
    });
  };
  /* 뒤돌아보기로 격퇴 — whisper 단계에서만 성공 */
  Runner.prototype.repel = function () {
    var cur = this.cur;
    if (!cur || cur.type !== 'SCREECH' || cur.phase !== 'whisper') return false;
    this.cancelTimers();
    cur.phase = 'clear';
    cur.repelledAt = this.api.now();
    this.api.onRepelled({ type: 'SCREECH' });
    var self = this;
    this.t(cur.def.clearHold, function () { if (self.cur === cur) { self.cur = null; self.api.onIdle(); } });
    return true;
  };

  /* ------------------------------------------------ SEEK */
  Runner.prototype.startSeek = function (room, e, cur) {
    cur.phase = 'seek';
    cur.chooseMs = e.chooseMs || 7000;
    cur.taps = e.taps || 6;
    cur.rushMs = e.rushMs || 2600;
    /* 진짜 문 위치: 방 번호로 결정적 (3개 중 하나) */
    cur.real = (room.n * 7 + 3) % 3;
    var fakes = HG.fakePlateNumbers(room.n), plates = [], fi = 0, i;
    for (i = 0; i < 3; i++) { plates.push(i === cur.real ? room.n : fakes[fi++]); }
    cur.plates = plates;
    cur.chooseDeadline = this.api.now() + cur.chooseMs;
    this.api.onSeekStart({ real: cur.real, plates: plates, chooseMs: cur.chooseMs, taps: cur.taps, rushMs: cur.rushMs, deadline: cur.chooseDeadline });
    var self = this;
    this.t(cur.chooseMs, function () {
      self.api.onDeath('SEEK', { deadlineAt: cur.chooseDeadline });
    });
  };
  /* 3문 중 선택 — 'real' | 'fake' | null */
  Runner.prototype.chooseSeek = function (idx) {
    var cur = this.cur;
    if (!cur || cur.type !== 'SEEK' || cur.phase !== 'seek') return null;
    if (idx === cur.real) {
      this.cancelTimers();
      cur.phase = 'chase';
      cur.tapsDone = 0;
      cur.chaseMs = cur.rushMs;
      cur.chaseDeadline = this.api.now() + cur.chaseMs;
      this.api.onSeekChase({ taps: cur.taps, rushMs: cur.chaseMs, deadline: cur.chaseDeadline, real: cur.real });
      var self = this;
      this.t(cur.chaseMs, function () {
        self.api.onDeath('SEEK', { deadlineAt: cur.chaseDeadline });
      });
      return 'real';
    }
    this.cancelTimers();
    this.api.onDeath('SEEK', { deadlineAt: this.api.now() });
    return 'fake';
  };
  /* 전진 연타 1회 — 완료되면 true */
  Runner.prototype.chaseTick = function () {
    var cur = this.cur;
    if (!cur || cur.type !== 'SEEK' || cur.phase !== 'chase') return false;
    cur.tapsDone++;
    if (cur.tapsDone >= cur.taps) {
      this.cancelTimers();
      cur.phase = 'clear';
      this.api.onSeekSuccess({ type: 'SEEK' });
      return true;
    }
    if (this.api.onChaseProgress) this.api.onChaseProgress(cur.tapsDone, cur.taps);
    return false;
  };

  E.Runner = Runner;

  /* 현재 위협 단계가 "숨어 있어야만 안전한" 구간인지 */
  E.isHideDanger = function (phase) {
    return phase === 'warning' || phase === 'passing' || phase === 'gap';
  };
  /* 위협 단계가 "지금 어떤 행동이든 하면 즉사"인 구간인지 */
  E.isPanicDanger = function (phase) {
    return phase === 'warning' || phase === 'passing' || phase === 'gap' || phase === 'whisper';
  };
})(window.HG = window.HG || {});
