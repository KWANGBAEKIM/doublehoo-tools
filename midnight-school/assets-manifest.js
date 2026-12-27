/* =====================================================================
 《자정의 폐교동》 HTML5 v1 — assets-manifest.js
  ---------------------------------------------------------------------
  · §3 발주 파일명(bg/js/fx/prop/vid) 슬롯 1:1 매핑
  · 드롭인 경로: assets/img/<파일명>.webp → .png → .jpg 순으로 자동 탐색
                 assets/video/<파일명>.mp4
  · 에셋이 아직 없으면 "절차적 플레이스홀더"(어두운 복도/실루엣/귀신 얼굴)를
    즉석에서 캔버스로 그려 즉시 플레이·테스트 가능.
  · 지연 로딩: 스테이지에서 쓰는 id만 preload()로 요청 (game.js가 제어)
  ===================================================================== */
(function () {
  'use strict';

  var HN = (window.HORROR = window.HORROR || {});

  /* 모든 경로는 상대 경로(./assets/...) — GitHub Pages 하위 경로(/midnight-school/)에서도 깨지지 않는다 */
  var DIRS = { img: './assets/img/', imgRoot: './assets/', video: './assets/video/', videoRoot: './assets/' };
  var IMG_EXTS = ['webp', 'png', 'jpg'];

  /* ------------------------------------------------------------------
     슬롯 정의 (v1 완결 = 실사 이미지 50장 + 영상 8컷 · 8개 구역 전량 활성화)
     kind: 'bg' | 'js' | 'fx' | 'prop' | 'vid'
     scene/scare/prop: 절차적 플레이스홀더 페인터 키
  ------------------------------------------------------------------ */
  var ITEMS = {
    /* ===== A. 배경 12장 ===== */
    bg01_school_hall_normal: { kind: 'bg', title: '폐교 3층 복도 (정상)', scene: 'school_hall', variant: 'normal', seed: 101 },
    bg01_school_hall_anomaly: { kind: 'bg', title: '폐교 3층 복도 (이상현상)', scene: 'school_hall', variant: 'anomaly', seed: 102 },
    bg02_school_class_normal: { kind: 'bg', title: '폐교 교실', scene: 'classroom', variant: 'normal', seed: 103 },
    bg03_school_infirmary: { kind: 'bg', title: '폐교 보건실', scene: 'infirmary', variant: 'normal', seed: 104 },
    bg04_hospital_ward_normal: { kind: 'bg', title: '폐정신병원 병동 (정상)', scene: 'hospital_ward', variant: 'normal', seed: 105 },
    bg04_hospital_ward_anomaly: { kind: 'bg', title: '폐정신병원 병동 (이상현상)', scene: 'hospital_ward', variant: 'anomaly', seed: 106 },
    bg05_hospital_corridor_dark: { kind: 'bg', title: '폐정신병원 막다른 복도', scene: 'hospital_corridor', variant: 'normal', seed: 107 },
    bg06_hospital_waitroom: { kind: 'bg', title: '폐정신병원 대기실', scene: 'hospital_waitroom', variant: 'normal', seed: 108 },
    bg07_house_living_normal: { kind: 'bg', title: '시골 폐가 안방 (정상)', scene: 'house_living', variant: 'normal', seed: 109 },
    bg07_house_living_anomaly: { kind: 'bg', title: '시골 폐가 안방 (이상현상)', scene: 'house_living', variant: 'anomaly', seed: 110 },
    bg08_house_kitchen: { kind: 'bg', title: '시골 폐가 부엌', scene: 'house_kitchen', variant: 'normal', seed: 111 },
    bg09_basement_boiler: { kind: 'bg', title: '지하 보일러실', scene: 'boiler', variant: 'normal', seed: 112 },

    /* ===== B. 귀신·괴물 10장 ===== */
    js01_school_girl_closeup: { kind: 'js', title: '출석부 소녀 (초근접)', scare: 'girl', seed: 201 },
    js02_school_locker_peek: { kind: 'js', title: '사물함 틈의 얼굴', scare: 'locker', seed: 202 },
    js03_hospital_patient_tilt: { kind: 'js', title: '목이 꺾인 환자', scare: 'patient', seed: 203 },
    js04_hospital_crawler: { kind: 'js', title: '천장을 타고 내려오는 것', scare: 'crawler', seed: 204 },
    js05_house_wardrobe_face: { kind: 'js', title: '장롱 속 노파 얼굴', scare: 'oldwoman', seed: 205 },
    js06_house_ceiling_stare: { kind: 'js', title: '천장에서 내려다보는 것', scare: 'ceiling', seed: 206 },
    js07_basement_stalker_far: { kind: 'js', title: '증기 너머 거구 (원거리)', scare: 'stalker_far', seed: 207 },
    js08_basement_stalker_jump: { kind: 'js', title: '보일러실 거구 (최종 갑툭튀)', scare: 'stalker_jump', seed: 208 },
    fx01_mirror_reflection_scare: { kind: 'fx', title: '금 간 거울 속 그림자', scare: 'mirror', seed: 209 },
    fx02_ending_dawn_shadow: { kind: 'fx', title: '새벽의 폐교 정문', scene: 'dawn', variant: 'normal', seed: 210 },

    /* ===== C. 소품 4장 ===== */
    prop01_attendance_book: { kind: 'prop', title: '젖은 출석부', prop: 'book', seed: 301 },
    prop02_rusty_key: { kind: 'prop', title: '녹슨 열쇠 꾸러미', prop: 'key', seed: 302 },
    prop03_hospital_badge: { kind: 'prop', title: '부서진 출입카드', prop: 'badge', seed: 303 },
    prop04_talisman_note: { kind: 'prop', title: '바랜 부적 종이', prop: 'talisman', seed: 304 },

    /* ===== D. 영상 4컷 ===== */
    vid01_intro_corridor: { kind: 'vid', title: '폐교 복도 진입 (인트로)' },
    vid02_hospital_approach: { kind: 'vid', title: '병원 복도 접근' },
    vid03_wardrobe_creak: { kind: 'vid', title: '장롱 문이 열리며' },
    vid04_boiler_steam_scare: { kind: 'vid', title: '보일러실 증기와 거구' },

    /* ===== Stage 5~8 (v1 완결 활성화 · 3차 발주 확정 파일명 1:1 매핑) =====
       assets/에 파일이 있으면 실사 로딩 (webp 우선 → png 폴백 → 미입고 시 절차적 플레이스홀더)
       --- Stage 5 폐지하철역: 이미지 6 + 영상 1 --- */
    bg10_subway_platform_normal: { kind: 'bg', title: '[5구역] 폐지하철역 승강장 (정상)', scene: 'subway', variant: 'normal', seed: 121 },
    bg10_subway_platform_anomaly: { kind: 'bg', title: '[5구역] 폐지하철역 승강장 (이상현상)', scene: 'subway', variant: 'anomaly', seed: 121 },
    bg11_subway_train_inside: { kind: 'bg', title: '[5구역] 전동차 내부', scene: 'subway', variant: 'normal', seed: 125 },
    js09_subway_track_crawler: { kind: 'js', title: '[5구역] 선로를 기어오는 것', scare: 'crawler', seed: 229 },
    js10_subway_door_face: { kind: 'js', title: '[5구역] 출입문 틈의 얼굴', scare: 'subway_figure', seed: 230 },
    prop05_subway_card: { kind: 'prop', title: '[5구역] 교통카드', prop: 'badge', seed: 305 },
    vid05_subway_arrival: { kind: 'vid', title: '[5구역] 막차 진입' },
    /* --- Stage 6 심야 폐유원지: 이미지 6 + 영상 1 --- */
    bg12_park_carousel_normal: { kind: 'bg', title: '[6구역] 회전목마 (정상)', scene: 'amusement', variant: 'normal', seed: 126 },
    bg12_park_carousel_anomaly: { kind: 'bg', title: '[6구역] 회전목마 (이상현상)', scene: 'amusement', variant: 'anomaly', seed: 127 },
    bg13_park_tent_dark: { kind: 'bg', title: '[6구역] 어두운 천막', scene: 'amusement', variant: 'normal', seed: 128 },
    js11_park_doll_tilt: { kind: 'js', title: '[6구역] 고개가 꺾인 인형', scare: 'patient', seed: 231 },
    js12_park_fog_silhouette: { kind: 'js', title: '[6구역] 안개 속 실루엣', scare: 'stalker_far', seed: 232 },
    prop06_park_ticket: { kind: 'prop', title: '[6구역] 낡은 입장권', prop: 'talisman', seed: 306 },
    vid06_park_carousel_spin: { kind: 'vid', title: '[6구역] 회전목마 회전' },
    /* --- Stage 7 폐터널·산장: 이미지 6 + 영상 1 --- */
    bg14_tunnel_entrance: { kind: 'bg', title: '[7구역] 폐터널 입구', scene: 'tunnel', variant: 'normal', seed: 129 },
    bg15_cabin_window_normal: { kind: 'bg', title: '[7구역] 산장 창문 (정상)', scene: 'house_living', variant: 'normal', seed: 130 },
    bg15_cabin_window_anomaly: { kind: 'bg', title: '[7구역] 산장 창문 (이상현상)', scene: 'house_living', variant: 'anomaly', seed: 131 },
    js13_tunnel_oncoming_figure: { kind: 'js', title: '[7구역] 터널에서 다가오는 형체', scare: 'subway_figure', seed: 233 },
    js14_cabin_window_knock: { kind: 'js', title: '[7구역] 창문을 두드리는 것', scare: 'oldwoman', seed: 234 },
    prop07_cabin_lantern: { kind: 'prop', title: '[7구역] 산장 랜턴', prop: 'key', seed: 307 },
    vid07_tunnel_flicker: { kind: 'vid', title: '[7구역] 터널 불빛 깜빡임' },
    /* --- Stage 8 폐아파트 지하주차장·엘리베이터: 이미지 6 + 영상 1 --- */
    bg16_parking_b3_normal: { kind: 'bg', title: '[8구역] 지하 3층 주차장 (정상)', scene: 'garage', variant: 'normal', seed: 132 },
    bg16_parking_b3_anomaly: { kind: 'bg', title: '[8구역] 지하 3층 주차장 (이상현상)', scene: 'garage', variant: 'anomaly', seed: 133 },
    bg17_elevator_inside: { kind: 'bg', title: '[8구역] 엘리베이터 내부', scene: 'garage', variant: 'normal', seed: 134 },
    js15_elevator_mirror_passenger: { kind: 'js', title: '[8구역] 거울 속 승객', scare: 'mirror', seed: 235 },
    js16_parking_pillar_lurk: { kind: 'js', title: '[8구역] 기둥 뒤의 것', scare: 'stalker_far', seed: 236 },
    prop08_apt_fob_key: { kind: 'prop', title: '[8구역] 아파트 차키', prop: 'key', seed: 308 },
    vid08_elevator_doors: { kind: 'vid', title: '[8구역] 엘리베이터 문이 열린다' }
  };

  HN.MANIFEST = {
    version: '1.1.0',
    dirs: DIRS,
    imgExts: IMG_EXTS,
    /* v1.1 — Freesound CC0 공포 효과음 4종 (실패 시에만 Web Audio 폴백) */
    sfx: {
      boom: './assets/sfx_boom_impact.mp3',
      scream: './assets/sfx_jumpscare_scream.mp3',
      creak: './assets/sfx_door_creak.mp3',
      breath: './assets/sfx_heavy_breath.mp3'
    },
    items: ITEMS,
    v1Counts: { images: 50, videos: 8, sfx: 4 }
  };

  /* ==================================================================
     절차적 플레이스홀더 페인터
     (모두 540×960 · 9:16 · 실사풍 저채도 팔레트 · 그레인/비네팅 후처리)
  ================================================================== */
  var PW = 540, PH = 960;
  var PI2 = Math.PI * 2;

  function mkCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function lin(x, x0, y0, x1, y1, stops) {
    var g = x.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rad(x, cx, cy, r0, r1, stops) {
    var g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function poly(x, pts, fill, stroke, lw) {
    x.beginPath();
    x.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1; x.stroke(); }
  }
  function ell(x, cx, cy, rx, ry, rot, fill, stroke, lw) {
    x.beginPath();
    x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, PI2);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1; x.stroke(); }
  }
  function line(x, x0, y0, x1, y1, stroke, lw, alpha) {
    x.save();
    if (alpha !== undefined) x.globalAlpha = alpha;
    x.strokeStyle = stroke; x.lineWidth = lw || 1;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    x.restore();
  }
  function glow(x, cx, cy, r, rgb, a) {
    var g = rad(x, cx, cy, 0, r, [
      [0, 'rgba(' + rgb + ',' + (a === undefined ? 0.5 : a) + ')'],
      [0.5, 'rgba(' + rgb + ',' + ((a === undefined ? 0.5 : a) * 0.35) + ')'],
      [1, 'rgba(' + rgb + ',0)']
    ]);
    x.fillStyle = g;
    x.beginPath(); x.arc(cx, cy, r, 0, PI2); x.fill();
  }
  function blots(x, w, h, n, R, color, minR, maxR) {
    x.save();
    for (var i = 0; i < n; i++) {
      x.fillStyle = color;
      x.beginPath();
      x.ellipse(R() * w, R() * h, minR + R() * (maxR - minR), minR + R() * (maxR - minR), R() * PI2, 0, PI2);
      x.fill();
    }
    x.restore();
  }
  function streaks(x, w, h, n, R, color, horizontal) {
    x.save();
    x.strokeStyle = color;
    for (var i = 0; i < n; i++) {
      x.lineWidth = 1 + R() * 3;
      x.globalAlpha = 0.3 + R() * 0.5;
      var px = R() * w, py = R() * h;
      x.beginPath(); x.moveTo(px, py);
      if (horizontal) x.lineTo(px + 30 + R() * 140, py + (R() - 0.5) * 8);
      else x.lineTo(px + (R() - 0.5) * 8, py + 30 + R() * 140);
      x.stroke();
    }
    x.restore();
  }
  function grainify(x, w, h, amt, R) {
    var id = x.getImageData(0, 0, w, h), d = id.data;
    for (var i = 0; i < d.length; i += 4) {
      var n = (R() - 0.5) * amt * 255;
      d[i] = d[i] + n; d[i + 1] = d[i + 1] + n; d[i + 2] = d[i + 2] + n;
    }
    x.putImageData(id, 0, 0);
  }
  function vignette(x, w, h, a) {
    x.fillStyle = rad(x, w * 0.5, h * 0.5, Math.min(w, h) * 0.28, Math.max(w, h) * 0.72, [
      [0, 'rgba(0,0,0,0)'],
      [0.55, 'rgba(0,0,0,' + (a * 0.32) + ')'],
      [1, 'rgba(0,0,0,' + a + ')']
    ]);
    x.fillRect(0, 0, w, h);
  }
  function cracks(x, cx, cy, n, R, w, h, color, maxLen) {
    x.save();
    x.strokeStyle = color;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * PI2 + R() * 0.5;
      var len = (maxLen || w * 0.5) * (0.45 + R() * 0.6);
      var px = cx, py = cy;
      x.lineWidth = 1 + R() * 1.6;
      x.beginPath(); x.moveTo(px, py);
      var segs = 3 + Math.floor(R() * 3);
      for (var s = 0; s < segs; s++) {
        a += (R() - 0.5) * 0.7;
        px += Math.cos(a) * len / segs;
        py += Math.sin(a) * len / segs;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.restore();
  }

  /* ---------------------------- 배경 장면들 ---------------------------- */
  var SCENES = {};

  SCENES.school_hall = function (x, w, h, o) {
    var R = o.rnd, an = o.variant === 'anomaly';
    var vpx = w * 0.5, fy0 = h * 0.325, fy1 = h * 0.575, fx0 = w * 0.345, fx1 = w * 0.655;

    // 천장
    poly(x, [[0, 0], [w, 0], [fx1, fy0], [fx0, fy0]], lin(x, 0, 0, 0, fy0, [[0, '#0b0e10'], [1, '#1a201f']]));
    // 바닥
    poly(x, [[0, h], [w, h], [fx1, fy1], [fx0, fy1]], lin(x, 0, fy1, 0, h, [[0, '#121411'], [1, '#252622']]));
    // 좌우 벽 (병적인 녹회색)
    poly(x, [[0, 0], [fx0, fy0], [fx0, fy1], [0, h]], lin(x, 0, 0, fx0, 0, [[0, '#2c3a32'], [1, '#0d1311']]));
    poly(x, [[w, 0], [fx1, fy0], [fx1, fy1], [w, h]], lin(x, w, 0, fx1, 0, [[0, '#26322d'], [1, '#0c1214']]));
    // 아래쪽 칠판벽(멸균 녹색)
    poly(x, [[0, h * 0.63], [fx0, lerp(fy0, fy1, 0.58)], [fx0, fy1], [0, h]], 'rgba(19, 50, 41, 0.62)');
    poly(x, [[w, h * 0.63], [fx1, lerp(fy0, fy1, 0.58)], [fx1, fy1], [w, h]], 'rgba(17, 46, 43, 0.58)');
    // 벽-천장 경계선
    line(x, 0, 0, fx0, fy0, 'rgba(0,0,0,0.6)', 3, 0.8);
    line(x, w, 0, fx1, fy0, 'rgba(0,0,0,0.6)', 3, 0.8);

    function wx(side, t) { return side === 'L' ? lerp(0, fx0, t) : lerp(w, fx1, t); }
    function wy(side, t, v) {
      var top = lerp(0, fy0, t), bot = lerp(h, fy1, t);
      return lerp(top, bot, v);
    }
    function door(side, t0, t1, fill) {
      poly(x, [
        [wx(side, t0), wy(side, t0, 0.36)], [wx(side, t1), wy(side, t1, 0.36)],
        [wx(side, t1), wy(side, t1, 0.985)], [wx(side, t0), wy(side, t0, 0.985)]
      ], fill || '#070a0b');
      x.save();
      x.strokeStyle = 'rgba(96, 84, 66, 0.65)'; x.lineWidth = 2.2;
      x.beginPath();
      x.moveTo(wx(side, t0), wy(side, t0, 0.36)); x.lineTo(wx(side, t1), wy(side, t1, 0.36));
      x.lineTo(wx(side, t1), wy(side, t1, 0.985)); x.stroke();
      x.restore();
      // 손잡이
      ell(x, wx(side, (t0 + t1) / 2 + (side === 'L' ? 0.02 : -0.02)), wy(side, (t0 + t1) / 2, 0.66), 2.2, 2.2, 0, 'rgba(150,140,110,0.5)');
    }
    // 왼쪽: 교실 문 2개 + 보건실 문
    door('L', 0.12, 0.27, '#080b0c');
    door('L', 0.45, 0.54, '#07090a');
    door('L', 0.70, 0.76, '#060809');
    // 오른쪽: 사물함 구역 + 문
    door('R', 0.14, 0.29, '#080b0c');
    door('R', 0.47, 0.56, '#07090a');
    // 사물함 (오른쪽 벽 가까운 구간)
    (function () {
      var t0 = 0.68, t1 = 0.90;
      var x0 = wx('R', t0), x1 = wx('R', t1);
      for (var i = 0; i < 5; i++) {
        var a = i / 5, b = (i + 1) / 5;
        var tt0 = lerp(t0, t1, a), tt1 = lerp(t0, t1, b);
        poly(x, [
          [wx('R', tt0), wy('R', tt0, 0.40)], [wx('R', tt1), wy('R', tt1, 0.40)],
          [wx('R', tt1), wy('R', tt1, 0.93)], [wx('R', tt0), wy('R', tt0, 0.93)]
        ], i % 2 ? '#141c1b' : '#101716', 'rgba(90,110,100,0.35)', 1.4);
        // 통풍구
        line(x, lerp(wx('R', tt0), wx('R', tt1), 0.3), wy('R', (tt0 + tt1) / 2, 0.52),
          lerp(wx('R', tt0), wx('R', tt1), 0.7), wy('R', (tt0 + tt1) / 2, 0.52), 'rgba(0,0,0,0.7)', 2.5);
      }
      // 살짝 열린 사물함 틈
      line(x, lerp(x0, x1, 0.42), wy('R', 0.72, 0.42), lerp(x0, x1, 0.42), wy('R', 0.72, 0.92), 'rgba(0,0,0,0.95)', 5);
    })();

    // 천장 형광등 3개 (가운데 1개 깜빡임 → 어둡게)
    function ceilLight(t, on) {
      var cy = lerp(-h * 0.01, fy0, t);
      var s = lerp(1, 0.14, t);
      var lw = w * 0.2 * s, lh = h * 0.02 * s;
      if (on) glow(x, vpx, cy + lh, w * 0.55 * s, '190,225,205', 0.34 * (1 - t * 0.6));
      x.fillStyle = on ? 'rgba(222,242,228,0.88)' : 'rgba(72,82,76,0.6)';
      x.fillRect(vpx - lw / 2, cy - lh / 2, lw, lh);
    }
    ceilLight(0.16, true);
    ceilLight(0.46, false);
    ceilLight(0.78, true);

    // 복도 끝 (칠흑 + 옅은 안개)
    x.fillStyle = '#030507'; x.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    x.fillStyle = rad(x, vpx, (fy0 + fy1) / 2, 0, (fx1 - fx0) * 0.72, [
      [0, an ? 'rgba(150,178,168,0.20)' : 'rgba(112,134,128,0.10)'], [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(fx0 - 30, fy0 - 30, fx1 - fx0 + 60, fy1 - fy0 + 60);

    // 바닥 타일 원근선
    x.save();
    for (var k = -4; k <= 4; k++) {
      line(x, vpx + k * w * 0.17, h + 30, vpx + k * w * 0.013, fy1, 'rgba(190,205,195,0.06)', 1.2);
    }
    var yj;
    for (yj = 0.25; yj <= 0.75; yj += 0.25) {
      var yy = lerp(h, fy1, yj);
      line(x, w * lerp(0, 0.345, yj) * 0.98 + (1 - yj) * 0, yy, w - w * (1 - 0.655) * yj, yy, 'rgba(190,205,195,0.045)', 1);
    }
    x.restore();

    // 이상현상: 복도 끝, 고개를 꺾은 창백한 형체
    if (an) {
      var s = fy1 - fy0, cx = vpx + 3, cy = (fy0 + fy1) / 2 + s * 0.02;
      glow(x, cx, cy - s * 0.02, s * 0.62, '150,178,168', 0.16);
      poly(x, [[cx - s * 0.14, fy1 + 2], [cx - s * 0.09, cy + s * 0.02], [cx + s * 0.09, cy + s * 0.02], [cx + s * 0.14, fy1 + 2]], 'rgba(3,5,7,0.96)');
      x.save();
      x.translate(cx, cy - s * 0.06); x.rotate(0.62);
      // 머리카락 뒤
      ell(x, 0, s * 0.02, s * 0.10, s * 0.125, 0, 'rgba(3,5,7,0.95)');
      ell(x, 0, 0, s * 0.075, s * 0.095, 0, 'rgba(184,196,188,0.94)');
      // 눈
      ell(x, -s * 0.03, -s * 0.012, s * 0.017, s * 0.022, 0, 'rgba(0,0,0,0.96)');
      ell(x, s * 0.03, -s * 0.014, s * 0.017, s * 0.022, 0, 'rgba(0,0,0,0.96)');
      // 입
      ell(x, 0, s * 0.042, s * 0.02, s * 0.03, 0, 'rgba(0,0,0,0.9)');
      // 머리카락
      x.strokeStyle = 'rgba(3,5,7,0.95)'; x.lineCap = 'round';
      for (var i = 0; i < 12; i++) {
        x.lineWidth = 1.2 + R() * 2;
        x.beginPath(); x.moveTo(-s * 0.08 + i * s * 0.014, -s * 0.10);
        x.quadraticCurveTo(-s * 0.11 + i * s * 0.02, 0, -s * 0.07 + i * s * 0.016, s * 0.13);
        x.stroke();
      }
      x.restore();
    }
  };

  SCENES.classroom = function (x, w, h, o) {
    var R = o.rnd;
    // 벽
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#15191a'], [0.55, '#2a2f2a'], [1, '#111310']]);
    x.fillRect(0, 0, w, h);
    // 바닥
    poly(x, [[0, h * 0.62], [w, h * 0.62], [w, h], [0, h]], lin(x, 0, h * 0.62, 0, h, [[0, '#171009'], [1, '#0b0705']]));
    // 천장
    poly(x, [[0, 0], [w, 0], [w, h * 0.12], [0, h * 0.12]], '#0a0c0d');
    line(x, 0, h * 0.12, w, h * 0.12, 'rgba(0,0,0,0.7)', 4);
    // 뒷벽 창문 3개 (밤하늘)
    var wx0 = w * 0.30, ww = w * 0.19, wy0 = h * 0.17, wh = h * 0.36;
    for (var i = 0; i < 3; i++) {
      var bx = wx0 + i * (ww + w * 0.035);
      x.fillStyle = lin(x, 0, wy0, 0, wy0 + wh, [[0, '#0a1526'], [1, '#152238']]);
      x.fillRect(bx, wy0, ww, wh);
      // 창틀
      x.strokeStyle = 'rgba(120,118,104,0.65)'; x.lineWidth = 4;
      x.strokeRect(bx, wy0, ww, wh);
      line(x, bx + ww / 2, wy0, bx + ww / 2, wy0 + wh, 'rgba(120,118,104,0.6)', 3);
      line(x, bx, wy0 + wh * 0.5, bx + ww, wy0 + wh * 0.5, 'rgba(120,118,104,0.6)', 3);
      // 달빛
      glow(x, bx + ww * 0.5, wy0 + wh * 0.3, ww * 1.1, '150,180,220', 0.10);
      // 찢어진 커튼
      x.save();
      x.fillStyle = 'rgba(150,148,132,0.42)';
      x.beginPath();
      x.moveTo(bx - 14, wy0 - 8);
      x.lineTo(bx + ww * (0.28 + R() * 0.2), wy0 - 8);
      x.quadraticCurveTo(bx + ww * 0.16, wy0 + wh * 0.4, bx + ww * (0.20 + R() * 0.25), wy0 + wh * (0.62 + R() * 0.2));
      x.lineTo(bx - 14, wy0 + wh * 0.82);
      x.closePath(); x.fill();
      x.restore();
    }
    // 달빛 빔 (바닥으로)
    poly(x, [[w * 0.32, h * 0.55], [w * 0.44, h * 0.55], [w * 0.24, h], [w * 0.0, h]], 'rgba(140,170,210,0.075)');
    poly(x, [[w * 0.55, h * 0.55], [w * 0.67, h * 0.55], [w * 0.62, h], [w * 0.38, h]], 'rgba(140,170,210,0.055)');
    // 칠판 (왼쪽 벽)
    poly(x, [[w * 0.0, h * 0.24], [w * 0.26, h * 0.29], [w * 0.26, h * 0.50], [w * 0.0, h * 0.56]], '#12241f', 'rgba(70,54,36,0.8)', 5);
    streaks(x, w * 0.24, h * 0.14, 10, R, 'rgba(205,215,205,0.16)', true);
    // 책걸상 실루엣 (원근 2열)
    function desk(cx, cy, s, flip) {
      x.fillStyle = 'rgba(9,7,5,0.92)';
      x.fillRect(cx - 44 * s, cy - 4 * s, 88 * s, 9 * s);            // 상판
      x.fillRect(cx - 38 * s, cy + 5 * s, 6 * s, 26 * s);            // 다리 L
      x.fillRect(cx + 32 * s, cy + 5 * s, 6 * s, 26 * s);            // 다리 R
      x.fillRect(cx - 26 * s, cy - 30 * s, 52 * s, 6 * s);           // 의자 등
      x.fillRect(cx - 26 * s, cy - 30 * s, 5 * s, 30 * s);
      x.fillRect(cx + 21 * s, cy - 30 * s, 5 * s, 30 * s);
      if (flip) { // 쓰러진 책상
        x.save(); x.translate(cx, cy); x.rotate(0.55); x.fillRect(-40 * s, -4 * s, 80 * s, 8 * s); x.restore();
      }
      // 상판 하이라이트
      line(x, cx - 44 * s, cy - 4 * s, cx + 44 * s, cy - 4 * s, 'rgba(150,165,170,0.18)', 1.4);
    }
    desk(w * 0.24, h * 0.76, 1.00);
    desk(w * 0.52, h * 0.80, 1.15);
    desk(w * 0.80, h * 0.74, 0.95);
    desk(w * 0.34, h * 0.66, 0.72);
    desk(w * 0.63, h * 0.64, 0.66);
    desk(w * 0.14, h * 0.66, 0.64, true);
    // 교실 사물함 (오른쪽 벽면) — js02 트리거 지점
    (function () {
      var bx = w * 0.84, by = h * 0.36, bw = w * 0.13, bh = h * 0.26;
      x.fillStyle = '#141c1b'; x.fillRect(bx, by, bw, bh);
      x.strokeStyle = 'rgba(90,110,100,0.4)'; x.lineWidth = 3; x.strokeRect(bx, by, bw, bh);
      for (var i = 1; i < 3; i++) {
        line(x, bx, by + (bh / 3) * i, bx + bw, by + (bh / 3) * i, 'rgba(0,0,0,0.6)', 3);
      }
      line(x, bx + bw * 0.18, by + 6, bx + bw * 0.18, by + bh / 3 - 6, 'rgba(0,0,0,0.95)', 4);
      line(x, bx + bw * 0.20, by + bh / 3 + 6, bx + bw * 0.20, by + (bh / 3) * 2 - 6, 'rgba(0,0,0,0.95)', 4);
      line(x, bx + bw * 0.22, by + (bh / 3) * 2 + 6, bx + bw * 0.22, by + bh - 6, 'rgba(0,0,0,0.95)', 4);
    })();
    // 칠판 낙서 흔적(읽히지 않는 분필 자국)
    streaks(x, w * 0.2, h * 0.16, 6, R, 'rgba(220,225,210,0.25)', true);
    // 먼지
    blots(x, w, h, 30, R, 'rgba(160,170,160,0.04)', 2, 8);
  };

  SCENES.infirmary = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#11151a'], [0.5, '#27303a'], [1, '#0e1114']]);
    x.fillRect(0, 0, w, h);
    // 바닥
    poly(x, [[0, h * 0.64], [w, h * 0.64], [w, h], [0, h]], lin(x, 0, h * 0.64, 0, h, [[0, '#1a1d1f'], [1, '#0a0c0d']]));
    line(x, 0, h * 0.64, w, h * 0.64, 'rgba(0,0,0,0.75)', 5);
    // 왼쪽 창문 + 달빛
    x.fillStyle = lin(x, 0, h * 0.12, 0, h * 0.46, [[0, '#0a1628'], [1, '#16263f']]);
    x.fillRect(w * 0.06, h * 0.12, w * 0.3, h * 0.34);
    x.strokeStyle = 'rgba(130,128,112,0.6)'; x.lineWidth = 5;
    x.strokeRect(w * 0.06, h * 0.12, w * 0.3, h * 0.34);
    line(x, w * 0.21, h * 0.12, w * 0.21, h * 0.46, 'rgba(130,128,112,0.55)', 3);
    line(x, w * 0.06, h * 0.29, w * 0.36, h * 0.29, 'rgba(130,128,112,0.55)', 3);
    glow(x, w * 0.2, h * 0.26, w * 0.5, '150,185,225', 0.14);
    // 찢어진 흰 커튼 (흔들림)
    x.save();
    x.fillStyle = 'rgba(200,202,196,0.50)';
    x.beginPath();
    x.moveTo(w * 0.36, h * 0.10);
    x.lineTo(w * 0.50, h * 0.10);
    x.bezierCurveTo(w * 0.44, h * 0.22, w * 0.52, h * 0.34, w * 0.43, h * 0.56);
    x.bezierCurveTo(w * 0.47, h * 0.44, w * 0.38, h * 0.34, w * 0.41, h * 0.22);
    x.closePath(); x.fill();
    x.fillStyle = 'rgba(200,202,196,0.34)';
    x.beginPath();
    x.moveTo(w * 0.80, h * 0.10); x.lineTo(w * 0.93, h * 0.10);
    x.bezierCurveTo(w * 0.86, h * 0.30, w * 0.92, h * 0.42, w * 0.85, h * 0.60);
    x.bezierCurveTo(w * 0.89, h * 0.44, w * 0.82, h * 0.30, w * 0.84, h * 0.20);
    x.closePath(); x.fill();
    x.restore();
    // 커튼 레일
    line(x, w * 0.03, h * 0.10, w * 0.97, h * 0.10, 'rgba(160,160,150,0.6)', 4);
    // 철제 침대 (중앙 왼쪽)
    (function () {
      var bx = w * 0.10, by = h * 0.56, bw = w * 0.60, bh = h * 0.22;
      // 매트리스/시트
      poly(x, [[bx + 18, by], [bx + bw, by + 8], [bx + bw - 6, by + bh * 0.55], [bx + 10, by + bh * 0.62]], lin(x, 0, by, 0, by + bh, [[0, '#8d8f88'], [1, '#4a4d4c']]));
      // 주름
      x.save(); x.strokeStyle = 'rgba(20,22,24,0.35)'; x.lineWidth = 2;
      for (var i = 0; i < 7; i++) {
        x.beginPath(); x.moveTo(bx + 30 + i * 36, by + 6 + R() * 10);
        x.quadraticCurveTo(bx + 46 + i * 36, by + bh * 0.3, bx + 28 + i * 38, by + bh * 0.52);
        x.stroke();
      }
      x.restore();
      // 베개
      ell(x, bx + 52, by + 22, 38, 16, -0.05, 'rgba(190,190,180,0.75)');
      // 철제 프레임
      x.strokeStyle = 'rgba(95,100,100,0.9)'; x.lineWidth = 6;
      x.beginPath(); x.moveTo(bx, by - 46); x.lineTo(bx, by + bh + 22); x.stroke();
      x.beginPath(); x.moveTo(bx + bw + 6, by - 22); x.lineTo(bx + bw + 6, by + bh + 8); x.stroke();
      x.beginPath(); x.moveTo(bx, by + bh + 8); x.lineTo(bx + bw + 6, by + bh - 4); x.stroke();
      x.beginPath(); x.moveTo(bx, by - 10); x.lineTo(bx + bw + 6, by + 0); x.stroke();
      // 철제 바 상단
      x.beginPath(); x.moveTo(bx, by - 46); x.lineTo(bx + 40, by - 46); x.stroke();
    })();
    // 약품장 (오른쪽 벽)
    (function () {
      var cx = w * 0.75, cy = h * 0.40, cw = w * 0.2, ch = h * 0.3;
      x.fillStyle = '#1a1e1e'; x.fillRect(cx, cy, cw, ch);
      x.strokeStyle = 'rgba(110,105,90,0.55)'; x.lineWidth = 4; x.strokeRect(cx, cy, cw, ch);
      for (var i = 1; i < 4; i++) line(x, cx, cy + (ch / 4) * i, cx + cw, cy + (ch / 4) * i, 'rgba(110,105,90,0.45)', 2);
      // 병 실루엣
      for (var j = 0; j < 6; j++) {
        x.fillStyle = 'rgba(120,140,130,0.25)';
        x.fillRect(cx + 10 + (j % 3) * 28, cy + 8 + Math.floor(j / 3) * (ch / 4), 12, 22);
      }
    })();
    // 거울 (벽 걸이) — fx01 트리거 지점
    (function () {
      var mx = w * 0.48, my = h * 0.16, mw = w * 0.22, mh = h * 0.2;
      x.fillStyle = 'rgba(40,44,48,0.9)'; x.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
      x.fillStyle = lin(x, mx, my, mx + mw, my + mh, [[0, '#2a3640'], [1, '#4a5560']]);
      x.fillRect(mx, my, mw, mh);
      cracks(x, mx + mw * 0.4, my + mh * 0.4, 9, R, w, h, 'rgba(220,230,235,0.5)', mw * 0.9);
      x.strokeStyle = 'rgba(15,15,18,0.8)'; x.lineWidth = 5; x.strokeRect(mx, my, mw, mh);
    })();
    // 바닥 타일
    x.save();
    for (var k = -3; k <= 3; k++) line(x, w * 0.5 + k * w * 0.2, h, w * 0.5 + k * w * 0.05, h * 0.64, 'rgba(190,200,200,0.06)', 1.2);
    x.restore();
    blots(x, w, h, 24, R, 'rgba(0,0,0,0.12)', 20, 80);
  };

  SCENES.hospital_ward = function (x, w, h, o) {
    var R = o.rnd, an = o.variant === 'anomaly';
    // 벽 (녹/회 톤)
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0c1010'], [0.34, '#39453f'], [0.62, '#2b3a34'], [1, '#0d1110']]);
    x.fillRect(0, 0, w, h);
    // 아래쪽 진한 녹색 페인트
    x.fillStyle = 'rgba(24, 52, 46, 0.55)'; x.fillRect(0, h * 0.50, w, h * 0.16);
    line(x, 0, h * 0.50, w, h * 0.50, 'rgba(0,0,0,0.5)', 3);
    // 바닥
    poly(x, [[0, h * 0.66], [w, h * 0.66], [w, h], [0, h]], lin(x, 0, h * 0.66, 0, h, [[0, '#141918'], [1, '#070909']]));

    // 천장 형광등 (눈부심 없이 초록빛)
    x.fillStyle = 'rgba(190,220,200,0.16)';
    x.fillRect(w * 0.30, h * 0.045, w * 0.4, h * 0.012);
    glow(x, w * 0.5, h * 0.07, w * 0.6, '150,210,180', 0.18);
    line(x, w * 0.5, h * 0.05, w * 0.5, h * 0.20, 'rgba(120,130,120,0.35)', 2);

    // 창문/병실 문 (뒷벽)
    for (var i = 0; i < 3; i++) {
      var bx = w * (0.10 + i * 0.30), by = h * 0.14, bw = w * 0.17, bh = h * 0.30;
      x.fillStyle = lin(x, bx, by, bx, by + bh, [[0, '#060b10'], [1, '#101a20']]);
      x.fillRect(bx, by, bw, bh);
      x.strokeStyle = 'rgba(100,105,96,0.5)'; x.lineWidth = 4; x.strokeRect(bx, by, bw, bh);
      line(x, bx + bw / 2, by, bx + bw / 2, by + bh, 'rgba(100,105,96,0.45)', 2.5);
      line(x, bx, by + bh * 0.5, bx + bw, by + bh * 0.5, 'rgba(100,105,96,0.45)', 2.5);
    }

    // 녹슨 철제 침대 3개 (왼쪽, 원근)
    function bed(cx, cy, s) {
      x.save();
      x.strokeStyle = 'rgba(120,104,82,0.85)'; x.lineWidth = 5 * s;
      x.beginPath(); x.moveTo(cx - 70 * s, cy - 40 * s); x.lineTo(cx - 70 * s, cy + 22 * s); x.stroke();
      x.beginPath(); x.moveTo(cx + 80 * s, cy - 26 * s); x.lineTo(cx + 80 * s, cy + 30 * s); x.stroke();
      x.beginPath(); x.moveTo(cx - 70 * s, cy - 6 * s); x.lineTo(cx + 80 * s, cy + 0); x.stroke();
      x.beginPath(); x.moveTo(cx - 70 * s, cy + 20 * s); x.lineTo(cx + 80 * s, cy + 28 * s); x.stroke();
      x.fillStyle = 'rgba(150,150,140,0.32)';
      x.beginPath(); x.moveTo(cx - 68 * s, cy - 6 * s); x.lineTo(cx + 78 * s, cy); x.lineTo(cx + 68 * s, cy + 18 * s); x.lineTo(cx - 62 * s, cy + 14 * s); x.closePath(); x.fill();
      x.restore();
    }
    bed(w * 0.20, h * 0.60, 0.95);
    bed(w * 0.30, h * 0.50, 0.68);
    bed(w * 0.40, h * 0.43, 0.46);

    // 휠체어 (중앙 오른쪽) — 이상현상 위치
    (function () {
      var cx = w * 0.62, cy = h * 0.58, s = 1.0;
      x.save();
      // 바퀴
      x.strokeStyle = 'rgba(95,100,96,0.9)'; x.lineWidth = 7 * s;
      x.beginPath(); x.arc(cx - 12 * s, cy + 30 * s, 42 * s, 0, PI2); x.stroke();
      x.lineWidth = 2.5 * s;
      for (var i = 0; i < 8; i++) {
        var a = i * PI2 / 8;
        x.beginPath(); x.moveTo(cx - 12 * s, cy + 30 * s); x.lineTo(cx - 12 * s + Math.cos(a) * 40 * s, cy + 30 * s + Math.sin(a) * 40 * s); x.stroke();
      }
      // 시트/등받이/손잡이
      x.fillStyle = 'rgba(30,34,32,0.95)';
      x.beginPath(); x.moveTo(cx - 30 * s, cy - 36 * s); x.lineTo(cx + 10 * s, cy - 30 * s); x.lineTo(cx + 14 * s, cy + 6 * s); x.lineTo(cx - 26 * s, cy + 2 * s); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx - 28 * s, cy + 2 * s); x.lineTo(cx + 36 * s, cy + 8 * s); x.lineTo(cx + 34 * s, cy + 16 * s); x.lineTo(cx - 28 * s, cy + 10 * s); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(95,100,96,0.9)'; x.lineWidth = 5 * s;
      x.beginPath(); x.moveTo(cx - 30 * s, cy - 36 * s); x.lineTo(cx - 44 * s, cy - 44 * s); x.stroke();
      x.beginPath(); x.moveTo(cx - 24 * s, cy + 10 * s); x.lineTo(cx - 40 * s, cy + 44 * s); x.stroke();
      x.beginPath(); x.moveTo(cx + 34 * s, cy + 14 * s); x.lineTo(cx + 44 * s, cy + 46 * s); x.stroke();
      x.restore();
    })();

    // 이상현상: 휠체어 옆 벽/천장에서 뻗은 비정상적으로 긴 팔 그림자
    if (an) {
      x.save();
      x.fillStyle = 'rgba(2,4,5,0.86)';
      x.beginPath();
      x.moveTo(w * 0.86, h * 0.06);            // 천장 모서리 시작
      x.bezierCurveTo(w * 0.70, h * 0.16, w * 0.80, h * 0.34, w * 0.60, h * 0.44);
      x.bezierCurveTo(w * 0.52, h * 0.50, w * 0.50, h * 0.56, w * 0.52, h * 0.62);
      x.lineTo(w * 0.56, h * 0.60);
      x.bezierCurveTo(w * 0.58, h * 0.52, w * 0.66, h * 0.48, w * 0.70, h * 0.40);
      x.bezierCurveTo(w * 0.80, h * 0.30, w * 0.78, h * 0.16, w * 0.92, h * 0.08);
      x.closePath(); x.fill();
      // 긴 손가락 4개
      x.strokeStyle = 'rgba(2,4,5,0.86)'; x.lineCap = 'round';
      var fa = [0.50, 0.52, 0.545, 0.57];
      for (var f = 0; f < 4; f++) {
        x.lineWidth = 5 - f * 0.4;
        x.beginPath();
        x.moveTo(w * (0.53 + f * 0.008), h * 0.60);
        x.quadraticCurveTo(w * fa[f], h * (0.655 + f * 0.006), w * (0.47 + f * 0.03), h * (0.68 + f * 0.012));
        x.stroke();
      }
      x.restore();
      glow(x, w * 0.58, h * 0.5, w * 0.3, '90,140,120', 0.07);
    }
    blots(x, w, h, 26, R, 'rgba(0,0,0,0.12)', 20, 90);
  };

  SCENES.hospital_corridor = function (x, w, h, o) {
    var R = o.rnd;
    var vpx = w * 0.5, fy0 = h * 0.36, fy1 = h * 0.54, fx0 = w * 0.40, fx1 = w * 0.60;
    // 벽/천장/바닥 기본 (아주 어둡게)
    poly(x, [[0, 0], [w, 0], [fx1, fy0], [fx0, fy0]], lin(x, 0, 0, 0, fy0, [[0, '#060a0a'], [1, '#101817']]));
    poly(x, [[0, h], [w, h], [fx1, fy1], [fx0, fy1]], lin(x, 0, fy1, 0, h, [[0, '#0b100f'], [1, '#151b19']]));
    poly(x, [[0, 0], [fx0, fy0], [fx0, fy1], [0, h]], lin(x, 0, 0, fx0, 0, [[0, '#18231f'], [1, '#070b0a']]));
    poly(x, [[w, 0], [fx1, fy0], [fx1, fy1], [w, h]], lin(x, w, 0, fx1, 0, [[0, '#161f1d'], [1, '#060909']]));

    // 막다른 벽 (끝)
    x.fillStyle = '#040706'; x.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    // 철문 (끝 벽)
    x.fillStyle = '#0d1211'; x.fillRect(vpx - (fx1 - fx0) * 0.32, fy0 + (fy1 - fy0) * 0.14, (fx1 - fx0) * 0.64, (fy1 - fy0) * 0.86);
    x.strokeStyle = 'rgba(80,100,90,0.4)'; x.lineWidth = 2; x.strokeRect(vpx - (fx1 - fx0) * 0.32, fy0 + (fy1 - fy0) * 0.14, (fx1 - fx0) * 0.64, (fy1 - fy0) * 0.86);

    // 비상구 초록 불빛
    var ex = vpx, ey = fy0 + 8;
    glow(x, ex, ey, w * 0.42, '70,255,150', 0.30);
    x.fillStyle = 'rgba(120,255,170,0.92)';
    x.fillRect(ex - 22, ey - 10, 44, 18);
    x.fillStyle = 'rgba(240,255,240,0.9)';
    x.fillRect(ex - 14, ey - 4, 8, 8); // 비상구 픽토그램(추상)
    x.fillRect(ex - 2, ey - 6, 14, 10);
    // 초록빛 반사 (바닥)
    x.fillStyle = rad(x, vpx, h * 0.72, 0, w * 0.5, [[0, 'rgba(70,220,140,0.13)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(0, h * 0.54, w, h * 0.46);

    // 양쪽 문
    function door(side, t0, t1) {
      function wx(t) { return side === 'L' ? lerp(0, fx0, t) : lerp(w, fx1, t); }
      function wy(t, v) { return lerp(lerp(0, fy0, t), lerp(h, fy1, t), v); }
      poly(x, [[wx(t0), wy(t0, 0.36)], [wx(t1), wy(t1, 0.36)], [wx(t1), wy(t1, 0.985)], [wx(t0), wy(t0, 0.985)]], '#050807');
      x.strokeStyle = 'rgba(86,98,88,0.5)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(wx(t0), wy(t0, 0.36)); x.lineTo(wx(t1), wy(t1, 0.36)); x.lineTo(wx(t1), wy(t1, 0.985)); x.stroke();
    }
    door('L', 0.14, 0.30); door('L', 0.50, 0.60);
    door('R', 0.16, 0.32); door('R', 0.52, 0.62);

    // 깨진 타일 바닥
    x.save();
    for (var k = -3; k <= 3; k++) line(x, w * 0.5 + k * w * 0.2, h, vpx + k * (fx1 - fx0) * 0.25, fy1, 'rgba(190,220,205,0.06)', 1.2);
    x.strokeStyle = 'rgba(200,225,210,0.12)'; x.lineWidth = 1;
    for (var i = 0; i < 14; i++) {
      var px = w * (0.1 + R() * 0.8), py = h * (0.62 + R() * 0.35);
      x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 3; s++) { x.lineTo(px + (R() - 0.5) * 90, py + (R() - 0.5) * 30); }
      x.stroke();
    }
    x.restore();

    // 천장에 매달린 전선
    x.save(); x.strokeStyle = 'rgba(0,0,0,0.8)'; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(w * 0.42, 0); x.quadraticCurveTo(w * 0.44, h * 0.14, w * 0.46, h * 0.10); x.stroke();
    x.beginPath(); x.moveTo(w * 0.60, 0); x.quadraticCurveTo(w * 0.58, h * 0.18, w * 0.56, h * 0.12); x.stroke();
    x.restore();
    // 천장등 꺼진 상태
    line(x, vpx - w * 0.12, h * 0.06, vpx + w * 0.12, h * 0.06, 'rgba(90,110,100,0.35)', 3);
    blots(x, w, h, 22, R, 'rgba(0,0,0,0.14)', 20, 90);
  };

  SCENES.hospital_waitroom = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0c1112'], [0.4, '#2f3c38'], [0.7, '#22302c'], [1, '#0b0f0e']]);
    x.fillRect(0, 0, w, h);
    poly(x, [[0, h * 0.68], [w, h * 0.68], [w, h], [0, h]], lin(x, 0, h * 0.68, 0, h, [[0, '#121716'], [1, '#060809']]));
    line(x, 0, h * 0.68, w, h * 0.68, 'rgba(0,0,0,0.7)', 4);
    // 천장등 (깜빡이는 여운)
    glow(x, w * 0.5, h * 0.10, w * 0.55, '170,220,195', 0.22);
    x.fillStyle = 'rgba(200,230,210,0.45)'; x.fillRect(w * 0.30, h * 0.075, w * 0.4, h * 0.012);

    // 약품장 (왼쪽)
    (function () {
      var cx = w * 0.05, cy = h * 0.22, cw = w * 0.34, ch = h * 0.42;
      x.fillStyle = '#161b1a'; x.fillRect(cx, cy, cw, ch);
      x.strokeStyle = 'rgba(105,100,86,0.55)'; x.lineWidth = 5; x.strokeRect(cx, cy, cw, ch);
      for (var i = 1; i < 5; i++) line(x, cx, cy + (ch / 5) * i, cx + cw, cy + (ch / 5) * i, 'rgba(105,100,86,0.45)', 2.5);
      line(x, cx + cw / 2, cy, cx + cw / 2, cy + ch, 'rgba(105,100,86,0.4)', 2.5);
      for (var j = 0; j < 12; j++) {
        x.fillStyle = 'rgba(110,140,125,0.24)';
        var bxx = cx + 12 + (j % 4) * (cw / 4.4), byy = cy + 10 + Math.floor(j / 4) * (ch / 5);
        x.fillRect(bxx, byy, 14, 24);
      }
      // 열린 약품장 문
      line(x, cx + cw, cy, cx + cw + 18, cy + 12, 'rgba(120,115,98,0.7)', 3);
    })();

    // 금 간 거울 (오른쪽 벽)
    (function () {
      var mx = w * 0.50, my = h * 0.13, mw = w * 0.38, mh = h * 0.30;
      x.fillStyle = 'rgba(36,40,42,0.95)'; x.fillRect(mx - 8, my - 8, mw + 16, mh + 16);
      x.fillStyle = lin(x, mx, my, mx + mw, my + mh, [[0, '#1d2a33'], [0.5, '#39454e'], [0.75, '#28333b'], [1, '#161f26']]);
      x.fillRect(mx, my, mw, mh);
      // 거울 속 어렴풋한 실루엣
      x.fillStyle = 'rgba(4,6,8,0.62)';
      ell(x, mx + mw * 0.55, my + mh * 0.44, mw * 0.10, mh * 0.17, 0, 'rgba(4,6,8,0.62)');
      poly(x, [[mx + mw * 0.34, my + mh], [mx + mw * 0.42, my + mh * 0.58], [mx + mw * 0.68, my + mh * 0.58], [mx + mw * 0.78, my + mh]], 'rgba(4,6,8,0.58)');
      cracks(x, mx + mw * 0.38, my + mh * 0.36, 11, R, w, h, 'rgba(220,232,238,0.55)', mw * 1.0);
      x.strokeStyle = 'rgba(10,10,12,0.9)'; x.lineWidth = 6; x.strokeRect(mx, my, mw, mh);
    })();

    // 대기 의자 줄 (하단)
    for (var c = 0; c < 4; c++) {
      var sx = w * (0.06 + c * 0.24), sy = h * 0.58, sw = w * 0.18, sh = h * 0.10;
      x.fillStyle = 'rgba(20,34,32,0.95)';
      x.fillRect(sx, sy, sw, sh * 0.35);
      x.fillRect(sx + 4, sy - sh * 0.8, sw - 8, sh * 0.85);
      x.strokeStyle = 'rgba(90,105,98,0.6)'; x.lineWidth = 3.5;
      x.strokeRect(sx, sy, sw, sh * 0.35);
      line(x, sx + 6, sy + sh * 0.35, sx + 6, sy + sh * 1.3, 'rgba(90,105,98,0.6)', 3.5);
      line(x, sx + sw - 6, sy + sh * 0.35, sx + sw - 6, sy + sh * 1.3, 'rgba(90,105,98,0.6)', 3.5);
    }
    // 바닥 타일
    x.save();
    for (var k = -2; k <= 2; k++) line(x, w * 0.5 + k * w * 0.22, h, w * 0.5 + k * w * 0.06, h * 0.68, 'rgba(190,210,200,0.06)', 1.2);
    x.restore();
    blots(x, w, h, 26, R, 'rgba(0,0,0,0.12)', 20, 90);
  };

  SCENES.house_living = function (x, w, h, o) {
    var R = o.rnd, an = o.variant === 'anomaly';
    // 벽 (누런 벽지)
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0d0b08'], [0.18, '#5a4c32'], [0.62, '#4a3e29'], [1, '#120e09']]);
    x.fillRect(0, 0, w, h);
    // 벽지 세로 이음새 + 벗겨진 자국
    for (var i = 1; i < 9; i++) line(x, (w / 9) * i, h * 0.14, (w / 9) * i, h * 0.64, 'rgba(20,14,8,0.35)', 1.5);
    for (var j = 0; j < 8; j++) {
      var px = R() * w, py = h * (0.18 + R() * 0.38), pw = 20 + R() * 50, ph = 30 + R() * 70;
      x.fillStyle = 'rgba(120,102,70,0.20)';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + pw, py + 8); x.lineTo(px + pw * 0.7, py + ph); x.lineTo(px + 6, py + ph * 0.8); x.closePath(); x.fill();
    }
    // 천장 (서까래)
    poly(x, [[0, 0], [w, 0], [w, h * 0.14], [0, h * 0.14]], '#0b0907');
    line(x, 0, h * 0.14, w, h * 0.14, 'rgba(0,0,0,0.85)', 8);
    for (var b = 0; b < 5; b++) line(x, w * (0.06 + b * 0.22), 0, w * (0.1 + b * 0.22), h * 0.14, 'rgba(40,30,18,0.9)', 12);
    // 바닥 (장판)
    poly(x, [[0, h * 0.64], [w, h * 0.64], [w, h], [0, h]], lin(x, 0, h * 0.64, 0, h, [[0, '#241b10'], [1, '#0d0905']]));
    line(x, 0, h * 0.64, w, h * 0.64, 'rgba(0,0,0,0.8)', 4);
    // 찢어진 장판 자국
    for (var t = 0; t < 6; t++) {
      var tx = R() * w * 0.8, ty = h * (0.68 + R() * 0.26);
      x.fillStyle = 'rgba(110,95,64,0.25)';
      x.beginPath(); x.ellipse(tx, ty, 30 + R() * 55, 8 + R() * 16, R() * 0.6, 0, PI2); x.fill();
    }

    // 나무 장롱 (왼쪽) — 이상현상 위치
    (function () {
      var cx = w * 0.03, cy = h * 0.17, cw = w * 0.36, ch = h * 0.66;
      x.fillStyle = lin(x, cx, cy, cx + cw, cy, [[0, '#3a2a18'], [0.5, '#2a1e12'], [1, '#1a120a']]);
      x.fillRect(cx, cy, cw, ch);
      // 장식 상단
      x.fillStyle = '#241809'; x.fillRect(cx - 8, cy - 14, cw + 16, 18);
      x.fillStyle = '#2f2212'; x.fillRect(cx - 4, cy + ch, cw + 8, 14);
      // 문 2짝
      x.strokeStyle = 'rgba(12,8,4,0.9)'; x.lineWidth = 4;
      x.strokeRect(cx + 6, cy + 10, cw / 2 - 10, ch - 22);
      x.strokeRect(cx + cw / 2 + 4, cy + 10, cw / 2 - 10, ch - 22);
      line(x, cx + cw / 2, cy + 6, cx + cw / 2, cy + ch - 6, 'rgba(8,5,2,0.95)', 5);
      // 나뭇결
      x.save(); x.strokeStyle = 'rgba(90,70,44,0.22)'; x.lineWidth = 1.5;
      for (var i = 0; i < 10; i++) { x.beginPath(); x.moveTo(cx + 12 + i * 14, cy + 16); x.quadraticCurveTo(cx + 20 + i * 14, cy + ch * 0.5, cx + 10 + i * 14, cy + ch - 16); x.stroke(); }
      x.restore();
      // 손잡이
      ell(x, cx + cw / 2 - 12, cy + ch * 0.5, 5, 9, 0, 'rgba(150,130,90,0.7)');
      ell(x, cx + cw / 2 + 12, cy + ch * 0.5, 5, 9, 0, 'rgba(150,130,90,0.7)');

      if (an) {
        // 살짝 열린 장롱 틈 + 하얀 손가락 + 빛나는 두 눈
        var gx = cx + cw / 2 - 16, gy = cy + 30, gw = 30, gh = ch - 60;
        x.fillStyle = '#050403'; x.fillRect(gx, gy, gw, gh);
        // 틈 안쪽 옅은 빛
        glow(x, gx + gw / 2, gy + gh * 0.30, gw * 2.2, '200,205,190', 0.22);
        // 눈 2개
        glow(x, gx + gw * 0.30, gy + gh * 0.26, gw * 0.8, '240,240,220', 0.8);
        glow(x, gx + gw * 0.70, gy + gh * 0.27, gw * 0.8, '240,240,220', 0.8);
        ell(x, gx + gw * 0.30, gy + gh * 0.26, 4, 4, 0, 'rgba(245,245,225,0.95)');
        ell(x, gx + gw * 0.70, gy + gh * 0.27, 4, 4, 0, 'rgba(245,245,225,0.95)');
        // 창백한 얼굴 일부
        x.fillStyle = 'rgba(178,186,175,0.42)';
        x.fillRect(gx + 4, gy + gh * 0.30, gw - 8, gh * 0.22);
        // 하얀 손가락 4개가 틈 모서리를 감싸쥠
        x.save(); x.strokeStyle = 'rgba(214,216,206,0.95)'; x.lineCap = 'round'; x.lineWidth = 5;
        for (var f = 0; f < 4; f++) {
          x.beginPath();
          x.moveTo(gx + gw - 2, gy + gh * (0.46 + f * 0.075));
          x.quadraticCurveTo(gx + gw + 22, gy + gh * (0.44 + f * 0.075), gx + gw + 30, gy + gh * (0.50 + f * 0.075));
          x.stroke();
        }
        x.restore();
      }
    })();

    // 벽시계 / 액자 / 낡은 선반 (오른쪽)
    (function () {
      var sx = w * 0.62, sy = h * 0.34, sw = w * 0.30, sh = h * 0.03;
      x.fillStyle = '#241809'; x.fillRect(sx, sy, sw, sh);
      x.fillStyle = 'rgba(70,58,38,0.8)'; x.fillRect(sx, sy - 2, sw, 4);
      // 액자
      x.strokeStyle = 'rgba(60,44,24,0.9)'; x.lineWidth = 5;
      x.strokeRect(w * 0.64, h * 0.16, w * 0.14, h * 0.12);
      x.fillStyle = 'rgba(16,14,12,0.9)'; x.fillRect(w * 0.64 + 4, h * 0.16 + 4, w * 0.14 - 8, h * 0.12 - 8);
      // 꺼진 백열전구
      line(x, w * 0.5, 0, w * 0.5, h * 0.09, 'rgba(10,8,6,0.9)', 2.5);
      ell(x, w * 0.5, h * 0.105, 9, 12, 0, 'rgba(90,82,60,0.5)');
    })();

    if (an) {
      // 이상현상 전조: 방 안 공기가 탁해짐
      x.fillStyle = rad(x, w * 0.22, h * 0.5, 0, w * 0.7, [[0, 'rgba(120,130,115,0.07)'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(0, 0, w, h);
    }
    blots(x, w, h, 26, R, 'rgba(0,0,0,0.12)', 20, 90);
  };

  SCENES.house_kitchen = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0b0d0c'], [0.25, '#3b4038'], [0.62, '#2f342e'], [1, '#0a0c0b']]);
    x.fillRect(0, 0, w, h);
    poly(x, [[0, h * 0.66], [w, h * 0.66], [w, h], [0, h]], lin(x, 0, h * 0.66, 0, h, [[0, '#171a17'], [1, '#070908']]));
    line(x, 0, h * 0.66, w, h * 0.66, 'rgba(0,0,0,0.8)', 4);
    // 벽 타일 (초록빛 타일)
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 7; c++) {
        var tx = w * 0.02 + c * w * 0.14, ty = h * 0.20 + r * h * 0.075;
        x.strokeStyle = 'rgba(110,120,105,0.22)'; x.lineWidth = 1.5;
        if (tx + w * 0.13 < w * 0.72) x.strokeRect(tx, ty, w * 0.13, h * 0.07);
      }
    }
    // 창문 (왼쪽 위)
    x.fillStyle = lin(x, 0, h * 0.10, 0, h * 0.30, [[0, '#0a1422'], [1, '#141f30']]);
    x.fillRect(w * 0.06, h * 0.10, w * 0.26, h * 0.20);
    x.strokeStyle = 'rgba(110,108,96,0.6)'; x.lineWidth = 4; x.strokeRect(w * 0.06, h * 0.10, w * 0.26, h * 0.20);
    line(x, w * 0.19, h * 0.10, w * 0.19, h * 0.30, 'rgba(110,108,96,0.5)', 3);
    glow(x, w * 0.19, h * 0.20, w * 0.35, '150,180,215', 0.10);

    // 싱크대 (왼쪽 아래) + 곰팡이
    (function () {
      var sx = w * 0.02, sy = h * 0.44, sw = w * 0.44, sh = h * 0.22;
      x.fillStyle = '#20241f'; x.fillRect(sx, sy, sw, sh);
      x.strokeStyle = 'rgba(120,112,92,0.55)'; x.lineWidth = 4; x.strokeRect(sx, sy, sw, sh);
      // 개수대 홈
      x.fillStyle = '#0b0e0c'; x.fillRect(sx + 20, sy + 16, sw * 0.55, sh * 0.55);
      x.strokeStyle = 'rgba(130,125,105,0.6)'; x.lineWidth = 3; x.strokeRect(sx + 20, sy + 16, sw * 0.55, sh * 0.55);
      // 수도꼭지
      x.strokeStyle = 'rgba(120,110,90,0.85)'; x.lineWidth = 6;
      x.beginPath(); x.moveTo(sx + 60, sy + 16); x.lineTo(sx + 60, sy - 10); x.quadraticCurveTo(sx + 60, sy - 26, sx + 86, sy - 22); x.stroke();
      // 곰팡이 얼룩
      for (var m = 0; m < 14; m++) {
        ell(x, sx + 10 + R() * sw, sy + R() * sh, 8 + R() * 26, 6 + R() * 18, R() * 3, 'rgba(40,70,40,' + (0.15 + R() * 0.25) + ')');
      }
      // 싱크대 아래 문 (열린 듯)
      x.strokeStyle = 'rgba(100,94,78,0.4)'; x.lineWidth = 3;
      line(x, sx + sw * 0.5, sy + 8, sx + sw * 0.5, sy + sh - 6, 'rgba(100,94,78,0.4)', 3);
    })();

    // 깨진 그릇 / 찻잔 조각 (바닥)
    for (var g = 0; g < 12; g++) {
      var px = w * (0.08 + R() * 0.55), py = h * (0.72 + R() * 0.2);
      x.fillStyle = 'rgba(190,190,175,' + (0.25 + R() * 0.3) + ')';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 12 + R() * 16, py + (R() - 0.5) * 12); x.lineTo(px + 6 + R() * 12, py + 10 + R() * 10); x.closePath(); x.fill();
    }

    // 열린 문 너머 암흑 (오른쪽) — js06/숨소리 트리거 지점
    (function () {
      var dx = w * 0.70, dy = h * 0.14, dw = w * 0.27, dh = h * 0.66;
      x.fillStyle = '#020303'; x.fillRect(dx, dy, dw, dh);
      x.strokeStyle = 'rgba(98,88,68,0.85)'; x.lineWidth = 7; x.strokeRect(dx, dy, dw, dh);
      // 문짝 (활짝 열림)
      poly(x, [[dx + dw, dy], [dx + dw + w * 0.09, dy + 20], [dx + dw + w * 0.09, dy + dh - 16], [dx + dw, dy + dh]], '#14110c');
      x.strokeStyle = 'rgba(98,88,68,0.5)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(dx + dw, dy); x.lineTo(dx + dw + w * 0.09, dy + 20); x.lineTo(dx + dw + w * 0.09, dy + dh - 16); x.lineTo(dx + dw, dy + dh); x.stroke();
      // 어둠 속 옅은 숨결 안개
      x.fillStyle = rad(x, dx + dw * 0.5, dy + dh * 0.55, 0, dw * 0.9, [[0, 'rgba(160,175,165,0.10)'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(dx - 30, dy, dw + 60, dh);
      // 문턱의 아주 희미한 그림자
      x.fillStyle = 'rgba(0,0,0,0.7)';
      ell(x, dx + dw * 0.5, dy + dh - 6, dw * 0.5, 12, 0, 'rgba(0,0,0,0.7)');
    })();
    // 냄비 (주방 바닥)
    ell(x, w * 0.30, h * 0.70, 44, 16, 0, 'rgba(24,24,22,0.9)', 'rgba(110,100,82,0.4)', 3);
    ell(x, w * 0.30, h * 0.685, 44, 14, 0, 'rgba(40,40,36,0.9)');
    blots(x, w, h, 26, R, 'rgba(0,0,0,0.13)', 20, 90);
  };

  SCENES.boiler = function (x, w, h, o) {
    var R = o.rnd;
    // 콘크리트 지하
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0a0907'], [0.3, '#2c2820'], [0.68, '#25221b'], [1, '#0a0907']]);
    x.fillRect(0, 0, w, h);
    poly(x, [[0, h * 0.68], [w, h * 0.68], [w, h], [0, h]], lin(x, 0, h * 0.68, 0, h, [[0, '#1a1712'], [1, '#080705']]));

    // 벽돌/콘크리트 블록 라인
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2;
    for (var r = 0; r < 6; r++) line(x, 0, h * (0.2 + r * 0.085), w, h * (0.2 + r * 0.085), 'rgba(0,0,0,0.3)', 2);
    for (var c = 0; c < 7; c++) line(x, w * (c / 7), h * 0.2, w * (c / 7), h * 0.7, 'rgba(0,0,0,0.22)', 2);

    // 대형 배관 (천장 가로 + 좌우 세로)
    function pipe(x0, y0, x1, y1, th, col) {
      x.save();
      x.lineCap = 'butt';
      x.strokeStyle = col || '#3f2e1e'; x.lineWidth = th;
      x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      x.strokeStyle = 'rgba(180,140,90,0.20)'; x.lineWidth = th * 0.22;
      x.beginPath(); x.moveTo(x0, y0 - th * 0.28); x.lineTo(x1, y1 - th * 0.28); x.stroke();
      x.restore();
    }
    pipe(0, h * 0.13, w, h * 0.16, 26);
    pipe(0, h * 0.21, w * 0.72, h * 0.23, 16, '#33261a');
    pipe(w * 0.07, 0, w * 0.07, h, 22, '#3a2b1c');
    pipe(w * 0.93, 0, w * 0.93, h * 0.72, 18, '#33261a');
    pipe(w * 0.07, h * 0.22, w * 0.30, h * 0.22, 16, '#3a2b1c');
    // 플랜지(이음쇠)
    for (var f = 0; f < 4; f++) {
      x.fillStyle = 'rgba(90,64,38,0.9)';
      x.fillRect(w * (0.1 + f * 0.24), h * 0.13 - 4, 20, 34);
    }
    // 녹 얼룩
    for (var ru = 0; ru < 16; ru++) {
      ell(x, R() * w, h * (0.12 + R() * 0.5), 8 + R() * 24, 6 + R() * 18, R() * 3, 'rgba(90,48,20,' + (0.12 + R() * 0.22) + ')');
    }

    // 보일러 탱크 (오른쪽)
    (function () {
      var bx = w * 0.68, by = h * 0.30, bw = w * 0.26, bh = h * 0.40;
      x.fillStyle = lin(x, bx, by, bx + bw, by, [[0, '#2c241b'], [0.45, '#42362a'], [1, '#1b1611']]);
      x.fillRect(bx, by, bw, bh);
      x.strokeStyle = 'rgba(110,84,52,0.5)'; x.lineWidth = 4; x.strokeRect(bx, by, bw, bh);
      for (var i = 1; i < 4; i++) line(x, bx, by + (bh / 4) * i, bx + bw, by + (bh / 4) * i, 'rgba(0,0,0,0.5)', 3);
      // 압력계
      ell(x, bx + bw * 0.5, by + bh * 0.2, 16, 16, 0, 'rgba(16,14,10,0.95)', 'rgba(140,120,80,0.7)', 3);
    })();

    // 철문 (중앙 뒤) — 최종 탈출구
    (function () {
      var gx = w * 0.26, gy = h * 0.30, gw = w * 0.40, gh = h * 0.40;
      x.fillStyle = '#0b0c0b'; x.fillRect(gx, gy, gw, gh);
      x.strokeStyle = 'rgba(110,100,80,0.8)'; x.lineWidth = 7; x.strokeRect(gx, gy, gw, gh);
      line(x, gx + gw / 2, gy, gx + gw / 2, gy + gh, 'rgba(110,100,80,0.8)', 5);
      // 격자 창살
      for (var i = 1; i < 4; i++) line(x, gx + (gw / 4) * i, gy + 8, gx + (gw / 4) * i, gy + gh - 8, 'rgba(60,56,44,0.7)', 3);
      for (var j = 1; j < 5; j++) line(x, gx + 8, gy + (gh / 5) * j, gx + gw - 8, gy + (gh / 5) * j, 'rgba(60,56,44,0.7)', 3);
      // 자물쇠/빗장
      x.fillStyle = 'rgba(120,100,60,0.85)'; x.fillRect(gx + gw / 2 - 26, gy + gh * 0.46, 52, 14);
    })();

    // 백열전구 (노란 불빛 — 깜빡임 연출은 게임 렌더러가 담당)
    var lx = w * 0.5, ly = h * 0.16;
    line(x, lx, 0, lx, ly - 12, 'rgba(0,0,0,0.9)', 3);
    glow(x, lx, ly, w * 0.62, '255,205,110', 0.42);
    ell(x, lx, ly, 11, 14, 0, 'rgba(255,235,170,0.95)');

    // 증기 (연기 층)
    for (var s = 0; s < 9; s++) {
      var sx = w * (0.05 + R() * 0.9), sy = h * (0.45 + R() * 0.45);
      x.fillStyle = rad(x, sx, sy, 0, 90 + R() * 120, [[0, 'rgba(190,195,185,' + (0.05 + R() * 0.07) + ')'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(sx - 220, sy - 220, 440, 440);
    }
    // 바닥 배수 그릇
    ell(x, w * 0.5, h * 0.86, 90, 22, 0, 'rgba(8,8,7,0.9)', 'rgba(80,72,56,0.4)', 3);

    // 밸브 3개 (게임 hotspots와 같은 대략 위치: 좌 .20/.42, 우 .78/.46, 상 .48/.30) — 시각 힌트
    function valve(vx, vy, s) {
      x.save();
      x.strokeStyle = 'rgba(150,120,70,0.9)'; x.lineWidth = 6 * s;
      x.beginPath(); x.arc(vx, vy, 22 * s, 0, PI2); x.stroke();
      for (var i = 0; i < 4; i++) {
        var a = i * Math.PI / 4;
        x.beginPath(); x.moveTo(vx - Math.cos(a) * 22 * s, vy - Math.sin(a) * 22 * s); x.lineTo(vx + Math.cos(a) * 22 * s, vy + Math.sin(a) * 22 * s); x.stroke();
      }
      ell(x, vx, vy, 7 * s, 7 * s, 0, 'rgba(190,160,90,0.9)');
      x.restore();
    }
    valve(w * 0.20, h * 0.42, 1.0);
    valve(w * 0.78, h * 0.46, 0.95);
    valve(w * 0.48, h * 0.30, 0.85);
    blots(x, w, h, 24, R, 'rgba(0,0,0,0.14)', 20, 90);
  };

  /* ---- 확장 5~8구역 planned 배경 ---- */
  SCENES.subway = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#05080c'], [0.3, '#141c24'], [0.62, '#0f161d'], [1, '#050708']]);
    x.fillRect(0, 0, w, h);
    // 승강장 바닥 + 노란 안전선
    poly(x, [[0, h * 0.66], [w, h * 0.66], [w, h], [0, h]], lin(x, 0, h * 0.66, 0, h, [[0, '#14181b'], [1, '#080a0c']]));
    line(x, w * 0.0, h * 0.70, w * 1.0, h * 0.78, 'rgba(180,150,40,0.55)', 8);
    // 기둥 3개
    for (var i = 0; i < 3; i++) {
      var px = w * (0.10 + i * 0.34), pw = w * 0.07;
      x.fillStyle = 'rgba(40,48,54,0.95)'; x.fillRect(px, h * 0.10, pw, h * 0.62);
      x.fillStyle = 'rgba(70,82,90,0.35)'; x.fillRect(px, h * 0.10, pw * 0.3, h * 0.62);
    }
    // 터널 입구 (칠흑)
    x.fillStyle = '#010203'; x.fillRect(w * 0.56, h * 0.30, w * 0.44, h * 0.36);
    x.strokeStyle = 'rgba(90,100,108,0.5)'; x.lineWidth = 6; x.beginPath(); x.arc(w * 0.72, h * 0.48, w * 0.24, Math.PI, 0); x.stroke();
    // 천장 조명 1개
    glow(x, w * 0.3, h * 0.08, w * 0.45, '190,220,235', 0.25);
    x.fillStyle = 'rgba(220,235,240,0.7)'; x.fillRect(w * 0.18, h * 0.055, w * 0.24, h * 0.012);
    // 터널 안 희미한 불빛 2개
    glow(x, w * 0.70, h * 0.50, 16, '230,210,140', 0.5);
    glow(x, w * 0.76, h * 0.50, 16, '230,210,140', 0.5);
    blots(x, w, h, 24, R, 'rgba(0,0,0,0.15)', 20, 90);
  };
  SCENES.amusement = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#05060d'], [0.45, '#141a2e'], [0.65, '#2a2438'], [1, '#08070c']]);
    x.fillRect(0, 0, w, h);
    // 관람차 실루엣
    var cx = w * 0.56, cy = h * 0.36, r = w * 0.32;
    x.strokeStyle = 'rgba(20,22,30,0.95)'; x.lineWidth = 8;
    x.beginPath(); x.arc(cx, cy, r, 0, PI2); x.stroke();
    x.lineWidth = 4;
    for (var i = 0; i < 12; i++) {
      var a = i * PI2 / 12;
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke();
      x.fillStyle = 'rgba(25,26,34,0.95)';
      x.fillRect(cx + Math.cos(a) * r - 10, cy + Math.sin(a) * r - 8, 20, 18);
    }
    // 지지대
    x.lineWidth = 10;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - r * 0.5, h * 0.72); x.moveTo(cx, cy); x.lineTo(cx + r * 0.5, h * 0.72); x.stroke();
    // 달
    glow(x, w * 0.2, h * 0.16, w * 0.3, '210,220,240', 0.3);
    ell(x, w * 0.2, h * 0.16, 26, 26, 0, 'rgba(215,220,230,0.75)');
    // 천막·입구 실루엣
    poly(x, [[0, h * 0.72], [w * 0.25, h * 0.58], [w * 0.42, h * 0.72]], 'rgba(12,12,18,0.96)');
    poly(x, [[w * 0.5, h * 0.72], [w * 0.72, h * 0.62], [w, h * 0.74], [w, h], [w * 0.5, h]], 'rgba(8,8,12,0.96)');
    poly(x, [[0, h * 0.72], [w, h * 0.76], [w, h], [0, h]], 'rgba(7,7,10,0.98)');
    blots(x, w, h, 22, R, 'rgba(0,0,0,0.16)', 20, 90);
  };
  SCENES.tunnel = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = '#030405'; x.fillRect(0, 0, w, h);
    // 터널 아치 링 (원근)
    for (var i = 0; i < 6; i++) {
      var s = 1 - i * 0.14;
      x.strokeStyle = 'rgba(' + (70 - i * 8) + ',' + (72 - i * 8) + ',' + (66 - i * 8) + ',0.6)';
      x.lineWidth = 14 * s;
      x.beginPath(); x.ellipse(w * 0.5, h * 0.48, w * 0.52 * s, h * 0.42 * s, 0, Math.PI, 0); x.stroke();
      x.beginPath(); x.moveTo(w * 0.5 - w * 0.52 * s, h * 0.48); x.lineTo(w * 0.5 - w * 0.52 * s, h * 0.9); x.stroke();
      x.beginPath(); x.moveTo(w * 0.5 + w * 0.52 * s, h * 0.48); x.lineTo(w * 0.5 + w * 0.52 * s, h * 0.9); x.stroke();
    }
    // 끝의 희미한 불빛
    glow(x, w * 0.5, h * 0.47, w * 0.16, '230,215,170', 0.5);
    // 도로 중앙선
    x.strokeStyle = 'rgba(170,160,110,0.35)'; x.lineWidth = 5;
    x.setLineDash([26, 30]);
    x.beginPath(); x.moveTo(w * 0.5, h * 0.94); x.lineTo(w * 0.5, h * 0.56); x.stroke();
    x.setLineDash([]);
    poly(x, [[0, h * 0.86], [w, h * 0.86], [w, h], [0, h]], 'rgba(10,10,10,0.7)');
    blots(x, w, h, 22, R, 'rgba(0,0,0,0.16)', 20, 90);
  };
  SCENES.garage = function (x, w, h, o) {
    var R = o.rnd;
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#07090b'], [0.35, '#1b2125'], [0.66, '#161b1e'], [1, '#060708']]);
    x.fillRect(0, 0, w, h);
    // 천장 배관
    for (var p = 0; p < 4; p++) line(x, 0, h * (0.06 + p * 0.035), w, h * (0.07 + p * 0.035), 'rgba(70,76,80,0.7)', 8 - p);
    // 기둥 줄
    for (var i = 0; i < 4; i++) {
      var s = 1 - i * 0.16, px = w * 0.12 + i * w * 0.02, pw = w * 0.14 * s, ph = h * 0.5 * s, py = h * 0.2 + i * h * 0.03;
      x.fillStyle = 'rgba(44,50,54,0.95)'; x.fillRect(px, py, pw, ph);
      x.fillStyle = 'rgba(160,140,50,0.5)'; x.fillRect(px, py + ph * 0.55, pw, ph * 0.12);
      x.fillRect(px + w * 0.5, py, pw, ph);
    }
    // 바닥 주차선
    x.strokeStyle = 'rgba(170,170,150,0.25)'; x.lineWidth = 4;
    for (var k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(w * 0.5 + k * w * 0.2, h); x.lineTo(w * 0.5 + k * w * 0.06, h * 0.66); x.stroke(); }
    // 엘리베이터 불빛 (먼 곳)
    glow(x, w * 0.62, h * 0.40, w * 0.22, '230,200,120', 0.45);
    x.fillStyle = 'rgba(230,210,150,0.8)'; x.fillRect(w * 0.58, h * 0.30, w * 0.08, h * 0.12);
    x.fillStyle = 'rgba(300,20,20,0.2)';
    blots(x, w, h, 22, R, 'rgba(0,0,0,0.15)', 20, 90);
  };

  SCENES.dawn = function (x, w, h, o) {
    var R = o.rnd || rng(210);
    // 새벽 하늘
    x.fillStyle = lin(x, 0, 0, 0, h * 0.66, [[0, '#081326'], [0.42, '#1b2c48'], [0.72, '#6e5668'], [0.9, '#c9835e'], [1, '#e8a878']]);
    x.fillRect(0, 0, w, h * 0.66);
    // 지평선 안개
    x.fillStyle = lin(x, 0, h * 0.52, 0, h * 0.68, [[0, 'rgba(232,190,150,0)'], [1, 'rgba(232,190,150,0.35)']]);
    x.fillRect(0, h * 0.52, w, h * 0.18);
    // 학교 건물 실루엣 (왼쪽)
    x.fillStyle = '#0a0d12';
    x.fillRect(0, h * 0.40, w * 0.30, h * 0.26);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      x.fillStyle = r === 1 && c === 2 ? 'rgba(220,150,90,0.35)' : 'rgba(4,6,9,0.9)';
      x.fillRect(w * 0.04 + c * w * 0.08, h * (0.44 + r * 0.07), w * 0.05, h * 0.04);
    }
    // 정문 기둥과 철문 (중앙 오른쪽)
    x.fillStyle = '#07090c';
    x.fillRect(w * 0.36, h * 0.46, w * 0.045, h * 0.28);
    x.fillRect(w * 0.74, h * 0.46, w * 0.045, h * 0.28);
    x.fillRect(w * 0.36, h * 0.46, w * 0.425, h * 0.022);
    // 철문 창살 (살짝 열림)
    x.strokeStyle = 'rgba(10,12,16,0.95)'; x.lineWidth = 5;
    for (var b = 0; b < 12; b++) {
      var bx = w * 0.42 + b * w * 0.028;
      x.beginPath(); x.moveTo(bx, h * 0.49); x.lineTo(bx, h * 0.74); x.stroke();
    }
    // 문밖으로 이어지는 길
    poly(x, [[w * 0.30, h * 0.74], [w * 0.66, h * 0.74], [w, h], [0, h]], lin(x, 0, h * 0.74, 0, h, [[0, '#1b1a1c'], [1, '#0c0c0e']]));
    // 안개 층
    for (var s = 0; s < 6; s++) {
      var sy = h * (0.60 + s * 0.035);
      x.fillStyle = rad(x, w * (0.2 + R() * 0.6), sy, 0, w * 0.4, [[0, 'rgba(200,205,215,0.07)'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(0, sy - 100, w, 200);
    }
    // 하단 유리창/문틀 + 검은 손자국
    var fy = h * 0.80;
    x.fillStyle = lin(x, 0, fy, 0, h, [[0, 'rgba(18,22,28,0.92)'], [1, 'rgba(6,8,10,0.98)']]);
    x.fillRect(0, fy, w, h - fy);
    line(x, 0, fy, w, fy, 'rgba(120,128,136,0.5)', 5);
    // 손자국 (손바닥 + 5손가락)
    (function () {
      var hx = w * 0.44, hy = h * 0.90, hs = 1.0;
      x.save();
      x.fillStyle = 'rgba(0,0,0,0.62)';
      ell(x, hx, hy + 14 * hs, 26 * hs, 30 * hs, 0, 'rgba(0,0,0,0.62)');
      var ang = [-0.42, -0.2, 0.0, 0.2, 0.42];
      var len = [38, 50, 56, 50, 38];
      for (var f = 0; f < 5; f++) {
        x.save();
        x.translate(hx + (f - 2) * 14 * hs, hy - 12 * hs);
        x.rotate(ang[f]);
        x.fillStyle = 'rgba(0,0,0,0.58)';
        x.beginPath(); x.roundRect ? x.roundRect(-5 * hs, -len[f] * hs, 10 * hs, len[f] * hs, 5 * hs) : x.ellipse(0, -len[f] * hs * 0.5, 5 * hs, len[f] * hs * 0.5, 0, 0, PI2);
        x.fill();
        x.restore();
      }
      // 번진 자국
      for (var d = 0; d < 12; d++) ell(x, hx + (R() - 0.5) * 120, hy + (R() - 0.5) * 90, 6 + R() * 16, 5 + R() * 12, R() * 3, 'rgba(0,0,0,0.25)');
      x.restore();
    })();
    // 비네팅은 공통 후처리에서
  };

  /* ---------------------------- 점프스케어 얼굴들 ---------------------------- */
  function skinFill(x, cx, cy, rx, ry, rot, lightCol, midCol, darkCol) {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot || 0);
    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, PI2);
    x.fillStyle = rad(x, -rx * 0.18, -ry * 0.22, 0, Math.max(rx, ry) * 1.35, [
      [0, lightCol], [0.45, midCol], [0.82, darkCol], [1, 'rgba(6,8,10,0.98)']
    ]);
    x.fill();
    x.restore();
  }
  function skullTexture(x, cx, cy, rx, ry, rot, R) {
    x.save();
    x.translate(cx, cy); x.rotate(rot || 0);
    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, PI2); x.clip();
    // 피부 반점/얼룩
    for (var i = 0; i < 46; i++) {
      var a = R() * PI2, d = Math.sqrt(R());
      ell(x, Math.cos(a) * d * rx, Math.sin(a) * d * ry, 8 + R() * 34, 6 + R() * 24, R() * 3, 'rgba(16,18,22,' + (0.05 + R() * 0.10) + ')');
    }
    // 광대/관자놀이 음영
    x.fillStyle = rad(x, -rx * 0.62, ry * 0.2, 0, rx * 0.55, [[0, 'rgba(4,5,7,0.55)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(-rx, -ry, rx * 2, ry * 2);
    x.fillStyle = rad(x, rx * 0.62, ry * 0.2, 0, rx * 0.55, [[0, 'rgba(4,5,7,0.55)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(-rx, -ry, rx * 2, ry * 2);
    // 이마 그늘
    x.fillStyle = lin(x, 0, -ry, 0, -ry * 0.25, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(-rx, -ry, rx * 2, ry * 0.8);
    x.restore();
  }
  function hollowEye(x, cx, cy, rx, ry, rot, opt) {
    opt = opt || {};
    // 검은 소켓
    x.save();
    x.fillStyle = rad(x, cx, cy, 0, Math.max(rx, ry) * 1.75, [
      [0, 'rgba(0,0,0,1)'], [0.55, 'rgba(0,0,0,0.96)'], [0.78, 'rgba(4,5,6,0.55)'], [1, 'rgba(0,0,0,0)']
    ]);
    x.beginPath(); x.ellipse(cx, cy, rx * 1.7, ry * 1.72, rot || 0, 0, PI2); x.fill();
    // 안와 깊이
    x.fillStyle = 'rgba(0,0,0,1)';
    x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, PI2); x.fill();
    if (opt.pin) {
      x.fillStyle = 'rgba(240,245,240,0.95)';
      x.beginPath(); x.arc(cx + (opt.pinDx || 0), cy, rx * 0.16, 0, PI2); x.fill();
      glow(x, cx + (opt.pinDx || 0), cy, rx * 0.7, '240,245,240', 0.5);
    } else if (opt.glint) {
      x.fillStyle = 'rgba(225,235,230,0.8)';
      x.beginPath(); x.arc(cx - rx * 0.3, cy - ry * 0.25, Math.max(1.5, rx * 0.11), 0, PI2); x.fill();
    }
    // 눈꺼풀 주름
    x.strokeStyle = 'rgba(8,10,12,0.7)'; x.lineWidth = Math.max(2, rx * 0.10);
    x.beginPath(); x.ellipse(cx, cy, rx * 1.35, ry * 1.3, rot || 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    x.restore();
  }
  function darkMouth(x, cx, cy, rx, ry, kind, R) {
    x.save();
    if (kind === 'grin') {
      x.fillStyle = 'rgba(0,0,0,0.96)';
      x.beginPath();
      x.moveTo(cx - rx, cy);
      x.quadraticCurveTo(cx, cy + ry * 2.0, cx + rx, cy);
      x.quadraticCurveTo(cx, cy + ry * 0.55, cx - rx, cy);
      x.closePath(); x.fill();
      // 이빨의 희미한 윤곽
      x.strokeStyle = 'rgba(150,150,140,0.28)'; x.lineWidth = Math.max(1.5, ry * 0.12);
      x.beginPath(); x.moveTo(cx - rx * 0.72, cy + ry * 0.38); x.quadraticCurveTo(cx, cy + ry * 0.95, cx + rx * 0.72, cy + ry * 0.38); x.stroke();
    } else if (kind === 'gaping') {
      // 세로로 길게 벌어진 입
      x.fillStyle = rad(x, cx, cy, 0, rx * 1.5, [[0, 'rgba(0,0,0,1)'], [0.7, 'rgba(0,0,0,0.96)'], [1, 'rgba(0,0,0,0)']]);
      x.beginPath(); x.ellipse(cx, cy, rx * 1.25, ry * 1.35, 0, 0, PI2); x.fill();
      x.fillStyle = 'rgba(0,0,0,1)';
      x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, PI2); x.fill();
      x.strokeStyle = 'rgba(40,22,22,0.5)'; x.lineWidth = Math.max(2, rx * 0.12); x.stroke();
    } else { // wide
      x.fillStyle = rad(x, cx, cy, 0, Math.max(rx, ry) * 1.35, [[0, 'rgba(0,0,0,1)'], [0.72, 'rgba(0,0,0,0.95)'], [1, 'rgba(0,0,0,0)']]);
      x.beginPath(); x.ellipse(cx, cy, rx * 1.18, ry * 1.25, 0, 0, PI2); x.fill();
      x.fillStyle = 'rgba(0,0,0,1)';
      x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, PI2); x.fill();
      // 위쪽 이빨 힌트
      x.fillStyle = 'rgba(170,170,155,0.30)';
      x.fillRect(cx - rx * 0.62, cy - ry * 0.82, rx * 1.24, ry * 0.18);
      x.strokeStyle = 'rgba(35,20,20,0.5)'; x.lineWidth = Math.max(2, rx * 0.08);
      x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, PI2); x.stroke();
    }
    x.restore();
  }
  function hairLayer(x, cx, cy, rx, ry, R, n, color, spread, coverLeft, highlight) {
    x.save();
    x.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var sx = cx + (R() - 0.5) * rx * 2.2 * spread;
      var sy = cy - ry * 1.08;
      var ex = sx + (R() - 0.5) * rx * 0.9 + (coverLeft ? -rx * 0.4 : 0);
      var ey = cy + ry * (0.55 + R() * 0.95);
      x.strokeStyle = color;
      x.lineWidth = 1.5 + R() * 4.2;
      x.globalAlpha = 0.72 + R() * 0.28;
      x.beginPath(); x.moveTo(sx, sy);
      x.bezierCurveTo(sx + (R() - 0.5) * rx * 0.7, cy - ry * 0.45, ex + (R() - 0.5) * rx * 0.6, cy + ry * 0.3, ex, ey);
      x.stroke();
      if (highlight && R() < 0.35) {
        x.strokeStyle = highlight; x.lineWidth = 1 + R() * 1.2; x.globalAlpha = 0.22;
        x.beginPath(); x.moveTo(sx + 2, sy);
        x.bezierCurveTo(sx + (R() - 0.5) * rx * 0.6, cy - ry * 0.2, ex + (R() - 0.5) * rx * 0.5, cy + ry * 0.3, ex, ey * 0.9);
        x.stroke();
      }
    }
    x.restore();
  }
  function scarBase(x, w, h, kind, R) {
    x.fillStyle = '#04060a'; x.fillRect(0, 0, w, h);
    if (kind === 'girl') {
      // 과노출 플래시 역광
      x.fillStyle = rad(x, w * 0.5, h * 0.42, 0, w * 0.95, [
        [0, 'rgba(196,202,192,0.55)'], [0.22, 'rgba(110,120,115,0.30)'], [0.55, 'rgba(30,36,38,0.12)'], [1, 'rgba(0,0,0,0)']
      ]);
      x.fillRect(0, 0, w, h);
    } else if (kind === 'patient') {
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#070c0b'], [0.5, '#1a2521'], [1, '#050807']]);
      x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.40, w * 0.7, '140,190,165', 0.20);
    } else if (kind === 'oldwoman') {
      // 장롱 안쪽 어둠
      x.fillStyle = '#050404'; x.fillRect(0, 0, w, h);
      // 문틀 나무 조각
      x.fillStyle = 'rgba(46,32,18,0.9)'; x.fillRect(0, 0, w * 0.09, h);
      x.fillStyle = 'rgba(30,20,12,0.7)'; x.fillRect(w * 0.93, 0, w * 0.07, h);
    } else if (kind === 'stalker_far' || kind === 'stalker_jump') {
      // 증기 + 역광
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0a1114'], [0.45, '#3a4a4c'], [0.75, '#1a2224'], [1, '#05080a']]);
      x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.40, w * 0.75, '210,200,170', 0.45);
      for (var s = 0; s < 12; s++) {
        ell(x, w * (0.1 + R() * 0.8), h * (0.1 + R() * 0.8), 60 + R() * 120, 40 + R() * 90, R() * 3, 'rgba(200,205,195,' + (0.03 + R() * 0.06) + ')');
      }
    } else if (kind === 'crawler' || kind === 'ceiling') {
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#07090b'], [0.5, '#1b1e1e'], [1, '#050607']]);
      x.fillRect(0, 0, w, h);
    } else if (kind === 'locker') {
      x.fillStyle = '#0a0d0c'; x.fillRect(0, 0, w, h);
    } else if (kind === 'mirror') {
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#1c2830'], [0.5, '#3a4750'], [1, '#141c22']]);
      x.fillRect(0, 0, w, h);
    } else if (kind === 'subway_figure') {
      x.fillStyle = '#05080c'; x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.42, w * 0.6, '170,200,215', 0.30);
    } else if (kind === 'host') {
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0a0710'], [0.5, '#2a2438'], [1, '#060509']]);
      x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.42, w * 0.7, '210,180,130', 0.25);
    } else if (kind === 'crawler2') {
      x.fillStyle = '#06080a'; x.fillRect(0, 0, w, h);
    }
  }

  var SCARES = {};

  SCARES.girl = function (x, w, h, R) {
    scarBase(x, w, h, 'girl', R);
    var cx = w * 0.5, cy = h * 0.43, rx = w * 0.275, ry = h * 0.205;
    // 어깨
    ell(x, cx, h * 0.92, w * 0.46, h * 0.2, 0, 'rgba(70,78,76,0.55)');
    // 목
    x.fillStyle = 'rgba(124,132,124,0.75)';
    x.fillRect(cx - rx * 0.34, cy + ry * 0.55, rx * 0.68, ry * 1.2);
    // 얼굴
    skinFill(x, cx, cy, rx, ry, 0, 'rgba(222,224,212,1)', 'rgba(128,138,130,1)', 'rgba(24,30,32,1)');
    skullTexture(x, cx, cy, rx, ry, 0, R);
    // 광대뼈 하이라이트
    x.fillStyle = rad(x, cx - rx * 0.45, cy + ry * 0.1, 0, rx * 0.32, [[0, 'rgba(230,232,220,0.22)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    // 눈 (칠흑)
    hollowEye(x, cx - rx * 0.40, cy - ry * 0.12, rx * 0.235, ry * 0.30, 0.04, { glint: false });
    hollowEye(x, cx + rx * 0.40, cy - ry * 0.12, rx * 0.235, ry * 0.30, -0.04, { glint: false });
    // 콧등 그림자
    x.strokeStyle = 'rgba(8,10,12,0.55)'; x.lineWidth = rx * 0.08;
    x.beginPath(); x.moveTo(cx, cy - ry * 0.05); x.lineTo(cx - rx * 0.06, cy + ry * 0.22); x.lineTo(cx + rx * 0.07, cy + ry * 0.24); x.stroke();
    // 비정상적으로 넓게 벌어진 무표정한 입
    darkMouth(x, cx, cy + ry * 0.56, rx * 0.42, ry * 0.24, 'wide', R);
    // 젖은 긴 흑발 — 얼굴 반쯤 덮음
    hairLayer(x, cx, cy, rx, ry, R, 26, 'rgba(4,5,7,0.96)', 1.15, true, 'rgba(90,110,120,0.6)');
    // 한쪽으로 쏠린 머리카락 다발 (왼쪽 절반)
    x.save(); x.globalAlpha = 0.93; x.fillStyle = 'rgba(3,4,6,0.95)';
    x.beginPath();
    x.moveTo(cx - rx * 1.10, cy - ry * 0.95);
    x.quadraticCurveTo(cx - rx * 0.95, cy - ry * 0.1, cx - rx * 0.55, cy + ry * 1.05);
    x.lineTo(cx - rx * 0.22, cy + ry * 0.7);
    x.quadraticCurveTo(cx - rx * 0.52, cy - ry * 0.15, cx - rx * 0.30, cy - ry * 0.92);
    x.closePath(); x.fill(); x.restore();
    // 반짝이는 젖은 머리결
    streaks(x, w, h * 0.5, 10, R, 'rgba(110,130,140,0.22)', false);
  };

  SCARES.locker = function (x, w, h, R) {
    scarBase(x, w, h, 'locker', R);
    // 틈새 안쪽 빛
    glow(x, w * 0.5, h * 0.42, w * 0.4, '170,180,170', 0.22);
    // 얼굴(가운데만 보임)
    var cx = w * 0.5, cy = h * 0.43, rx = w * 0.30, ry = h * 0.22;
    skinFill(x, cx, cy, rx, ry, 0, 'rgba(206,210,198,1)', 'rgba(118,128,122,1)', 'rgba(22,28,30,1)');
    skullTexture(x, cx, cy, rx, ry, 0, R);
    hollowEye(x, cx - rx * 0.36, cy - ry * 0.10, rx * 0.22, ry * 0.28, 0.05, {});
    hollowEye(x, cx + rx * 0.36, cy - ry * 0.10, rx * 0.22, ry * 0.28, -0.05, {});
    darkMouth(x, cx, cy + ry * 0.52, rx * 0.22, ry * 0.20, 'gaping', R);
    hairLayer(x, cx, cy, rx, ry, R, 16, 'rgba(4,5,7,0.95)', 1.05, true, null);
    // 사물함 문 2짝 (틈을 가림)
    x.fillStyle = '#101615';
    x.fillRect(-10, 0, w * 0.365, h);
    x.fillRect(w * 0.635, 0, w * 0.40, h);
    // 문 가장자리 하이라이트 (금속)
    x.fillStyle = 'rgba(120,140,128,0.5)';
    x.fillRect(w * 0.36, 0, 10, h);
    x.fillRect(w * 0.63, 0, 10, h);
    // 녹
    blots(x, w * 0.3, h, 14, R, 'rgba(96,52,22,0.35)', 4, 18);
    // 통풍구
    for (var i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.8)'; x.fillRect(w * 0.06, h * 0.64 + i * 14, w * 0.2, 6); }
    // 창백한 긴 손가락 4개가 문 가장자리를 감쌈
    x.save();
    for (var f = 0; f < 4; f++) {
      var fy = h * (0.50 + f * 0.062);
      x.strokeStyle = 'rgba(206,210,198,0.96)'; x.lineWidth = 13 - f * 0.6; x.lineCap = 'round';
      x.beginPath();
      x.moveTo(w * 0.635, fy);
      x.quadraticCurveTo(w * 0.70, fy - 10, w * 0.735, fy + 10);
      x.stroke();
      x.strokeStyle = 'rgba(70,80,78,0.5)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(w * 0.67, fy - 2); x.lineTo(w * 0.69, fy + 6); x.stroke();
    }
    x.restore();
  };

  SCARES.patient = function (x, w, h, R) {
    scarBase(x, w, h, 'patient', R);
    var cx = w * 0.5, cy = h * 0.50;
    // 환자복 상체 (비정상 각도)
    x.save();
    x.fillStyle = 'rgba(120,132,128,0.55)';
    x.beginPath();
    x.moveTo(cx - w * 0.42, h * 1.0);
    x.quadraticCurveTo(cx - w * 0.22, h * 0.72, cx - w * 0.10, h * 0.66);
    x.lineTo(cx + w * 0.10, h * 0.66);
    x.quadraticCurveTo(cx + w * 0.26, h * 0.74, cx + w * 0.44, h * 1.0);
    x.closePath(); x.fill();
    x.restore();
    // 모션 블러 잔상 (머리 3겹)
    for (var k = 2; k >= 0; k--) {
      var off = k * 14;
      x.save();
      x.translate(cx + off, cy - off * 0.3);
      x.rotate(1.24); // 목이 90도 가까이 꺾임
      var rx = w * 0.20, ry = h * 0.135;
      if (k > 0) {
        x.globalAlpha = 0.24 / k;
        ell(x, 0, 0, rx, ry, 0, 'rgba(170,190,178,0.9)');
      } else {
        skinFill(x, 0, 0, rx, ry, 0, 'rgba(212,216,204,1)', 'rgba(118,134,128,1)', 'rgba(20,28,30,1)');
        skullTexture(x, 0, 0, rx, ry, 0, R);
        hollowEye(x, -rx * 0.38, -ry * 0.10, rx * 0.23, ry * 0.30, 0.08, { glint: true });
        hollowEye(x, rx * 0.38, -ry * 0.10, rx * 0.23, ry * 0.30, -0.08, { glint: true });
        darkMouth(x, 0, ry * 0.52, rx * 0.28, ry * 0.20, 'gaping', R);
        hairLayer(x, 0, 0, rx, ry, R, 14, 'rgba(5,6,8,0.95)', 1.0, false, null);
        // 목 힘줄/멍
        x.strokeStyle = 'rgba(40,50,52,0.5)'; x.lineWidth = 5;
        x.beginPath(); x.moveTo(-rx * 0.2, ry * 0.9); x.lineTo(-rx * 0.1, ry * 1.5); x.stroke();
        x.beginPath(); x.moveTo(rx * 0.2, ry * 0.9); x.lineTo(rx * 0.14, ry * 1.5); x.stroke();
      }
      x.restore();
    }
    // 목 (꺾인)
    x.save(); x.strokeStyle = 'rgba(150,162,152,0.85)'; x.lineWidth = w * 0.11; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx, h * 0.66); x.lineTo(cx + w * 0.09, cy - h * 0.03); x.stroke();
    x.restore();
    // 비스듬한 모션 블러 스트릭
    streaks(x, w, h, 16, R, 'rgba(190,205,195,0.14)', true);
  };

  SCARES.crawler = function (x, w, h, R) {
    scarBase(x, w, h, 'crawler', R);
    // 천장 모서리 선
    line(x, 0, h * 0.16, w * 0.62, h * 0.02, 'rgba(120,130,125,0.35)', 5);
    line(x, w * 0.62, h * 0.02, w, h * 0.22, 'rgba(120,130,125,0.35)', 5);
    line(x, 0, h * 0.16, 0, h, 'rgba(120,130,125,0.22)', 5);
    // 앙상하고 긴 팔다리 (4개)
    x.save();
    x.strokeStyle = 'rgba(168,178,170,0.80)'; x.lineCap = 'round'; x.lineJoin = 'round';
    function limb(pts, lw) {
      x.lineWidth = lw; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
      x.stroke();
    }
    // 왼팔 (천장 → 왼쪽 벽)
    limb([[w * 0.40, h * 0.20], [w * 0.16, h * 0.26], [w * 0.06, h * 0.52], [w * 0.12, h * 0.78]], 15);
    limb([[w * 0.12, h * 0.78], [w * 0.06, h * 0.86]], 13);
    limb([[w * 0.12, h * 0.78], [w * 0.17, h * 0.88]], 12);
    limb([[w * 0.12, h * 0.78], [w * 0.02, h * 0.90]], 12);
    // 오른팔
    limb([[w * 0.60, h * 0.20], [w * 0.82, h * 0.28], [w * 0.90, h * 0.50], [w * 0.80, h * 0.74]], 15);
    limb([[w * 0.80, h * 0.74], [w * 0.88, h * 0.84]], 13);
    limb([[w * 0.80, h * 0.74], [w * 0.74, h * 0.86]], 12);
    limb([[w * 0.80, h * 0.74], [w * 0.92, h * 0.84]], 12);
    // 다리
    limb([[w * 0.46, h * 0.40], [w * 0.36, h * 0.66], [w * 0.40, h * 0.88]], 16);
    limb([[w * 0.54, h * 0.40], [w * 0.66, h * 0.66], [w * 0.60, h * 0.88]], 16);
    x.restore();
    // 몸통 (어두운 그림자)
    ell(x, w * 0.5, h * 0.30, w * 0.13, h * 0.13, 0, 'rgba(20,24,24,0.92)');
    // 얼굴 — 머리카락과 암부로 반쯤 가려짐
    var cx = w * 0.5, cy = h * 0.33, rx = w * 0.115, ry = h * 0.095;
    x.save(); x.translate(cx, cy); x.rotate(0.18);
    skinFill(x, 0, 0, rx, ry, 0, 'rgba(196,200,188,1)', 'rgba(96,108,102,1)', 'rgba(14,20,22,1)');
    hollowEye(x, -rx * 0.38, -ry * 0.06, rx * 0.24, ry * 0.30, 0.05, { glint: true });
    hollowEye(x, rx * 0.38, -ry * 0.06, rx * 0.24, ry * 0.30, -0.05, { glint: true });
    darkMouth(x, 0, ry * 0.52, rx * 0.26, ry * 0.22, 'gaping', R);
    x.restore();
    hairLayer(x, cx, cy, rx, ry, R, 30, 'rgba(3,4,6,0.97)', 1.5, false, null);
  };

  SCARES.oldwoman = function (x, w, h, R) {
    scarBase(x, w, h, 'oldwoman', R);
    var cx = w * 0.52, cy = h * 0.52, rx = w * 0.42, ry = h * 0.335;
    // 어깨/옷자락
    ell(x, cx, h * 0.98, w * 0.55, h * 0.16, 0, 'rgba(30,26,22,0.9)');
    skinFill(x, cx, cy, rx, ry, 0, 'rgba(214,208,190,1)', 'rgba(126,114,98,1)', 'rgba(22,18,16,1)');
    skullTexture(x, cx, cy, rx, ry, 0, R);
    // 주름 (이마, 눈가, 볼, 입가)
    x.save();
    x.strokeStyle = 'rgba(22,16,14,0.55)'; x.lineCap = 'round';
    for (var i = 0; i < 7; i++) {
      x.lineWidth = 2 + R() * 2.5;
      x.beginPath();
      x.moveTo(cx - rx * 0.55 + i * rx * 0.06, cy - ry * (0.62 + R() * 0.1));
      x.quadraticCurveTo(cx + (R() - 0.5) * rx * 0.4, cy - ry * (0.48 + R() * 0.12), cx + rx * 0.55 - i * rx * 0.06, cy - ry * (0.60 + R() * 0.12));
      x.stroke();
    }
    for (var j = 0; j < 8; j++) {
      x.lineWidth = 2 + R() * 3;
      var sx = cx + (R() - 0.5) * rx * 1.5, sy = cy + ry * (0.15 + R() * 0.6);
      x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + rx * 0.12, sy + ry * 0.12, sx + (R() - 0.5) * rx * 0.25, sy + ry * (0.2 + R() * 0.25)); x.stroke();
    }
    // 입가 주름
    for (var m = 0; m < 6; m++) {
      x.lineWidth = 2.4 + R() * 1.5;
      var side = m % 2 ? 1 : -1;
      x.beginPath(); x.moveTo(cx + side * rx * 0.30, cy + ry * (0.42 + (m >> 1) * 0.06));
      x.lineTo(cx + side * rx * (0.55 + R() * 0.2), cy + ry * (0.36 + (m >> 1) * 0.12)); x.stroke();
    }
    x.restore();
    // 퀭한 눈 (눈꺼풀 처짐)
    hollowEye(x, cx - rx * 0.40, cy - ry * 0.10, rx * 0.20, ry * 0.22, 0.10, { pin: false, glint: false });
    hollowEye(x, cx + rx * 0.40, cy - ry * 0.10, rx * 0.20, ry * 0.22, -0.10, { pin: false, glint: false });
    // 축 처진 눈꺼풀
    x.fillStyle = 'rgba(120,108,92,0.9)';
    x.beginPath(); x.ellipse(cx - rx * 0.40, cy - ry * 0.19, rx * 0.27, ry * 0.12, 0.08, 0, PI2); x.fill();
    x.beginPath(); x.ellipse(cx + rx * 0.40, cy - ry * 0.19, rx * 0.27, ry * 0.12, -0.08, 0, PI2); x.fill();
    // 코
    x.strokeStyle = 'rgba(30,22,18,0.6)'; x.lineWidth = rx * 0.06;
    x.beginPath(); x.moveTo(cx, cy - ry * 0.02); x.lineTo(cx - rx * 0.08, cy + ry * 0.2); x.lineTo(cx + rx * 0.08, cy + ry * 0.22); x.stroke();
    ell(x, cx - rx * 0.06, cy + ry * 0.24, rx * 0.035, ry * 0.025, 0, 'rgba(0,0,0,0.9)');
    ell(x, cx + rx * 0.06, cy + ry * 0.24, rx * 0.035, ry * 0.025, 0, 'rgba(0,0,0,0.9)');
    // 얇게 벌어진 입
    darkMouth(x, cx, cy + ry * 0.58, rx * 0.30, ry * 0.16, 'gaping', R);
    // 드문드문 grey 머리카락
    hairLayer(x, cx, cy, rx, ry, R, 12, 'rgba(170,170,160,0.6)', 1.0, false, null);
    // 과한 필름 그레인은 후처리에서
  };

  SCARES.ceiling = function (x, w, h, R) {
    scarBase(x, w, h, 'ceiling', R);
    // 천장 모서리 (방바닥에서 올려다본 구도)
    poly(x, [[0, 0], [w, 0], [w * 0.72, h * 0.34], [w * 0.28, h * 0.34]], 'rgba(74,64,44,0.32)');
    line(x, 0, 0, w * 0.28, h * 0.34, 'rgba(0,0,0,0.7)', 6);
    line(x, w, 0, w * 0.72, h * 0.34, 'rgba(0,0,0,0.7)', 6);
    line(x, w * 0.28, h * 0.34, w * 0.72, h * 0.34, 'rgba(0,0,0,0.7)', 6);
    // 찢어진 벽지
    for (var i = 0; i < 5; i++) {
      var px = w * (0.20 + R() * 0.6), py = h * (0.05 + R() * 0.22);
      x.fillStyle = 'rgba(130,112,78,0.20)';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 40 + R() * 60, py + 20); x.lineTo(px + 30, py + 60 + R() * 40); x.lineTo(px - 10, py + 40); x.closePath(); x.fill();
    }
    // 틈새 (검은 구멍)
    x.fillStyle = '#020303';
    x.beginPath(); x.ellipse(w * 0.5, h * 0.25, w * 0.19, h * 0.11, 0, 0, PI2); x.fill();
    // 거꾸로 내려다보는 얼굴 (180° 회전)
    var cx = w * 0.5, cy = h * 0.27, rx = w * 0.155, ry = h * 0.115;
    x.save(); x.translate(cx, cy); x.rotate(Math.PI);
    skinFill(x, 0, 0, rx, ry, 0, 'rgba(196,198,186,1)', 'rgba(100,108,102,1)', 'rgba(14,18,20,1)');
    hollowEye(x, -rx * 0.38, -ry * 0.08, rx * 0.23, ry * 0.28, 0.05, { glint: true });
    hollowEye(x, rx * 0.38, -ry * 0.08, rx * 0.23, ry * 0.28, -0.05, { glint: true });
    darkMouth(x, 0, ry * 0.50, rx * 0.26, ry * 0.20, 'grin', R);
    x.restore();
    // 머리카락이 아래(천장 쪽으로) 늘어짐 → 회전 상태에서 위로
    x.save();
    x.strokeStyle = 'rgba(3,4,6,0.95)'; x.lineCap = 'round';
    for (var s = 0; s < 22; s++) {
      var sx2 = cx + (R() - 0.5) * rx * 2.1, sy2 = cy + ry * 0.25;
      x.lineWidth = 1.5 + R() * 4;
      x.beginPath(); x.moveTo(sx2, sy2);
      x.quadraticCurveTo(sx2 + (R() - 0.5) * 30, sy2 + 60, sx2 + (R() - 0.5) * 60, sy2 + 120 + R() * 80);
      x.stroke();
    }
    x.restore();
    // 얼굴 둘레 옅은 빛
    glow(x, cx, cy, w * 0.36, '150,170,160', 0.10);
  };

  SCARES.stalker_far = function (x, w, h, R) {
    scarBase(x, w, h, 'stalker_far', R);
    // 문틀 실루엣
    x.strokeStyle = 'rgba(10,12,12,0.9)'; x.lineWidth = 14;
    x.strokeRect(w * 0.20, h * 0.20, w * 0.60, h * 0.66);
    // 2m 거구 인물형 실루엣
    var cx = w * 0.5, top = h * 0.24, bot = h * 0.86;
    x.save();
    x.fillStyle = 'rgba(4,6,8,0.96)';
    // 머리 (살짝 꺾임)
    x.save(); x.translate(cx + w * 0.02, top + h * 0.05); x.rotate(0.34);
    ell(x, 0, 0, w * 0.058, h * 0.042, 0, 'rgba(4,6,8,0.97)');
    x.restore();
    // 몸통
    x.beginPath();
    x.moveTo(cx - w * 0.09, top + h * 0.10);
    x.lineTo(cx + w * 0.09, top + h * 0.10);
    x.lineTo(cx + w * 0.125, h * 0.60);
    x.lineTo(cx + w * 0.10, bot);
    x.lineTo(cx + w * 0.01, bot);
    x.lineTo(cx, h * 0.62);
    x.lineTo(cx - w * 0.01, bot);
    x.lineTo(cx - w * 0.10, bot);
    x.lineTo(cx - w * 0.125, h * 0.60);
    x.closePath(); x.fill();
    // 비정상적으로 길고 가는 팔 (무릎 아래까지)
    x.strokeStyle = 'rgba(4,6,8,0.96)'; x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = w * 0.045;
    x.beginPath(); x.moveTo(cx - w * 0.085, top + h * 0.13); x.quadraticCurveTo(cx - w * 0.20, h * 0.50, cx - w * 0.16, h * 0.80); x.stroke();
    x.beginPath(); x.moveTo(cx + w * 0.085, top + h * 0.13); x.quadraticCurveTo(cx + w * 0.20, h * 0.50, cx + w * 0.16, h * 0.80); x.stroke();
    // 긴 손가락
    x.lineWidth = w * 0.012;
    for (var f = 0; f < 4; f++) {
      x.beginPath(); x.moveTo(cx - w * 0.16, h * 0.80); x.lineTo(cx - w * 0.19 + f * w * 0.016, h * 0.86); x.stroke();
      x.beginPath(); x.moveTo(cx + w * 0.16, h * 0.80); x.lineTo(cx + w * 0.19 - f * w * 0.016, h * 0.86); x.stroke();
    }
    x.restore();
    // 희미하게 빛나는 눈 두 점
    glow(x, cx + w * 0.005, top + h * 0.052, 10, '235,235,220', 0.8);
    glow(x, cx + w * 0.045, top + h * 0.056, 10, '235,235,220', 0.8);
    // 증기 층 (전면)
    for (var s = 0; s < 10; s++) {
      ell(x, w * (0.05 + R() * 0.9), h * (0.4 + R() * 0.55), 80 + R() * 140, 50 + R() * 90, R() * 3, 'rgba(200,205,198,' + (0.04 + R() * 0.07) + ')');
    }
  };

  SCARES.stalker_jump = function (x, w, h, R) {
    scarBase(x, w, h, 'stalker_jump', R);
    // 거대한 얼굴 (화면을 가득 채움)
    var cx = w * 0.5, cy = h * 0.44, rx = w * 0.41, ry = h * 0.36;
    // 모션 블러 잔상
    for (var k = 2; k >= 0; k--) {
      x.save(); x.globalAlpha = k ? 0.18 / k : 1;
      x.translate(k * 18, -k * 8);
      if (k) ell(x, cx, cy, rx, ry, 0.12, 'rgba(170,180,170,0.6)');
      x.restore();
    }
    skinFill(x, cx, cy, rx, ry, 0.10, 'rgba(206,208,196,1)', 'rgba(110,120,114,1)', 'rgba(14,20,22,1)');
    skullTexture(x, cx, cy, rx, ry, 0.10, R);
    // 깊은 검은 안와 (매우 큼)
    hollowEye(x, cx - rx * 0.40, cy - ry * 0.12, rx * 0.27, ry * 0.30, 0.12, { glint: false });
    hollowEye(x, cx + rx * 0.40, cy - ry * 0.12, rx * 0.27, ry * 0.30, -0.06, { glint: false });
    // 세로로 길게 찢어진 입
    darkMouth(x, cx, cy + ry * 0.52, rx * 0.22, ry * 0.36, 'gaping', R);
    // 광대뼈
    x.fillStyle = rad(x, cx - rx * 0.5, cy + ry * 0.2, 0, rx * 0.3, [[0, 'rgba(200,205,190,0.25)'], [1, 'rgba(0,0,0,0)']]);
    x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    // 렌즈로 뻗는 긴 손가락 (하단 좌우)
    x.save();
    x.strokeStyle = 'rgba(6,8,10,0.96)'; x.lineCap = 'round';
    for (var f = 0; f < 5; f++) {
      x.lineWidth = 20 - f * 2;
      x.beginPath();
      x.moveTo(-20 + f * 12, h * 1.02);
      x.quadraticCurveTo(w * 0.10 + f * w * 0.03, h * 0.80, w * (0.20 + f * 0.09), h * (0.70 + f * 0.03));
      x.stroke();
      x.beginPath();
      x.moveTo(w + 20 - f * 12, h * 1.02);
      x.quadraticCurveTo(w * 0.90 - f * w * 0.03, h * 0.80, w * (0.80 - f * 0.09), h * (0.70 + f * 0.03));
      x.stroke();
    }
    x.restore();
    // 증기 + 모션 블러 스트릭
    for (var s = 0; s < 8; s++) {
      ell(x, w * (0.1 + R() * 0.8), h * (0.1 + R() * 0.8), 80 + R() * 140, 40 + R() * 80, R() * 3, 'rgba(205,210,200,' + (0.04 + R() * 0.07) + ')');
    }
    streaks(x, w, h, 20, R, 'rgba(200,210,200,0.12)', true);
  };

  SCARES.mirror = function (x, w, h, R) {
    scarBase(x, w, h, 'mirror', R);
    // 거울 프레임
    x.strokeStyle = 'rgba(20,18,16,0.95)'; x.lineWidth = 26; x.strokeRect(13, 13, w - 26, h - 26);
    x.strokeStyle = 'rgba(120,110,90,0.35)'; x.lineWidth = 4; x.strokeRect(30, 30, w - 60, h - 60);
    // 거울에 비친 어두운 방
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, 'rgba(10,14,18,0.5)'], [1, 'rgba(6,8,10,0.6)']]);
    x.fillRect(0, 0, w, h);
    // 뒤통수 대신 나를 보고 웃는 그림자
    var cx = w * 0.52, cy = h * 0.46;
    // 어깨/몸
    poly(x, [[cx - w * 0.30, h * 0.92], [cx - w * 0.22, h * 0.60], [cx + w * 0.22, h * 0.60], [cx + w * 0.30, h * 0.92]], 'rgba(3,4,6,0.92)');
    // 고개를 돌린 얼굴
    x.save(); x.translate(cx, cy - h * 0.04); x.rotate(-0.16);
    var rx = w * 0.165, ry = h * 0.125;
    skinFill(x, 0, 0, rx, ry, 0, 'rgba(204,208,198,1)', 'rgba(110,122,116,1)', 'rgba(14,20,22,1)');
    hollowEye(x, -rx * 0.40, -ry * 0.12, rx * 0.22, ry * 0.28, 0.06, { glint: true });
    hollowEye(x, rx * 0.40, -ry * 0.12, rx * 0.22, ry * 0.28, -0.06, { glint: true });
    // 기괴한 미소 (위로 찢어진)
    darkMouth(x, 0, ry * 0.46, rx * 0.46, ry * 0.20, 'grin', R);
    hairLayer(x, 0, 0, rx, ry, R, 18, 'rgba(4,5,7,0.95)', 1.1, true, null);
    x.restore();
    // 금 간 유리
    cracks(x, w * 0.24, h * 0.22, 14, R, w, h, 'rgba(225,235,240,0.65)', w * 0.9);
    cracks(x, w * 0.70, h * 0.46, 8, R, w, h, 'rgba(225,235,240,0.5)', w * 0.5);
    // 유리 반사 광
    x.fillStyle = lin(x, 0, 0, w, h, [[0, 'rgba(190,210,225,0.10)'], [0.4, 'rgba(190,210,225,0)'], [1, 'rgba(190,210,225,0.06)']]);
    x.fillRect(0, 0, w, h);
  };

  SCARES.subway_figure = function (x, w, h, R) {
    scarBase(x, w, h, 'subway_figure', R);
    // 전동차 문 창
    x.fillStyle = 'rgba(8,10,12,0.96)'; x.fillRect(w * 0.12, h * 0.16, w * 0.76, h * 0.68);
    x.strokeStyle = 'rgba(110,120,128,0.6)'; x.lineWidth = 8; x.strokeRect(w * 0.12, h * 0.16, w * 0.76, h * 0.68);
    line(x, w * 0.5, h * 0.16, w * 0.5, h * 0.84, 'rgba(110,120,128,0.5)', 6);
    // 창 안 흰 얼굴
    var cx = w * 0.53, cy = h * 0.42, rx = w * 0.17, ry = h * 0.13;
    skinFill(x, cx, cy, rx, ry, 0.05, 'rgba(198,204,196,1)', 'rgba(98,112,108,1)', 'rgba(12,18,20,1)');
    hollowEye(x, cx - rx * 0.38, cy - ry * 0.10, rx * 0.22, ry * 0.27, 0, { glint: true });
    hollowEye(x, cx + rx * 0.38, cy - ry * 0.10, rx * 0.22, ry * 0.27, 0, { glint: true });
    darkMouth(x, cx, cy + ry * 0.48, rx * 0.24, ry * 0.22, 'gaping', R);
    hairLayer(x, cx, cy, rx, ry, R, 18, 'rgba(4,5,7,0.95)', 1.1, true, null);
    // 손자국 (창 위)
    for (var f = 0; f < 4; f++) {
      ell(x, w * 0.30 + f * w * 0.045, h * 0.62, 9, 28, 0.1, 'rgba(160,170,170,0.25)');
    }
  };

  SCARES.host = function (x, w, h, R) {
    scarBase(x, w, h, 'host', R);
    var cx = w * 0.5, cy = h * 0.44, rx = w * 0.28, ry = h * 0.21;
    // 사선 줄무늬 배경(회전목마 천막)
    x.save(); x.globalAlpha = 0.25;
    for (var i = -4; i < 10; i++) { poly(x, [[i * w * 0.14, 0], [i * w * 0.14 + w * 0.07, 0], [i * w * 0.14 - w * 0.4, h], [i * w * 0.14 - w * 0.47, h]], i % 2 ? '#6a2030' : '#c8b890'); }
    x.restore();
    skinFill(x, cx, cy, rx, ry, 0, 'rgba(222,218,206,1)', 'rgba(130,120,108,1)', 'rgba(20,16,14,1)');
    // 검은 눈 화장
    hollowEye(x, cx - rx * 0.40, cy - ry * 0.12, rx * 0.25, ry * 0.28, 0.05, { glint: true });
    hollowEye(x, cx + rx * 0.40, cy - ry * 0.12, rx * 0.25, ry * 0.28, -0.05, { glint: true });
    // 찢어진 검은 입매
    darkMouth(x, cx, cy + ry * 0.50, rx * 0.50, ry * 0.24, 'grin', R);
    ell(x, cx, cy + ry * 0.22, rx * 0.08, ry * 0.07, 0, 'rgba(140,30,30,0.8)');
    hairLayer(x, cx, cy, rx, ry, R, 14, 'rgba(40,24,20,0.9)', 1.1, false, null);
  };

  SCARES.crawler2 = SCARES.crawler;

  /* ---------------------------- 소품 4종 ---------------------------- */
  function propBase(x, w, h, R) {
    x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#0d0f10'], [0.5, '#1e2122'], [1, '#060707']]);
    x.fillRect(0, 0, w, h);
    blots(x, w, h, 40, R, 'rgba(0,0,0,0.18)', 10, 70);
    blots(x, w, h, 18, R, 'rgba(150,150,140,0.05)', 4, 20);
  }
  function paperPath(x, x0, y0, ww, hh, R, torn) {
    x.beginPath();
    x.moveTo(x0, y0 + 6);
    x.lineTo(x0 + ww * 0.3, y0 + R() * 10);
    x.lineTo(x0 + ww * 0.62, y0 + R() * 14);
    x.lineTo(x0 + ww, y0 + 4);
    x.lineTo(x0 + ww - 4 - R() * 10, y0 + hh * 0.35);
    x.lineTo(x0 + ww, y0 + hh * 0.7);
    x.lineTo(x0 + ww - R() * 12, y0 + hh);
    if (torn) {
      x.lineTo(x0 + ww * 0.72, y0 + hh - 10 - R() * 20);
      x.lineTo(x0 + ww * 0.52, y0 + hh - R() * 26);
      x.lineTo(x0 + ww * 0.3, y0 + hh - 8 - R() * 16);
      x.lineTo(x0 + ww * 0.12, y0 + hh + R() * 6);
    } else {
      x.lineTo(x0 + ww * 0.3, y0 + hh - R() * 8);
      x.lineTo(x0, y0 + hh - 4);
    }
    x.lineTo(x0 + 2, y0 + hh * 0.55);
    x.closePath();
  }
  function smudgeLines(x, x0, y0, ww, hh, rows, R, col) {
    x.save();
    x.strokeStyle = col || 'rgba(40,30,20,0.65)';
    x.lineCap = 'round';
    for (var r = 0; r < rows; r++) {
      var y = y0 + (r / rows) * hh + 6;
      var cx = x0 + 14;
      while (cx < x0 + ww * (0.55 + R() * 0.35)) {
        var len = 10 + R() * 34;
        x.lineWidth = 2 + R() * 3.2;
        x.globalAlpha = 0.25 + R() * 0.5;
        x.beginPath(); x.moveTo(cx, y + (R() - 0.5) * 4); x.quadraticCurveTo(cx + len / 2, y + (R() - 0.5) * 6, cx + len, y + (R() - 0.5) * 4); x.stroke();
        cx += len + 4 + R() * 12;
      }
    }
    x.restore();
  }
  var PROPS = {};
  PROPS.book = function (x, w, h, R) {
    propBase(x, w, h, R);
    // 그림자
    ell(x, w * 0.52, h * 0.60, w * 0.40, h * 0.30, -0.1, 'rgba(0,0,0,0.55)');
    x.save();
    x.translate(w * 0.5, h * 0.52); x.rotate(-0.10);
    var ww = w * 0.66, hh = h * 0.50, x0 = -ww / 2, y0 = -hh / 2;
    // 종이
    paperPath(x, x0, y0, ww, hh, R, true);
    x.fillStyle = lin(x, x0, y0, x0 + ww, y0 + hh, [[0, '#b6ac8c'], [0.5, '#a59a7a'], [1, '#6e6448']]);
    x.fill();
    x.strokeStyle = 'rgba(60,48,30,0.6)'; x.lineWidth = 3; x.stroke();
    // 접힌 자국
    line(x, x0 + ww * 0.5, y0, x0 + ww * 0.5, y0 + hh, 'rgba(40,30,18,0.35)', 3);
    line(x, x0, y0 + hh * 0.5, x0 + ww, y0 + hh * 0.5, 'rgba(40,30,18,0.3)', 3);
    // 번진 글씨 (읽히지 않는 자국)
    smudgeLines(x, x0, y0, ww, hh, 8, R);
    // 젖은 얼룩
    ell(x, x0 + ww * 0.72, y0 + hh * 0.68, w * 0.14, h * 0.08, 0.4, 'rgba(30,22,10,0.42)');
    ell(x, x0 + ww * 0.22, y0 + hh * 0.24, w * 0.10, h * 0.06, -0.2, 'rgba(30,22,10,0.30)');
    x.restore();
    // 바닥 먼지
    blots(x, w, h, 16, R, 'rgba(0,0,0,0.25)', 3, 10);
  };
  PROPS.key = function (x, w, h, R) {
    propBase(x, w, h, R);
    ell(x, w * 0.5, h * 0.54, w * 0.36, h * 0.22, 0.2, 'rgba(0,0,0,0.5)');
    function drawKey(cx, cy, rot, len, s) {
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.strokeStyle = 'rgba(122,84,44,0.95)'; x.lineWidth = 14 * s; x.lineCap = 'round';
      // 손잡이 링
      x.beginPath(); x.arc(-len * 0.42, 0, 26 * s, 0, PI2); x.stroke();
      x.strokeStyle = 'rgba(70,46,24,0.9)'; x.lineWidth = 5 * s;
      x.beginPath(); x.arc(-len * 0.42, 0, 26 * s, 0.4, 2.4); x.stroke();
      // 축
      x.strokeStyle = 'rgba(126,88,46,0.98)'; x.lineWidth = 12 * s;
      x.beginPath(); x.moveTo(-len * 0.42 + 26 * s, 0); x.lineTo(len * 0.5, 0); x.stroke();
      // 날
      x.fillStyle = 'rgba(110,76,40,0.98)';
      x.fillRect(len * 0.22, 0, 12 * s, 22 * s);
      x.fillRect(len * 0.40, 0, 10 * s, 30 * s);
      x.fillRect(len * 0.5, 0, 10 * s, 18 * s);
      // 녹 하이라이트
      x.strokeStyle = 'rgba(190,150,90,0.35)'; x.lineWidth = 3 * s;
      x.beginPath(); x.moveTo(-len * 0.2, -4 * s); x.lineTo(len * 0.46, -4 * s); x.stroke();
      x.restore();
    }
    drawKey(w * 0.48, h * 0.46, -0.5, w * 0.62, 1.0);
    drawKey(w * 0.54, h * 0.56, 0.25, w * 0.56, 0.92);
    drawKey(w * 0.44, h * 0.62, 0.9, w * 0.46, 0.8);
    // 작은 링
    x.strokeStyle = 'rgba(110,76,40,0.9)'; x.lineWidth = 6;
    x.beginPath(); x.arc(w * 0.30, h * 0.54, 26, 0, PI2); x.stroke();
    blots(x, w, h, 14, R, 'rgba(0,0,0,0.3)', 3, 10);
  };
  PROPS.badge = function (x, w, h, R) {
    propBase(x, w, h, R);
    ell(x, w * 0.52, h * 0.56, w * 0.34, h * 0.24, 0.08, 'rgba(0,0,0,0.5)');
    x.save(); x.translate(w * 0.5, h * 0.52); x.rotate(0.06);
    var ww = w * 0.52, hh = h * 0.34;
    // 카드 본체
    x.fillStyle = lin(x, -ww / 2, -hh / 2, ww / 2, hh / 2, [[0, '#c2c4bd'], [0.5, '#9a9c96'], [1, '#6c6e69']]);
    x.beginPath();
    var rr = 14;
    x.moveTo(-ww / 2 + rr, -hh / 2); x.lineTo(ww / 2 - rr, -hh / 2); x.quadraticCurveTo(ww / 2, -hh / 2, ww / 2, -hh / 2 + rr);
    x.lineTo(ww / 2 - 10, hh / 2 - 20); x.lineTo(ww / 2 - 40, hh / 2); x.lineTo(-ww / 2 + rr, hh / 2); x.quadraticCurveTo(-ww / 2, hh / 2, -ww / 2, hh / 2 - rr); x.closePath(); x.fill();
    // 상단 띠
    x.fillStyle = 'rgba(40,80,70,0.8)'; x.fillRect(-ww / 2, -hh / 2, ww, hh * 0.16);
    // 사진 박스 (얼굴 대신 어두운 실루엣)
    x.fillStyle = 'rgba(30,32,32,0.9)'; x.fillRect(-ww / 2 + 18, -hh / 2 + hh * 0.26, ww * 0.28, hh * 0.5);
    ell(x, -ww / 2 + 18 + ww * 0.14, -hh / 2 + hh * 0.42, ww * 0.075, hh * 0.13, 0, 'rgba(110,112,108,0.8)');
    ell(x, -ww / 2 + 18 + ww * 0.14, -hh / 2 + hh * 0.66, ww * 0.12, hh * 0.16, 0, 'rgba(110,112,108,0.7)');
    // 글자 자리 (읽히는 글자 0 — 마스킹 막)
    smudgeLines(x, 30, -hh / 2 + hh * 0.25, ww * 0.62, hh * 0.55, 4, R, 'rgba(40,44,44,0.6)');
    // 균열
    cracks(x, ww * 0.22, hh * 0.1, 5, R, w, h, 'rgba(230,235,235,0.5)', hh * 0.6);
    // 클립 구멍
    ell(x, -ww * 0.32, -hh / 2 + 10, 12, 8, 0, 'rgba(10,10,10,0.95)');
    // 파손된 모서리 그늘
    x.fillStyle = 'rgba(20,20,18,0.5)';
    x.beginPath(); x.moveTo(ww / 2 - 10, hh / 2 - 40); x.lineTo(ww / 2 - 40, hh / 2); x.lineTo(ww / 2 - 70, hh / 2 - 26); x.closePath(); x.fill();
    x.restore();
    blots(x, w, h, 14, R, 'rgba(0,0,0,0.3)', 3, 10);
  };
  PROPS.talisman = function (x, w, h, R) {
    propBase(x, w, h, R);
    ell(x, w * 0.52, h * 0.56, w * 0.28, h * 0.32, 0.1, 'rgba(0,0,0,0.5)');
    x.save(); x.translate(w * 0.5, h * 0.50); x.rotate(-0.08);
    var ww = w * 0.34, hh = h * 0.58, x0 = -ww / 2, y0 = -hh / 2;
    paperPath(x, x0, y0, ww, hh, R, true);
    x.fillStyle = lin(x, x0, y0, x0 + ww, y0 + hh, [[0, '#b39a56'], [0.5, '#9a8246'], [1, '#665531']]);
    x.fill();
    x.strokeStyle = 'rgba(60,46,22,0.7)'; x.lineWidth = 3; x.stroke();
    // 붓글씨처럼 보이는 붉은 갈색 획 (읽히는 글자 0)
    x.save();
    x.strokeStyle = 'rgba(120,32,22,0.8)'; x.lineCap = 'round';
    for (var i = 0; i < 9; i++) {
      var yy = y0 + 30 + i * (hh - 60) / 9;
      x.lineWidth = 4 + R() * 4;
      x.beginPath();
      x.moveTo(x0 + ww * (0.2 + R() * 0.2), yy);
      x.bezierCurveTo(x0 + ww * 0.4, yy + (R() - 0.5) * 22, x0 + ww * 0.6, yy + (R() - 0.5) * 22, x0 + ww * (0.75 + R() * 0.1), yy + (R() - 0.5) * 12);
      x.stroke();
      if (i % 3 === 0) {
        x.beginPath(); x.moveTo(x0 + ww * 0.5, yy - 14); x.lineTo(x0 + ww * 0.5, yy + 16); x.stroke();
      }
    }
    x.restore();
    // 접힌 자국 + 얼룩
    line(x, x0, y0 + hh * 0.33, x0 + ww, y0 + hh * 0.33, 'rgba(40,30,12,0.35)', 3);
    line(x, x0, y0 + hh * 0.66, x0 + ww, y0 + hh * 0.66, 'rgba(40,30,12,0.35)', 3);
    ell(x, x0 + ww * 0.7, y0 + hh * 0.8, w * 0.09, h * 0.05, 0.4, 'rgba(40,28,10,0.35)');
    x.restore();
    blots(x, w, h, 14, R, 'rgba(0,0,0,0.3)', 3, 10);
  };

  /* ---------------------------- 페인터 진입점 ---------------------------- */
  function paintPlaceholder(item) {
    var c = mkCanvas(PW, PH), x = c.getContext('2d'), R = rng((item.seed || 1) * 7919 + 13);
    x.fillStyle = '#05070a'; x.fillRect(0, 0, PW, PH);
    var kind = item.kind;
    if (item.scene && SCENES[item.scene]) {
      SCENES[item.scene](x, PW, PH, { variant: item.variant || 'normal', rnd: R });
      // 공통 후처리 (실사 필름 질감)
      blots(x, PW, PH, 20, R, 'rgba(0,0,0,0.10)', 20, 90);
      streaks(x, PW, PH, 8, R, 'rgba(200,210,205,0.05)', false);
      grainify(x, PW, PH, 0.16, R);
      vignette(x, PW, PH, 0.86);
    } else if (item.scare && SCARES[item.scare]) {
      SCARES[item.scare](x, PW, PH, R);
      blots(x, PW, PH, 16, R, 'rgba(0,0,0,0.08)', 20, 90);
      grainify(x, PW, PH, 0.22, R);
      vignette(x, PW, PH, 0.9);
      // 플래시 과노출 하이라이트
      x.fillStyle = rad(x, PW * 0.5, PH * 0.4, 0, PW * 0.8, [[0, 'rgba(255,250,240,0.10)'], [1, 'rgba(0,0,0,0)']]);
      x.fillRect(0, 0, PW, PH);
    } else if (item.prop && PROPS[item.prop]) {
      PROPS[item.prop](x, PW, PH, R);
      grainify(x, PW, PH, 0.14, R);
      vignette(x, PW, PH, 0.8);
    } else {
      // 알 수 없는 슬롯 → 어두운 노이즈 카드
      grainify(x, PW, PH, 0.3, R);
      vignette(x, PW, PH, 0.9);
    }
    return c;
  }

  HN.Placeholder = { paint: paintPlaceholder, width: PW, height: PH };

  /* ==================================================================
     AssetLibrary — 지연 로딩 + resolve + 비디오 + 틴트 캐시
  ================================================================== */
  function AssetLibrary(manifest) {
    this.manifest = manifest;
    this.items = manifest.items;
    this.entries = {};        // id → { id, kind, img, isPlaceholder, state }
    this.videos = {};         // id → { state, el, url }
    this._imgPromise = {};
    this._vidPromise = {};
    this._onChange = null;
  }

  AssetLibrary.prototype.kind = function (id) {
    var it = this.items[id];
    return it ? it.kind : null;
  };
  AssetLibrary.prototype.hasItem = function (id) { return !!this.items[id]; };

  AssetLibrary.prototype.resolve = function (id) {
    if (!id) return null;
    var e = this.entries[id];
    if (e) return e;
    var item = this.items[id];
    var canvas = HN.Placeholder.paint(item || { kind: 'bg', scene: 'school_hall', seed: (id || '').length });
    e = { id: id, kind: item ? item.kind : 'bg', img: canvas, isPlaceholder: true, state: 'placeholder' };
    this.entries[id] = e;
    return e;
  };

  AssetLibrary.prototype._markAsset = function (id, img) {
    var e = this.entries[id];
    if (!e) { e = { id: id, kind: (this.items[id] || {}).kind || 'bg' }; this.entries[id] = e; }
    e.img = img;
    e.isPlaceholder = false;
    e.state = 'asset';
    if (this._onChange) this._onChange(id, 'asset');
  };
  AssetLibrary.prototype._markMissing = function (id) {
    this.resolve(id); // 플레이스홀더 보장
    if (this._onChange) this._onChange(id, 'placeholder');
  };

  /* 후보 경로: assets/<base>.<ext> (배치 기본 위치) → assets/img/<base>.<ext> (폴더 정리 시)
     확장자 순서: webp → png → jpg */
  AssetLibrary.prototype._candidateUrls = function (base) {
    var urls = [], exts = this.manifest.imgExts, i;
    for (i = 0; i < exts.length; i++) urls.push(this.manifest.dirs.imgRoot + base + '.' + exts[i]);
    for (i = 0; i < exts.length; i++) urls.push(this.manifest.dirs.img + base + '.' + exts[i]);
    return urls;
  };

  AssetLibrary.prototype._loadImage = function (id) {
    if (this._imgPromise[id]) return this._imgPromise[id];
    var self = this, item = this.items[id];
    if (!item) return Promise.resolve(false);
    var base = item.base || id;
    var urls = this._candidateUrls(base), i = 0;
    var p = new Promise(function (resolve) {
      function next() {
        if (i >= urls.length) { self._markMissing(id); resolve(false); return; }
        var url = urls[i++];
        var img = new Image();
        img.decoding = 'async';
        img.onload = function () {
          if (!img.naturalWidth) { next(); return; }
          self._markAsset(id, img); resolve(true);
        };
        img.onerror = function () { next(); };
        img.src = url;
      }
      next();
    });
    this._imgPromise[id] = p;
    return p;
  };

  AssetLibrary.prototype._loadVideo = function (id) {
    if (this._vidPromise[id]) return this._vidPromise[id];
    var self = this, item = this.items[id];
    if (!item) return Promise.resolve(false);
    var base = item.base || id;
    var urls = [this.manifest.dirs.videoRoot + base + '.mp4', this.manifest.dirs.video + base + '.mp4'];
    var v = document.createElement('video');
    /* 모바일 자동재생 호환: muted + playsinline + autoplay (iOS/Android/GitHub Pages) */
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.loop = false; v.controls = false;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x5-playsinline', ''); v.setAttribute('disablepictureinpicture', '');
    v.preload = 'auto';
    var rec = { state: 'loading', el: v, url: urls[0] };
    this.videos[id] = rec;
    var p = new Promise(function (resolve) {
      var done = false, idx = 0;
      function fin(ok) {
        if (done) return; done = true;
        rec.state = ok ? 'ready' : 'missing';
        if (self._onChange) self._onChange(id, rec.state);
        resolve(ok);
      }
      function onData() {
        if (!(v.videoWidth > 0)) return;
        if (!done) { fin(true); return; }
        /* 타임아웃 뒤 늦게 도착해도 준비되면 ready로 승격 (인트로 영상이 늦게라도 재생되도록) */
        if (rec.state !== 'ready') {
          rec.state = 'ready';
          if (self._onChange) self._onChange(id, rec.state);
        }
      }
      function tryNext() {
        if (idx >= urls.length) { fin(false); return; }
        rec.url = urls[idx++];
        v.src = rec.url;
        try { v.load(); } catch (e) { }
      }
      v.addEventListener('loadeddata', onData);
      v.addEventListener('canplay', onData);
      v.addEventListener('canplaythrough', onData);
      v.addEventListener('error', function () { if (done) { rec.state = 'missing'; } else { tryNext(); } });
      tryNext();
      setTimeout(function () { fin(rec.state === 'ready'); }, 6000);
    });
    this._vidPromise[id] = p;
    return p;
  };

  AssetLibrary.prototype.resolveVideo = function (id) {
    var rec = this.videos[id];
    if (rec && rec.state === 'ready') return rec.el;
    return null;
  };

  /* 지연 로딩: 넘긴 id 목록만(옵션 video) 불러온다. 동시성 제한 4 */
  AssetLibrary.prototype.preload = function (ids, opts) {
    opts = opts || {};
    var self = this;
    var imgQueue = [], vidQueue = [];
    (ids || []).forEach(function (id) {
      var item = self.items[id];
      if (!item) return;
      if (item.kind === 'vid') { if (opts.video) vidQueue.push(id); }
      else imgQueue.push(id);
    });
    function runPool(queue, worker, limit) {
      var idx = 0, active = 0;
      return new Promise(function (resolve) {
        if (!queue.length) { resolve(); return; }
        function pump() {
          if (idx >= queue.length && active === 0) { resolve(); return; }
          while (active < limit && idx < queue.length) {
            (function (id) {
              active++;
              worker(id).then(function () { active--; pump(); }, function () { active--; pump(); });
            })(queue[idx++]);
          }
        }
        pump();
      });
    }
    var pImgs = runPool(imgQueue, function (id) { return self._loadImage(id); }, 4);
    var pVids = runPool(vidQueue, function (id) { return self._loadVideo(id); }, 1);
    return Promise.all([pImgs, pVids]);
  };

  /* 스테이지 정의에서 쓰이는 에셋 id 수집 (stages.js 데이터 기반) */
  AssetLibrary.prototype.collectStageIds = function (stage) {
    var ids = {}, self = this;
    function add(id) { if (typeof id === 'string' && id) ids[id] = true; }
    if (!stage) return [];
    add(stage.intro && stage.intro.bg);
    add(stage.intro && stage.intro.video);
    add(stage.posterBg);
    (stage.extras || []).forEach(add);
    if (stage.beats) {
      Object.keys(stage.beats).forEach(function (k) {
        var b = stage.beats[k];
        add(b.bg); add(b.anomalyBg); add(b.posterBg);
        add(b.failScare); add(b.stalkerFar);
        (b.hotspots || []).forEach(function (h) {
          add(h.anomalyBg); add(h.scare); add(h.prop);
          if (h.steps) h.steps.forEach(function (s) {
            if (s.t === 'card' && s.clue) add(s.clue.prop);
            if (s.t === 'card' && s.card) add(s.card.prop);
          });
        });
        (b.completeSteps || []).forEach(function (s) { if (s.t === 'card' && s.clue) add(s.clue.prop); });
        if (b.clue) add(b.clue.prop);
      });
    }
    return Object.keys(ids);
  };

  AssetLibrary.prototype.summary = function () {
    var loaded = 0, ph = 0, pending = 0, planned = 0, imgTotal = 0, vidTotal = 0;
    var self = this;
    Object.keys(this.items).forEach(function (id) {
      var it = self.items[id];
      if (it.planned) { planned++; return; }
      if (it.kind === 'vid') { vidTotal++; return; }
      imgTotal++;
      var e = self.entries[id];
      if (e && e.state === 'asset') loaded++;
      else if (e && e.state === 'placeholder') ph++;
      else pending++;
    });
    var vidsReady = 0, vidsMissing = 0;
    Object.keys(this.videos).forEach(function (id) {
      if (self.items[id] && self.items[id].planned) return;
      if (self.videos[id].state === 'ready') vidsReady++;
      else if (self.videos[id].state === 'missing') vidsMissing++;
    });
    return { images: { loaded: loaded, placeholder: ph, pending: pending, total: imgTotal }, videos: { ready: vidsReady, missing: vidsMissing, total: vidTotal }, planned: planned };
  };

  /* RGB 색수차용 틴트 캔버스 (지연 생성 · 스케일 다운 캐시) */
  AssetLibrary.prototype.getTinted = function (entry, color) {
    if (!entry) return null;
    if (!entry._tints) entry._tints = {};
    if (entry._tints[color]) return entry._tints[color];
    var cw = 480, ch = 854;
    var c = mkCanvas(cw, ch), x = c.getContext('2d');
    try { x.drawImage(entry.img, 0, 0, cw, ch); } catch (e) { }
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color; x.fillRect(0, 0, cw, ch);
    entry._tints[color] = c;
    return c;
  };

  /* 미니게임 실루엣용 부드러운 타원 마스크 컷아웃 (사진 사각 테두리 제거) */
  AssetLibrary.prototype.getCutout = function (entry) {
    if (!entry) return null;
    if (entry._cutout) return entry._cutout;
    var cw = 360, ch = 640;
    var c = mkCanvas(cw, ch), x = c.getContext('2d');
    try { x.drawImage(entry.img, 0, 0, cw, ch); } catch (e) { }
    x.globalCompositeOperation = 'destination-in';
    x.save();
    x.translate(cw / 2, ch * 0.44);
    x.scale(1.0, 1.32);
    var g = x.createRadialGradient(0, 0, cw * 0.06, 0, 0, cw * 0.58);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.42, 'rgba(0,0,0,0.96)');
    g.addColorStop(0.68, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.86, 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(-cw, -ch, cw * 2, ch * 2);
    x.restore();
    entry._cutout = c;
    return c;
  };

  HN.AssetLibrary = AssetLibrary;
})();
