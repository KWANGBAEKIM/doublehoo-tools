/* =====================================================================
   《자정의 폐교동》 v2.0 — DOORS 리부트 · rooms.js
   8개 구역 · 30개 문(DOOR 001 → DOOR 030) 데이터.
   좌표는 실사 배경(1080×1920) 기준 % (world 컨테이너가 9:16 비율 고정).
   오브젝트 키:
     door   {x,y,w,h} 다음 방으로 가는 문 (잠긴 문이면 locked:true → 열쇠 필요)
     hide   {x,y,w,h} 숨을 곳 (사물함·옷장·캐비닛·커튼·천막 …)
     search {x,y,w,h} 뒤질 곳 (코인·배터리·열쇠·부적)
     bg     배경 webp 파일명
     tone   색조 클래스 ('' | 'red' | 'cold' | 'green' | 'warm' | 'sick')
     locked 열쇠가 필요한 문인지
     loot   {kind:'coins'|'battery'|'key'|'talisman', amount}
     entity null | {type:'RUSH'|'AMBUSH'|'SCREECH'|'EYES'|'SEEK', ...옵션}
     tut    첫 1~2개 방 미니 튜토리얼 키 ('door' | 'hide')
   ===================================================================== */
(function (HG) {
  'use strict';

  HG.ZONES = [
    { id: 'school',   name: '폐교',             amb: 'school'   },
    { id: 'hospital', name: '폐정신병원',       amb: 'hospital' },
    { id: 'house',    name: '시골 폐가',        amb: 'house'    },
    { id: 'boiler',   name: '지하 보일러실',    amb: 'boiler'   },
    { id: 'subway',   name: '폐지하철역',       amb: 'subway'   },
    { id: 'park',     name: '폐유원지',         amb: 'park'     },
    { id: 'cabin',    name: '폐터널·산장',      amb: 'tunnel'   },
    { id: 'parking',  name: '지하주차장',       amb: 'parking'  }
  ];

  /* 배경별 핫스팟 좌표 (x, y, w, h — %) — v2.1: 알약형 마커가 화면 밖으로 잘리지 않도록
     모든 중심을 월드 가로 18~82% · 세로 19~74% 안으로 정돈(좌우 반전 방에서도 대칭이라 동일). */
  var A = {
    hall:    { door: { x: 20, y: 34, w: 15, h: 26 }, hide: { x: 40, y: 38, w: 16, h: 28 }, search: { x: 62, y: 44, w: 18, h: 14 } },
    classrm: { door: { x: 61, y: 30, w: 15, h: 26 }, hide: { x: 37, y: 46, w: 24, h: 16 }, search: { x: 12, y: 58, w: 22, h: 14 } },
    infirm:  { door: { x: 22, y: 42, w: 15, h: 30 }, hide: { x: 44, y: 44, w: 16, h: 28 }, search: { x: 66, y: 52, w: 16, h: 14 } },
    ward:    { door: { x: 36, y: 42, w: 14, h: 24 }, hide: { x: 18, y: 46, w: 14, h: 28 }, search: { x: 58, y: 58, w: 20, h: 14 } },
    corrid:  { door: { x: 30, y: 36, w: 13, h: 24 }, hide: { x: 48, y: 34, w: 14, h: 32 }, search: { x: 68, y: 46, w: 14, h: 16 } },
    waitrm:  { door: { x: 64, y: 26, w: 16, h: 30 }, hide: { x: 34, y: 50, w: 24, h: 22 }, search: { x: 18, y: 28, w: 20, h: 16 } },
    living:  { door: { x: 44, y: 42, w: 13, h: 30 }, hide: { x: 22, y: 34, w: 18, h: 32 }, search: { x: 64, y: 62, w: 16, h: 12 } },
    kitchen: { door: { x: 66, y: 32, w: 16, h: 30 }, hide: { x: 22, y: 50, w: 20, h: 22 }, search: { x: 22, y: 26, w: 22, h: 16 } },
    boiler:  { door: { x: 22, y: 30, w: 15, h: 30 }, hide: { x: 42, y: 34, w: 14, h: 36 }, search: { x: 62, y: 50, w: 20, h: 20 } },
    platform:{ door: { x: 30, y: 36, w: 14, h: 24 }, hide: { x: 54, y: 32, w: 16, h: 36 }, search: { x: 18, y: 62, w: 22, h: 12 } },
    train:   { door: { x: 44, y: 38, w: 13, h: 24 }, hide: { x: 22, y: 56, w: 18, h: 14 }, search: { x: 64, y: 56, w: 16, h: 14 } },
    carousel:{ door: { x: 22, y: 40, w: 14, h: 28 }, hide: { x: 44, y: 46, w: 18, h: 22 }, search: { x: 66, y: 66, w: 16, h: 12 } },
    tent:    { door: { x: 38, y: 22, w: 18, h: 26 }, hide: { x: 64, y: 26, w: 18, h: 34 }, search: { x: 20, y: 52, w: 22, h: 18 } },
    tunnel:  { door: { x: 34, y: 28, w: 24, h: 28 }, hide: { x: 18, y: 58, w: 16, h: 22 }, search: { x: 66, y: 56, w: 16, h: 14 } },
    cabin:   { door: { x: 64, y: 32, w: 18, h: 34 }, hide: { x: 22, y: 34, w: 16, h: 30 }, search: { x: 24, y: 68, w: 26, h: 12 } },
    parking: { door: { x: 44, y: 30, w: 16, h: 24 }, hide: { x: 22, y: 36, w: 14, h: 34 }, search: { x: 66, y: 56, w: 16, h: 14 } },
    elevator:{ door: { x: 34, y: 30, w: 24, h: 34 }, hide: { x: 18, y: 32, w: 14, h: 32 }, search: { x: 64, y: 32, w: 16, h: 20 } }
  };

  /* 2.5D 공간감 — 같은 배경도 방마다 크롭·줌(1.0~1.35x)·좌/우 오프셋·좌우 반전으로 다르게 보인다.
     (game.js fitView() 가 핫스팟이 화면 밖으로 나가지 않도록 x·y·z를 자동 보정) */
  var V = {
    1:  { z: 1.00, x: 0,  y: 0,  flip: false },
    2:  { z: 1.12, x: 2,  y: 0,  flip: true  },
    3:  { z: 1.18, x: -2, y: -2, flip: false },
    4:  { z: 1.15, x: 2,  y: -3, flip: true  },
    5:  { z: 1.08, x: -2, y: 0,  flip: false },
    6:  { z: 1.22, x: 1,  y: -4, flip: true  },
    7:  { z: 1.12, x: 2,  y: -2, flip: false },
    8:  { z: 1.20, x: -2, y: -3, flip: true  },
    9:  { z: 1.06, x: 0,  y: 0,  flip: false },
    10: { z: 1.02, x: 0,  y: -2, flip: false },
    11: { z: 1.14, x: 2,  y: -3, flip: false },
    12: { z: 1.26, x: -2, y: -4, flip: true  },
    13: { z: 1.08, x: 0,  y: 0,  flip: false },
    14: { z: 1.22, x: 1,  y: -4, flip: true  },
    15: { z: 1.35, x: -2, y: -5, flip: false },
    16: { z: 1.06, x: 1,  y: -2, flip: false },
    17: { z: 1.03, x: 0,  y: 0,  flip: false },
    18: { z: 1.28, x: -1, y: -4, flip: true  },
    19: { z: 1.12, x: 2,  y: -3, flip: false },
    20: { z: 1.05, x: -2, y: 0,  flip: true  },
    21: { z: 1.30, x: 2,  y: -5, flip: true  },
    22: { z: 1.02, x: 0,  y: 0,  flip: false },
    23: { z: 1.12, x: -2, y: -2, flip: false },
    24: { z: 1.25, x: 2,  y: -4, flip: true  },
    25: { z: 1.00, x: 0,  y: 0,  flip: false },
    26: { z: 1.20, x: -2, y: -3, flip: true  },
    27: { z: 1.04, x: 0,  y: 0,  flip: false },
    28: { z: 1.16, x: 2,  y: -2, flip: true  },
    29: { z: 1.14, x: -2, y: -4, flip: false },
    30: { z: 1.06, x: 0,  y: 0,  flip: false }
  };

  /* 30개 문 — room(n, zone, bg, anchorKey, tone, opts) */
  function room(n, zone, bg, anchor, tone, opts) {
    var a = A[anchor];
    var o = opts || {};
    var v = V[n] || { z: 1, x: 0, y: 0, flip: false };
    return {
      n: n,
      zone: zone,
      bg: bg,
      tone: tone || '',
      door: a.door,
      hide: a.hide,
      search: a.search,
      locked: !!o.locked,
      loot: o.loot || { kind: 'coins', amount: 10 },
      entity: o.entity || null,
      tut: o.tut || null,
      view: { z: v.z, x: v.x, y: v.y, flip: !!v.flip }
    };
  }

  var R = [];
  R[1]  = room(1,  0, 'bg01_school_hall_normal.webp',    'hall',    '',        { loot: { kind: 'coins', amount: 12 }, tut: 'door' });
  R[2]  = room(2,  0, 'bg02_school_class_normal.webp',    'classrm', '',        { loot: { kind: 'battery', amount: 40 }, entity: { type: 'RUSH', window: 2600 }, tut: 'hide' });
  R[3]  = room(3,  0, 'bg03_school_infirmary.webp',      'infirm',  '',        { locked: true, loot: { kind: 'key' } });
  R[4]  = room(4,  0, 'bg01_school_hall_anomaly.webp',   'hall',    'cold',    { loot: { kind: 'coins', amount: 18 }, entity: { type: 'SCREECH', window: 1600 } });
  R[5]  = room(5,  1, 'bg06_hospital_waitroom.webp',     'waitrm',  'sick',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'RUSH', window: 2300 } });
  R[6]  = room(6,  1, 'bg05_hospital_corridor_dark.webp','corrid',  'green',   { loot: { kind: 'coins', amount: 20 }, entity: { type: 'EYES' } });
  R[7]  = room(7,  1, 'bg04_hospital_ward_normal.webp',  'ward',    'sick',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'AMBUSH', passes: 2, window: 2400 } });
  R[8]  = room(8,  1, 'bg04_hospital_ward_anomaly.webp', 'ward',    'green',   { loot: { kind: 'talisman' }, entity: { type: 'EYES' } });
  R[9]  = room(9,  2, 'bg08_house_kitchen.webp',         'kitchen', 'warm',    { loot: { kind: 'talisman' }, entity: { type: 'SCREECH', window: 1500 } });
  R[10] = room(10, 2, 'bg07_house_living_normal.webp',   'living',  'warm',    { locked: true, loot: { kind: 'key' } });
  R[11] = room(11, 2, 'bg07_house_living_anomaly.webp',  'living',  'sick',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'RUSH', window: 2100 } });
  R[12] = room(12, 2, 'bg08_house_kitchen.webp',         'kitchen', 'cold',    { loot: { kind: 'coins', amount: 30 }, entity: { type: 'AMBUSH', passes: 3, window: 2300 } });
  R[13] = room(13, 3, 'bg09_basement_boiler.webp',       'boiler',  'warm',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'EYES' } });
  R[14] = room(14, 3, 'bg09_basement_boiler.webp',       'boiler',  'red',     { loot: { kind: 'coins', amount: 35 }, entity: { type: 'RUSH', window: 2000 } });
  R[15] = room(15, 3, 'bg09_basement_boiler.webp',       'boiler',  'cold',    { locked: true, loot: { kind: 'key' }, entity: { type: 'AMBUSH', passes: 3, window: 2100 } });
  R[16] = room(16, 4, 'bg10_subway_platform_normal.webp','platform','green',   { loot: { kind: 'coins', amount: 25 }, entity: { type: 'SCREECH', window: 1500 } });
  R[17] = room(17, 4, 'bg11_subway_train_inside.webp',   'train',   'warm',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'RUSH', window: 1900 } });
  R[18] = room(18, 4, 'bg10_subway_platform_anomaly.webp','platform','red',    { loot: { kind: 'talisman' }, entity: { type: 'EYES' } });
  R[19] = room(19, 5, 'bg12_park_carousel_normal.webp',  'carousel','warm',    { loot: { kind: 'talisman' }, entity: { type: 'AMBUSH', passes: 3, window: 2100 } });
  R[20] = room(20, 5, 'bg13_park_tent_dark.webp',        'tent',    'cold',    { locked: true, loot: { kind: 'key' } });
  R[21] = room(21, 5, 'bg12_park_carousel_anomaly.webp', 'carousel','red',     { loot: { kind: 'coins', amount: 40 }, entity: { type: 'RUSH', window: 1900 } });
  R[22] = room(22, 6, 'bg14_tunnel_entrance.webp',       'tunnel',  'cold',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'AMBUSH', passes: 3, window: 2000 } });
  R[23] = room(23, 6, 'bg15_cabin_window_normal.webp',   'cabin',   'warm',    { loot: { kind: 'coins', amount: 40 }, entity: { type: 'EYES' } });
  R[24] = room(24, 6, 'bg15_cabin_window_anomaly.webp',  'cabin',   'cold',    { locked: true, loot: { kind: 'key' }, entity: { type: 'RUSH', window: 1800 } });
  R[25] = room(25, 7, 'bg16_parking_b3_normal.webp',     'parking', 'green',   { loot: { kind: 'coins', amount: 40 }, entity: { type: 'SEEK', taps: 5, rushMs: 2800, chooseMs: 7000 } });
  R[26] = room(26, 7, 'bg16_parking_b3_anomaly.webp',    'parking', 'cold',    { loot: { kind: 'battery', amount: 40 }, entity: { type: 'SEEK', taps: 6, rushMs: 2700, chooseMs: 7000 } });
  R[27] = room(27, 7, 'bg17_elevator_inside.webp',       'elevator','green',   { loot: { kind: 'coins', amount: 50 }, entity: { type: 'SEEK', taps: 6, rushMs: 2600, chooseMs: 6500 } });
  R[28] = room(28, 7, 'bg16_parking_b3_normal.webp',     'parking', 'red',     { loot: { kind: 'coins', amount: 55 }, entity: { type: 'SEEK', taps: 7, rushMs: 2500, chooseMs: 6500 } });
  R[29] = room(29, 7, 'bg17_elevator_inside.webp',       'elevator','out',     { loot: { kind: 'battery', amount: 40 }, entity: { type: 'SEEK', taps: 7, rushMs: 2400, chooseMs: 6500 } });
  R[30] = room(30, 7, 'bg17_elevator_inside.webp',       'elevator','red',     { loot: { kind: 'coins', amount: 60 }, entity: { type: 'SEEK', taps: 8, rushMs: 2800, chooseMs: 6000 } });

  HG.ROOMS = R;
  HG.TOTAL_DOORS = 30;

  /* SEEK 3문의 가짜 문 번호 — 진짜 문 번호와 겹치지 않는 결정적 값 */
  HG.fakePlateNumbers = function (n) {
    var a = ((n + 6) % 30) + 1;
    var b = ((n + 17) % 30) + 1;
    if (a === n) { a = (a % 30) + 1; }
    if (b === n || b === a) { b = ((b + 3) % 30) + 1; }
    return [a, b];
  };

  /* 종료 배경 */
  HG.ENDING_BG = 'fx02_ending_dawn_shadow.webp';
  HG.TITLE_BG = 'bg01_school_hall_normal.webp';

  /* 추가 발주 신규 이미지 드롭인 슬롯 4종 (파일 있으면 자동 사용, 없으면 CSS/기존 에셋 폴백) */
  HG.DROPIN = {
    locker:  { file: 'assets/locker_inside_pov.webp', cls: 'has-locker-art' },
    rushBlur:{ file: 'assets/entity_rush_blur.webp',  cls: 'has-rush-art'   },
    eyes:    { file: 'assets/entity_eyes_cluster.webp', cls: 'has-eyes-art' },
    door:    { file: 'assets/door_closed_frame.webp', cls: 'has-door-art'  }
  };
})(window.HG = window.HG || {});
