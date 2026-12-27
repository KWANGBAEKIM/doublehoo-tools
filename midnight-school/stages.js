/* =====================================================================
 《자정의 폐교동》 HTML5 v1 — stages.js (모듈형 스테이지 데이터)
  ---------------------------------------------------------------------
  · 8개 구역 로드맵 (약 30분 플레이 목표)
      Stage 1 폐교        → 완성 (플레이 가능)
      Stage 2 폐정신병원  → 완성
      Stage 3 시골 폐가   → 완성
      Stage 4 지하 보일러실 → 완성
      Stage 5 폐지하철역  → 완성 (비상등 타이밍 탈출)
      Stage 6 심야 폐유원지 → 완성 (숨소리 홀드)
      Stage 7 폐터널·산장 → 완성 (이상현상→노크 갑툭튀)
      Stage 8 폐아파트 지하주차장 → 완성 (최종 러시 → TRUE 새벽 엔딩)
      · v1 정식 완결: 8개 구역 전량 플레이 가능
  · 스테이지 추가 방법:
      1) HN.StageData.stages 에 새 객체를 push (beats / intro / plannedAssets)
      2) status:'ready' 로 바꾸고 배경·점프스케어 id를 assets-manifest.js 에 등록
      3) game.js 수정 불필요 — 데이터만으로 로딩·세이브·흐름이 연결됨
  · 비트(beat) 종류:
      type:'explore' (기본) — bg + hotspots[]
      type:'timing'  — 비상등 타이밍 이동 미니게임 (Stage 2)
      type:'breath'  — 숨소리 홀드 미니게임 (Stage 3)
      type:'rush'    — 철문 개방 최종 러시 (Stage 4)
  · hotspot 모드:
      'tap'   : 살짝 누르기
      'hold'  : 길게 누르기 → 확대(anomalyBg) → 점프스케어(scare) / 밸브(valve)
  · steps 액션 DSL:
      {t:'say', lines:[...]} · {t:'card', card:{id?, prop, name, desc}}
      {t:'set', flags:{...}} · {t:'sfx', name} · {t:'goto', beat}
      {t:'stage', index} · {t:'ending'} · {t:'wait', ms} · {t:'shake', v}
  ===================================================================== */
(function () {
  'use strict';

  var HN = (window.HORROR = window.HORROR || {});

  /* ---------- 공통 클루 카드 ---------- */
  var CLUES = {
    s1_c1: { id: 's1_c1', prop: 'prop01_attendance_book', name: '찢어진 출석부 (1/3)', desc: '사물함 틈에서 나온 젖은 종이 조각. 번진 글씨는 읽히지 않는다.' },
    s1_c2: { id: 's1_c2', prop: 'prop01_attendance_book', name: '찢어진 출석부 (2/3)', desc: '책상 밑에서 찾은 조각. 이름 칸 하나가 검게 지워져 있다.' },
    s1_c3: { id: 's1_c3', prop: 'prop01_attendance_book', name: '찢어진 출석부 (3/3)', desc: '침대 밑에서 나온 마지막 조각. 세 장을 맞추면 자물쇠가 풀린다.' },
    s3_talisman: { id: 's3_talisman', prop: 'prop04_talisman_note', name: '바랜 부적 종이', desc: '장롱 안에서 나온 누런 종이. 붉은 획이 무엇을 뜻하는지 알 수 없다.' },
    s3_key: { id: 's3_key', prop: 'prop02_rusty_key', name: '녹슨 열쇠', desc: '싱크대 아래에서 찾은 열쇠. 부적과 함께 현관문에 맞춰야 한다.' },
    s5_card: { id: 's5_card', prop: 'prop05_subway_card', name: '찢어진 교통카드', desc: '승강장 타일 위에 떨어져 있던 교통카드. 잔액 표시창이 깨진 채 번져 있다.' },
    s6_ticket: { id: 's6_ticket', prop: 'prop06_park_ticket', name: '젖은 입장권', desc: '회전목마 말들 사이에서 떨어진 낡은 입장권. 「야간 운행 — 자정부터」 라고 번져 있다.' },
    s7_lantern: { id: 's7_lantern', prop: 'prop07_cabin_lantern', name: '녹슨 랜턴', desc: '산장 창틀 위에 놓여 있던 랜턴. 유리가 깨진 채로, 심지가 아직 따뜻하다.' },
    s8_fob: { id: 's8_fob', prop: 'prop08_apt_fob_key', name: '입주민 차키 고리', desc: '주차장 바닥을 굴러다니던 차키 고리. 엘리베이터 리더기를 열 수 있을 것 같다.' }
  };

  /* ==================================================================
     STAGE 1 — 폐교
  ================================================================== */
  var stage1 = {
    id: 'stage1', index: 1, status: 'ready',
    title: '제1구역 · 폐교', name: '폐교', short: '폐교', subtitle: '자정의 폐교 3층 복도',
    startBeat: 's1_hall',
    intro: { bg: 'bg01_school_hall_normal', video: 'vid01_intro_corridor', kicker: '제1구역', title: '폐교', sub: '자정의 3층 복도 · 떨어진 출석부', duration: 4.2 },
    beats: {
      s1_hall: {
        id: 's1_hall', type: 'explore', bg: 'bg01_school_hall_normal', location: '폐교 3층 복도',
        enterText: [
          '자정 00시 정각. 등 뒤에서 철문이 쾅— 하고 닫혔다.',
          '손전등은 하나뿐이다. 복도 끝은 칠흑 같고… 어디선가 물방울 소리가 들린다.',
          '손전등을 비춰 단서를 찾자.'
        ],
        objective: function (g) { return '찢어진 출석부 조각 찾기 (' + g.clueCount + '/3)'; },
        hotspots: [
          {
            id: 'h_end', x: 0.50, y: 0.42, r: 0.105, mode: 'hold', once: true,
            label: '복도 끝 어둠', hint: '길게 눌러 확대',
            anomalyBg: 'bg01_school_hall_anomaly', scare: 'js01_school_girl_closeup',
            peekText: '복도 끝 어둠 속… 사람 같은 형체가 고개를 꺾고 서 있다.',
            steps: [
              { t: 'say', lines: ['…방금, 저기 무언가 있었다.', '착각이야. 이런 곳에서 혼자 겁먹은 거지.'] }
            ]
          },
          {
            id: 'h_locker', x: 0.87, y: 0.50, r: 0.105, mode: 'hold', once: true,
            label: '창가 사물함', hint: '길게 눌러 들여다보기',
            scare: 'js02_school_locker_peek',
            peekText: '복도 창가 벽에 낡은 사물함이 붙어 있다. …문이 안쪽에서 살짝 밀려 있다.',
            steps: [
              { t: 'say', lines: ['사물함 틈, 창백한 얼굴이 카메라를 똑바로 노려보고 있었다…!', '…문이 부딪히며 무언가 떨어졌다. 찢어진 출석부 조각이다.'] },
              { t: 'card', card: CLUES.s1_c1 }
            ]
          },
          { id: 'h_class', x: 0.14, y: 0.50, r: 0.10, mode: 'tap', label: '교실 문', goto: 's1_class' },
          { id: 'h_clinic', x: 0.31, y: 0.43, r: 0.07, mode: 'tap', label: '보건실 문', goto: 's1_clinic' }
        ]
      },

      s1_class: {
        id: 's1_class', type: 'explore', bg: 'bg02_school_class_normal', location: '폐교 교실',
        enterText: ['책걸상이 쓰러진 교실. 달빛이 찢어진 커튼 사이로 비스듬히 들어온다.', '누군가 방금까지 여기 앉아 있었던 것처럼, 분필 가루가 떠다닌다.'],
        objective: function (g) { return '교실 단서 조사 (' + g.clueCount + '/3)'; },
        hotspots: [
          {
            id: 'c_desk', x: 0.68, y: 0.63, r: 0.10, mode: 'tap', once: true,
            label: '뒤집힌 책걸상', steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'card', card: CLUES.s1_c2 }
            ]
          },
          {
            id: 'c_board', x: 0.51, y: 0.41, r: 0.11, mode: 'tap',
            label: '칠판', steps: [{ t: 'say', lines: ['칠판에 흐릿한 분필 자국이 남아 있다.', "'오늘도 아무도 출석하지 않았다.'"] }]
          },
          {
            id: 'c_window', x: 0.15, y: 0.38, r: 0.10, mode: 'tap',
            label: '찢어진 커튼', steps: [{ t: 'say', lines: ['창밖은 칠흑 같다. 찢어진 커튼만이 바람 없이 흔들린다…'] }]
          },
          { id: 'c_door', x: 0.87, y: 0.45, r: 0.085, mode: 'tap', label: '복도로 돌아가기', goto: 's1_hall' }
        ]
      },

      s1_clinic: {
        id: 's1_clinic', type: 'explore', bg: 'bg03_school_infirmary', location: '폐교 보건실',
        enterText: ['찢어진 흰 커튼이 바람도 없는데 흔들린다.', '약품장 유리문과 낡은 철제 침대. — 이곳이 마지막 단서가 있는 곳이다.'],
        objective: function (g) { return g.clueCount >= 3 ? '보건실 철문 열기' : '찢어진 출석부 조각 모으기 (' + g.clueCount + '/3)'; },
        hotspots: [
          {
            id: 'i_bed', x: 0.48, y: 0.55, r: 0.125, mode: 'tap', once: true, require: { clues: 2 },
            lockedText: '침대 밑이 어둡다. 먼저 교실과 복도에서 단서를 더 찾아야 할 것 같다.',
            label: '철제 침대 밑', steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'say', lines: ['침대 밑 먼지 속에서 마지막 출석부 조각을 꺼냈다.', '세 조각이 모두 모였다. 철문으로 가자.'] },
              { t: 'card', card: CLUES.s1_c3 }
            ]
          },
          {
            id: 'i_mirror', x: 0.12, y: 0.46, r: 0.11, mode: 'hold', once: true,
            label: '약품장 유리문', hint: '길게 눌러 들여다보기', scare: 'fx01_mirror_reflection_scare',
            peekText: '약품장 유리문에 내 모습이 비친다… 뭔가, 이상하다.',
            steps: [{ t: 'say', lines: ['유리문 속의 내가… 나보다 반 박자 늦게 움직였다.', '비친 얼굴이, 웃고 있었다.'] }]
          },
          {
            id: 'i_curtain', x: 0.89, y: 0.44, r: 0.10, mode: 'tap',
            label: '찢어진 흰 커튼', steps: [{ t: 'say', lines: ['커튼 뒤에는 아무것도 없다. …방금, 숨소리였나?'] }]
          },
          {
            id: 'i_exit', x: 0.84, y: 0.80, r: 0.10, mode: 'tap', require: { clues: 3 },
            lockedText: '철문에는 3자리 자물쇠가 걸려 있다. 출석부 조각이 더 필요하다.',
            label: '철문 자물쇠', steps: [
              { t: 'sfx', name: 'creak' },
              { t: 'say', lines: ['세 조각을 맞추자 자물쇠가 스스로 풀린다.', '문 너머 — 소독약 냄새가 진동하는 폐정신병원이 펼쳐진다.'] },
              { t: 'stage', index: 2 }
            ]
          },
          { id: 'i_back', x: 0.10, y: 0.88, r: 0.08, mode: 'tap', label: '복도로 돌아가기', goto: 's1_hall' }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 2 — 폐정신병원
  ================================================================== */
  var stage2 = {
    id: 'stage2', index: 2, status: 'ready',
    title: '제2구역 · 폐정신병원', name: '폐정신병원', short: '폐정신병원', subtitle: '봉인된 야간 병동',
    startBeat: 's2_ward',
    intro: { bg: 'bg04_hospital_ward_normal', video: 'vid02_hospital_approach', kicker: '제2구역', title: '폐정신병원', sub: '봉인된 야간 병동 · 깜빡이는 비상등', duration: 4.2 },
    beats: {
      s2_ward: {
        id: 's2_ward', type: 'explore', bg: 'bg04_hospital_ward_normal', location: '폐정신병원 병동',
        enterText: [
          '징그러운 소독약 냄새. 녹슨 철제 침대가 늘어선 병동이다.',
          '초록빛 형광등 아래, 누군가 휠체어 옆에 서 있다가… 깜빡임과 함께 사라졌다.',
          '복도 끝 비상등이 켜져 있다. 그곳으로 가야 마스터키를 얻을 수 있다.'
        ],
        objective: function (g) { return g.flags.s2_master ? '대기실 문 열고 나가기' : '병동을 조사하고 비상등 복도로'; },
        hotspots: [
          {
            id: 'w_wheelchair', x: 0.66, y: 0.64, r: 0.13, mode: 'hold', once: true,
            label: '녹슨 휠체어', hint: '길게 눌러 확대',
            anomalyBg: 'bg04_hospital_ward_anomaly', scare: 'js04_hospital_crawler',
            focusX: 0.84, focusY: 0.30,
            peekText: '휠체어 옆 오른쪽 벽… 사람 것 같지 않은 긴 그림자가 드리워져 있다.',
            steps: [{ t: 'say', lines: ['천장 모서리… 저건 사람의 팔다리가 아니다.', '저것이 벽을 타고 기어 내려왔다.'] }]
          },
          {
            id: 'w_badge', x: 0.20, y: 0.78, r: 0.09, mode: 'tap', once: true,
            label: '바닥의 무언가', steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'card', card: { prop: 'prop03_hospital_badge', name: '부서진 출입카드', desc: "'야간 당직' 이라는 흔적만 남은 플라스틱 카드. 사진은 긁혀 있다." } }
            ]
          },
          {
            id: 'w_corridor', x: 0.57, y: 0.37, r: 0.075, mode: 'tap',
            label: '비상등 복도로', goto: 's2_corridor'
          },
          {
            id: 'w_waitroom', x: 0.40, y: 0.40, r: 0.07, mode: 'tap', require: { flag: 's2_master' },
            lockedText: '대기실 문은 잠겨 있다. 야간 당직 마스터키가 필요하다.',
            label: '대기실 문', goto: 's2_waitroom'
          }
        ]
      },

      s2_corridor: {
        id: 's2_corridor', type: 'timing', bg: 'bg05_hospital_corridor_dark', location: '폐정신병원 — 막다른 복도',
        rules: '비상등이 켜지면 멈춰라. 꺼진 어둠 속에서만 이동할 수 있다.\n화면을 누르고 있으면 이동한다.',
        subRule: '비상등 ON → 멈춤 · OFF → 이동',
        failScare: 'js03_hospital_patient_tilt',
        failText: '비상등이 켜진 순간 움직였다. 복도 끝의 환자가 코앞까지 와 있었다.',
        lightOnMin: 1.3, lightOnMax: 2.0, lightOffMin: 1.0, lightOffMax: 1.45,
        startDelay: 1.8, speed: 0.30, grace: 0.10, alertTime: 0.50,
        objective: function () { return '비상등이 꺼진 틈에 복도 끝까지 이동'; },
        successSteps: [
          { t: 'set', flags: { s2_master: true } },
          { t: 'sfx', name: 'pickup' },
          { t: 'say', lines: ['어둠 속을 건너 철문 앞에 닿았다.', '벽에 걸린 마스터키를 챙겼다. 대기실 문이 열릴 것이다.'] },
          { t: 'goto', beat: 's2_waitroom' }
        ]
      },

      s2_waitroom: {
        id: 's2_waitroom', type: 'explore', bg: 'bg06_hospital_waitroom', location: '폐정신병원 대기실',
        enterText: [
          '마스터키로 문을 열자, 약품 냄새가 더 진해진 대기실이 나온다.',
          '벽에는 금이 간 거울. 거울 속에 희미한 실루엣이 비쳐 있다.'
        ],
        objective: function () { return '대기실을 조사하고 계단 철문으로'; },
        hotspots: [
          {
            id: 'r_mirror', x: 0.285, y: 0.385, r: 0.105, mode: 'hold', once: true,
            label: '금이 간 거울', hint: '길게 눌러 들여다보기', scare: 'js03_hospital_patient_tilt',
            peekText: '거울 속 실루엣… 고개가 이상한 각도로 꺾여 있다.',
            steps: [{ t: 'say', lines: ['거울 속에서 고개가 90도로 꺾인 환자가 나를 똑바로 보고 있었다.', '…돌아보니 아무도 없다. 거울에도 나만 남았다.'] }]
          },
          {
            id: 'r_cabinet', x: 0.33, y: 0.60, r: 0.11, mode: 'tap', once: true,
            label: '약품장', steps: [{ t: 'say', lines: ['약품장에는 빈 약병뿐이다.', "선반 아래 표찰이 떨어져 있다. — '야간 당직실 · 지하 1층'"] }]
          },
          {
            id: 'r_chair', x: 0.75, y: 0.55, r: 0.09, mode: 'tap',
            label: '대기 의자', steps: [{ t: 'say', lines: ['대기 의자 한 자리만 축축하다. 방금까지 누군가 앉아 있었던 것 같다.'] }]
          },
          {
            id: 'r_exit', x: 0.88, y: 0.42, r: 0.085, mode: 'tap', require: { flag: 's2_master' },
            lockedText: '계단 철문이 잠겨 있다. 마스터키가 필요하다.',
            label: '계단 철문', steps: [
              { t: 'sfx', name: 'creak' },
              { t: 'say', lines: ['철문 너머 계단은… 시골 폐가의 마루로 이어지고 있었다.', '이상하다. 방금 전까지 병원이었는데.'] },
              { t: 'stage', index: 3 }
            ]
          },
          { id: 'r_back', x: 0.14, y: 0.88, r: 0.09, mode: 'tap', label: '병동으로 돌아가기', goto: 's2_ward' }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 3 — 시골 폐가
  ================================================================== */
  var stage3 = {
    id: 'stage3', index: 3, status: 'ready',
    title: '제3구역 · 시골 폐가', name: '시골 폐가', short: '시골 폐가', subtitle: '세월이 멈춘 안방',
    startBeat: 's3_living',
    intro: { bg: 'bg07_house_living_normal', video: 'vid03_wardrobe_creak', kicker: '제3구역', title: '시골 폐가', sub: '세월이 멈춘 안방 · 장롱 속의 무언가', duration: 4.2 },
    beats: {
      s3_living: {
        id: 's3_living', type: 'explore', bg: 'bg07_house_living_normal', location: '폐가 안방',
        enterText: [
          '누런 벽지와 찢어진 장판. 세월이 멈춘 시골 폐가의 안방이다.',
          '…장롱 문이 살짝, 안쪽에서 밀려 있다.',
          '부엌으로 가는 문 너머는 캄캄하다. 먼저 안방을 살펴야 한다.'
        ],
        objective: function (g) { return g.clues.s3_talisman ? '부엌으로 가는 문 열기' : '안방 조사 — 장롱과 천장'; },
        hotspots: [
          {
            id: 'l_wardrobe', x: 0.42, y: 0.49, r: 0.14, mode: 'hold', once: true,
            label: '나무 장롱', hint: '길게 눌러 확대',
            anomalyBg: 'bg07_house_living_anomaly', scare: 'js05_house_wardrobe_face',
            focusX: 0.465, focusY: 0.47,
            peekText: '장롱 문 틈 사이로 하얀 손가락… 그리고 빛나는 두 눈이 보인다.',
            steps: [
              { t: 'say', lines: ['장롱 문이 활짝 열리며… 10cm 앞을 창백하고 주름진 얼굴이 메웠다…!', '…정신을 차려 보니 장롱 안에는 누런 종이 한 장만 남아 있었다.'] },
              { t: 'card', card: CLUES.s3_talisman }
            ]
          },
          {
            id: 'l_ceiling', x: 0.70, y: 0.11, r: 0.12, mode: 'hold', once: true,
            label: '천장 모서리', hint: '길게 눌러 올려다보기', scare: 'js06_house_ceiling_stare',
            peekText: '천장 벽지 틈이 찢어져 있다. …저 안쪽에서 무언가 내려다보고 있다.',
            steps: [{ t: 'say', lines: ['천장 벽지 틈에서 거꾸로 내려다보던 창백한 얼굴…!', '착각이다. 착각이야.'] }]
          },
          {
            id: 'l_shelf', x: 0.86, y: 0.72, r: 0.09, mode: 'tap',
            label: '낡은 나무 상자', steps: [{ t: 'say', lines: ['상자 위에는 먼지만 쌓여 있다. 자그마한 접시 하나가 뒤집혀 있다.'] }]
          },
          {
            id: 'l_kitchen', x: 0.055, y: 0.46, r: 0.08, mode: 'tap', require: { clue: 's3_talisman' },
            lockedText: '부엌으로 가는 문이 닫혀 있다. 안방의 단서(부적)가 필요하다.',
            label: '부엌으로', goto: 's3_kitchen'
          }
        ]
      },

      s3_kitchen: {
        id: 's3_kitchen', type: 'explore', bg: 'bg08_house_kitchen', location: '폐가 부엌',
        enterText: ['곰팡이 핀 싱크대, 깨진 그릇. 열린 문 너머는 칠흑 같다.', '문 너머에서… 아주 천천히, 무언가 숨을 들이쉬는 소리가 들린다.'],
        objective: function (g) { return g.clues.s3_key ? '문 너머의 존재를 피해 현관으로' : '부엌 조사 — 싱크대와 문 너머'; },
        hotspots: [
          {
            id: 'k_sink', x: 0.14, y: 0.66, r: 0.115, mode: 'tap', once: true,
            label: '곰팡이 핀 싱크대', steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'say', lines: ['싱크대 아래, 꽉 낀 서랍 사이에서 녹슨 열쇠가 굴러 나왔다.'] },
              { t: 'card', card: CLUES.s3_key }
            ]
          },
          {
            id: 'k_door', x: 0.66, y: 0.42, r: 0.11, mode: 'tap', require: { clue: 's3_talisman' },
            lockedText: '문 너머의 무언가를 피할 준비가 되지 않았다. 안방에서 부적을 챙기자.',
            label: '문 너머 암흑', steps: [
              { t: 'say', lines: ['문 너머 어둠 속에서 무언가 다가온다…', '숨을 참아라. 들키면 끝이다.'] },
              { t: 'goto', beat: 's3_breath' }
            ]
          },
          { id: 'k_back', x: 0.10, y: 0.88, r: 0.09, mode: 'tap', label: '안방으로 돌아가기', goto: 's3_living' }
        ]
      },

      s3_breath: {
        id: 's3_breath', type: 'breath', bg: 'bg08_house_kitchen', location: '폐가 부엌 — 문 너머의 무언가',
        rules: '무언가 다가온다. "숨소리"가 들릴 때 화면을 누르고 숨을 참아라.\n게이지가 바닥나거나 숨소리를 내면 들킨다.',
        subRule: '👂 숨소리 → 누르고 숨 참기 · 안전할 때 → 손을 떼고 숨 쉬기',
        failScare: 'js05_house_wardrobe_face',
        failText: '숨소리를 참지 못했다. 문틈에서 창백한 얼굴이 들이닥쳤다.',
        waves: [[2.4, 4.8], [6.6, 9.3], [11.2, 14.4]],
        drain: 0.245, recover: 0.48, alertTime: 0.85,
        objective: function () { return '문 너머의 존재가 지나갈 때까지 숨 참기'; },
        successSteps: [
          { t: 'say', lines: ['발소리가 멀어졌다.', '부적과 열쇠를 맞추자 현관문이 열렸다. 아래로 이어진 계단에서 뜨거운 증기가 올라온다.'] },
          { t: 'stage', index: 4 }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 4 — 지하 보일러실
  ================================================================== */
  var stage4 = {
    id: 'stage4', index: 4, status: 'ready',
    title: '제4구역 · 지하 보일러실', name: '지하 보일러실', short: '보일러실', subtitle: '증기 너머의 거구',
    startBeat: 's4_boiler',
    intro: { bg: 'bg09_basement_boiler', video: 'vid04_boiler_steam_scare', kicker: '제4구역', title: '지하 보일러실', sub: '증기 너머의 거구 · 녹슨 배관 밸브 3개', duration: 4.2 },
    beats: {
      s4_boiler: {
        id: 's4_boiler', type: 'explore', bg: 'bg09_basement_boiler', location: '지하 보일러실',
        enterText: [
          '뜨거운 증기와 녹슨 파이프. 백열전구가 가끔 꺼진다.',
          '철문은 꿈쩍도 않는다. 벽에 붙은 배관 밸브 3개를 모두 잠가야 한다.',
          '밸브 3개를 잠그면 철문이 열린다. …증기 소리가 점점 커지고 있다.'
        ],
        objective: function (g) {
          var n = (g.flags.v1 ? 1 : 0) + (g.flags.v2 ? 1 : 0) + (g.flags.v3 ? 1 : 0);
          return '배관 밸브 잠그기 (' + n + '/3)';
        },
        completeWhen: { flags: ['v1', 'v2', 'v3'] },
        completeSteps: [
          { t: 'sfx', name: 'creak' },
          { t: 'shake', v: 1 },
          { t: 'say', lines: ['세 밸브가 모두 잠겼다. 철문이 덜컹— 하고 열리려 한다.', '…! 증기 너머로 거대한 그림자가 미친 듯이 달려온다!!'] },
          { t: 'goto', beat: 's4_rush' }
        ],
        hotspots: [
          { id: 'val1', x: 0.09, y: 0.33, r: 0.09, mode: 'hold', kind: 'valve', flag: 'v1', holdTime: 0.85, label: '왼쪽 밸브', valName: '왼쪽 밸브' },
          { id: 'val2', x: 0.88, y: 0.48, r: 0.10, mode: 'hold', kind: 'valve', flag: 'v2', holdTime: 0.85, label: '오른쪽 밸브', valName: '오른쪽 밸브' },
          { id: 'val3', x: 0.69, y: 0.11, r: 0.09, mode: 'hold', kind: 'valve', flag: 'v3', holdTime: 0.85, label: '천장 밸브', valName: '천장 밸브' },
          { id: 'b_gate', x: 0.49, y: 0.50, r: 0.12, mode: 'tap', label: '철문', steps: [{ t: 'say', lines: ['철문은 꿈쩍도 않는다. 배관 밸브 3개를 모두 잠가야 열린다.'] }] },
          { id: 'b_tank', x: 0.86, y: 0.66, r: 0.075, mode: 'tap', label: '보일러 압력계', steps: [{ t: 'say', lines: ['압력계 바늘이 미친 듯이 흔들린다. 곧 터질 것 같다.'] }] }
        ]
      },

      s4_rush: {
        id: 's4_rush', type: 'rush', bg: 'bg09_basement_boiler', location: '보일러실 — 철문 개방',
        rules: '철문을 미세요! 화면을 미친 듯이 연타하라!',
        subRule: '연타 → 철문 개방 · 증기 너머의 거구가 다가온다',
        needTaps: 30, timeLimit: 11.0,
        stalkerFar: 'js07_basement_stalker_far',
        failScare: 'js08_basement_stalker_jump',
        failText: '철문이 열리기 직전, 증기 속 거구가 렌즈 앞까지 들이닥쳤다.',
        objective: function () { return '철문을 밀어 탈출하라!'; },
        successSteps: [
          { t: 'say', lines: ['철문이 열리고, 차가운 밤공기가 쏟아진다.', '보일러실 계단을 올라가자 — 눈앞에, 20년 전에 폐쇄된 지하철역 입구가 나타났다.'] },
          { t: 'stage', index: 5 }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 5 — 폐지하철역 (끝나지 않는 막차)
  ================================================================== */
  var stage5 = {
    id: 'stage5', index: 5, status: 'ready',
    title: '제5구역 · 폐지하철역', name: '폐지하철역', short: '지하철역', subtitle: '끝나지 않는 막차',
    startBeat: 's5_platform',
    intro: { bg: 'bg10_subway_platform_normal', video: 'vid05_subway_arrival', kicker: '제5구역', title: '폐지하철역', sub: '끝나지 않는 막차 · 승강장 너머의 것', duration: 4.2 },
    beats: {
      s5_platform: {
        id: 's5_platform', type: 'explore', bg: 'bg10_subway_platform_normal', location: '폐지하철역 승강장',
        enterText: [
          '보일러실 계단을 올라온 곳은… 20년 전에 폐쇄된 지하철역 승강장이었다.',
          '어디선가, 아주 낮게 전동차 바퀴 소리가 들린다. — 막차는 아직 오지 않았다.',
          '손전등을 비춰 승강장을 살펴보자.'
        ],
        objective: function (g) { return g.clues.s5_card ? '스크린도어로 막차에 올라타기' : '승강장 조사 — 기둥 뒤와 바닥'; },
        hotspots: [
          {
            id: 'p_pillar', x: 0.285, y: 0.51, r: 0.115, mode: 'hold', once: true,
            label: '기둥 뒤 그림자', hint: '길게 눌러 확대',
            anomalyBg: 'bg10_subway_platform_anomaly', scare: 'js09_subway_track_crawler',
            focusX: 0.285, focusY: 0.51,
            peekText: '콘크리트 기둥 뒤편… 사람 같은 형체가 어둠에 반쯤 가려진 채 서 있다.',
            steps: [
              { t: 'say', lines: ['기둥 뒤에 서 있던 것은… 젖은 머리칼을 늘어뜨린 여자였다. 그녀가 승강장을 기어 이쪽으로 온다…!', '…정신을 차려 보니 승강장에는 나 혼자다. 선로 쪽 불빛만 깜빡인다.'] }
            ]
          },
          {
            id: 'p_card', x: 0.42, y: 0.80, r: 0.10, mode: 'tap', once: true, label: '바닥의 무언가',
            steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'card', card: CLUES.s5_card }
            ]
          },
          {
            id: 'p_track', x: 0.40, y: 0.42, r: 0.06, mode: 'tap', label: '어둠 속 선로 끝',
            steps: [{ t: 'say', lines: ['승강장 끝, 칠흑 같은 선로가 어둠 속으로 굽어 있다.', '…저 어둠에서 막차의 앞유리 불빛이 아주 천천히 다가온다.'] }]
          },
          {
            id: 'p_door', x: 0.86, y: 0.52, r: 0.10, mode: 'tap', require: { clue: 's5_card' },
            lockedText: '스크린도어는 잠겨 있다. 개찰구를 열 교통카드가 필요하다.',
            label: '스크린도어', steps: [
              { t: 'sfx', name: 'creak' },
              { t: 'say', lines: ['교통카드를 리더기에 대자, 잠겨 있던 스크린도어가 덜컹— 하고 열린다.', '바로 눈앞에 막차가 멈춰 서 있다. 문이 열리고, 안에서 곰팡이 냄새가 쏟아진다.'] },
              { t: 'goto', beat: 's5_train' }
            ]
          }
        ]
      },

      s5_train: {
        id: 's5_train', type: 'explore', bg: 'bg11_subway_train_inside', location: '막차 전동차 안',
        enterText: [
          '손잡이가 전부 흔들리는 전동차. 창밖은 불빛 하나 없이 검은 터널이 흐른다.',
          '문이 닫히고, 전동차는 아무도 없는 다음 역을 향해 다시 미끄러진다.',
          '맨 앞 칸으로 통하는 문 창에… 무언가가 바싹 붙어 있다.'
        ],
        objective: function (g) { return g.flags.s5_seen ? '비상문 탈출 — 불이 꺼진 틈을 노려라' : '맨 앞 칸 문 조사'; },
        hotspots: [
          {
            id: 't_window', x: 0.51, y: 0.46, r: 0.085, mode: 'hold', once: true,
            label: '맨 앞 칸 문', hint: '길게 눌러 들여다보기', scare: 'js10_subway_door_face',
            peekText: '맨 앞 칸으로 통하는 문 창에, 두 손을 붙이고 안을 들여다보는 얼굴이 있다.',
            steps: [
              { t: 'say', lines: ['…창문에 얼굴을 바싹 붙이고 두 손으로 유리를 누른 여자가, 하얀 이빨을 드러내며 웃었다.', '그리고 문 너머에서 다시, 부딪히는 소리가 들린다. 쿵. 쿵.'] },
              { t: 'set', flags: { s5_seen: true } }
            ]
          },
          {
            id: 't_seat', x: 0.17, y: 0.59, r: 0.09, mode: 'tap', label: '젖은 좌석',
            steps: [{ t: 'say', lines: ['좌석마다 검은 물이 배어 있다. 방금까지 누군가 앉아 있었다.'] }]
          },
          {
            id: 't_strap', x: 0.31, y: 0.27, r: 0.08, mode: 'tap', label: '흔들리는 손잡이',
            steps: [{ t: 'say', lines: ['손잡이가 바람도 없는데 느리게 흔들린다. …한 사람 몫만 빼고.'] }]
          },
          {
            id: 't_exit', x: 0.94, y: 0.50, r: 0.085, mode: 'tap', require: { flag: 's5_seen' },
            lockedText: '비상문 쪽으로 가기 전에, 맨 앞 칸 문의 무언가가 신경 쓰인다.',
            label: '비상문', steps: [
              { t: 'say', lines: ['비상문 손잡이를 잡았다. 그 순간 차내 조명이 꺼지고, 터널의 초록 비상등이 켜진다.', '비상등이 켜진 동안 움직이면… 저것이 붙잡는다. 불이 꺼진 틈에 문까지 가라.'] },
              { t: 'goto', beat: 's5_dark' }
            ]
          }
        ]
      },

      s5_dark: {
        id: 's5_dark', type: 'timing', bg: 'bg11_subway_train_inside', location: '막차 전동차 — 터널 비상등',
        rules: '비상등이 켜지면 멈춰라. 꺼진 어둠 속에서만 이동할 수 있다.\n화면을 누르고 있으면 이동한다.',
        subRule: '비상등 ON → 멈춤 · OFF → 이동',
        failScare: 'js10_subway_door_face',
        failText: '비상등이 켜진 순간 움직였다. 문 창 너머의 얼굴이 코앞까지 붙어 있었다.',
        lightOnMin: 1.25, lightOnMax: 1.9, lightOffMin: 1.0, lightOffMax: 1.45,
        startDelay: 1.8, speed: 0.30, grace: 0.10, alertTime: 0.50,
        objective: function () { return '비상등이 꺼진 틈에 비상문까지 이동'; },
        successSteps: [
          { t: 'sfx', name: 'creak' },
          { t: 'say', lines: ['어둠 속을 건너 비상문 손잡이를 잡았다.', '문이 열리고… 눈을 뜨니, 밤하늘 아래 멈춰 선 회전목마가 보인다.'] },
          { t: 'stage', index: 6 }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 6 — 심야 폐유원지 (멈춰 버린 회전목마)
  ================================================================== */
  var stage6 = {
    id: 'stage6', index: 6, status: 'ready',
    title: '제6구역 · 심야 폐유원지', name: '심야 폐유원지', short: '폐유원지', subtitle: '멈춰 버린 회전목마',
    startBeat: 's6_carousel',
    intro: { bg: 'bg12_park_carousel_normal', video: 'vid06_park_carousel_spin', kicker: '제6구역', title: '심야 폐유원지', sub: '멈춰 버린 회전목마 · 안개 속의 무언가', duration: 4.2 },
    beats: {
      s6_carousel: {
        id: 's6_carousel', type: 'explore', bg: 'bg12_park_carousel_normal', location: '폐유원지 — 회전목마 앞',
        enterText: [
          '녹슨 철문을 넘어서자, 밤하늘 아래 거대한 회전목마가 멈춰 서 있다.',
          '안개가 발목을 감는다. …회전목마 안쪽, 말들 사이에 누군가 서 있는 것 같다.',
          '회전목마 쪽 조명이 아직 꺼지지 않았다. 먼저 주변을 살펴보자.'
        ],
        objective: function (g) { return g.clues.s6_ticket ? '천막 쪽 어둠으로' : '회전목마 조사 — 말들 사이와 바닥'; },
        hotspots: [
          {
            id: 'c_horse', x: 0.44, y: 0.50, r: 0.115, mode: 'hold', once: true,
            label: '회전목마 말들 사이', hint: '길게 눌러 확대',
            anomalyBg: 'bg12_park_carousel_anomaly', scare: 'js11_park_doll_tilt',
            focusX: 0.44, focusY: 0.505,
            peekText: '회전목마 안쪽, 흰 말들 사이에 창백한 형체가 서 있다.',
            steps: [
              { t: 'say', lines: ['말들 사이에 서 있던 것은… 고개가 꺾인 부서진 인형이었다. 인형의 눈이, 나를 따라온다…!', '…정신을 차려 보니 말들 사이에 낡은 입장권 한 장이 떨어져 있다.'] },
              { t: 'card', card: CLUES.s6_ticket }
            ]
          },
          {
            id: 'c_booth', x: 0.07, y: 0.48, r: 0.07, mode: 'tap', label: '매표소',
            steps: [{ t: 'say', lines: ['창문이 깨진 매표소. 안쪽 게시판에 「야간 운행 — 자정부터 새벽까지」 라고 적혀 있다.'] }]
          },
          {
            id: 'c_ground', x: 0.55, y: 0.82, r: 0.10, mode: 'tap', label: '젖은 바닥',
            steps: [{ t: 'say', lines: ['아스팔트에 손전등 빛이 번진다. …방금 전까지 아무도 없었는데, 발자국이 이어져 있다.'] }]
          },
          {
            id: 'c_tent', x: 0.14, y: 0.62, r: 0.075, mode: 'tap', require: { clue: 's6_ticket' },
            lockedText: '어둠 속으로 들어가기 전에, 이곳의 무언가를 알아야 한다.',
            label: '천막 쪽 어둠', steps: [
              { t: 'say', lines: ['입장권 뒷면에 「천막 안쪽 비상문」 이라는 글씨가 번져 있다.', '천막 뒤 어둠으로 발을 들이자, 안개가 무릎까지 차오른다.'] },
              { t: 'goto', beat: 's6_tent' }
            ]
          }
        ]
      },

      s6_tent: {
        id: 's6_tent', type: 'explore', bg: 'bg13_park_tent_dark', location: '폐유원지 — 어두운 천막 안',
        enterText: [
          '기름 천막 안은 비에 젖은 흙내와 곰팡이 냄새로 가득하다.',
          '한쪽 벽이 찢어져 밖이 보인다. 안개 너머로 회전목마의 실루엣이 희미하다.',
          '…천막 밖에서, 젖은 발소리가 가까워지고 있다.'
        ],
        objective: function (g) { return g.flags.s6_read ? '안개 속의 존재를 피해 숨 참기' : '천막 안 조사 — 탁자와 찢어진 천막'; },
        hotspots: [
          {
            id: 't_table', x: 0.28, y: 0.56, r: 0.11, mode: 'tap', once: true, label: '젖은 탁자',
            steps: [
              { t: 'say', lines: ['탁자는 물에 불어 퉁퉁하다. 그 위에 누군가 손톱으로 긁어 놓은 글씨가 있다. — 「숨을 참아라」'] },
              { t: 'set', flags: { s6_read: true } }
            ]
          },
          {
            id: 't_hook', x: 0.51, y: 0.22, r: 0.075, mode: 'tap', label: '천막 기둥',
            steps: [{ t: 'say', lines: ['천막을 지탱하는 쇠파이프에 낡은 밧줄이 감겨 있다. …누군가 목을 매달았던 자국이다.'] }]
          },
          {
            id: 't_left', x: 0.08, y: 0.43, r: 0.08, mode: 'tap', label: '왼쪽 천막 틈',
            steps: [{ t: 'say', lines: ['천막 틈으로 어둠이 새어 든다. …그 안에서, 낮은 숨소리가 한 번 들렸다.'] }]
          },
          {
            id: 't_fog', x: 0.77, y: 0.38, r: 0.10, mode: 'tap', require: { flag: 's6_read' },
            lockedText: '무언가 다가오고 있다. 준비 없이 천막 밖으로 나서면 안 된다.',
            label: '찢어진 천막 틈', steps: [
              { t: 'say', lines: ['찢어진 천막 사이, 안개 너머 마른 실루엣이 멈춰 선다.', '숨소리가 가까워진다. — 숨을 참아라.'] },
              { t: 'goto', beat: 's6_breath' }
            ]
          }
        ]
      },

      s6_breath: {
        id: 's6_breath', type: 'breath', bg: 'bg13_park_tent_dark', location: '폐유원지 — 안개 속의 무언가',
        rules: '안개의 형체가 다가온다. "숨소리"가 들릴 때 화면을 누르고 숨을 참아라.\n게이지가 바닥나거나 숨소리를 내면 들킨다.',
        subRule: '👂 숨소리 → 누르고 숨 참기 · 안전할 때 → 손을 떼고 숨 쉬기',
        failScare: 'js12_park_fog_silhouette',
        failText: '숨소리를 참지 못했다. 안개 속 형체가 눈앞에 닿아 있었다.',
        waves: [[2.6, 5.0], [6.9, 9.7], [11.6, 14.9]],
        drain: 0.25, recover: 0.47, alertTime: 0.85,
        objective: function () { return '안개의 형체가 지나갈 때까지 숨 참기'; },
        successSteps: [
          { t: 'say', lines: ['발소리가 안개 속으로 멀어졌다.', '천막 뒤 비상문을 밀자… 산길 끝, 이끼 낀 터널 입구가 검은 입을 벌리고 있었다.'] },
          { t: 'stage', index: 7 }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 7 — 폐터널 · 산장 (불빛이 꺼지지 않는 터널)
  ================================================================== */
  var stage7 = {
    id: 'stage7', index: 7, status: 'ready',
    title: '제7구역 · 폐터널 / 산장', name: '폐터널 · 산장', short: '터널/산장', subtitle: '불빛이 꺼지지 않는 터널',
    startBeat: 's7_tunnel',
    intro: { bg: 'bg14_tunnel_entrance', video: 'vid07_tunnel_flicker', kicker: '제7구역', title: '폐터널 · 산장', sub: '불빛이 꺼지지 않는 터널 · 창문을 두드리는 것', duration: 4.2 },
    beats: {
      s7_tunnel: {
        id: 's7_tunnel', type: 'explore', bg: 'bg14_tunnel_entrance', location: '산길 폐터널 입구',
        enterText: [
          '가로등 하나만 켜진 산길. 이끼 낀 터널 입구가 검은 입을 벌리고 있다.',
          '터널 안쪽에서 불빛이 한 번 깜빡인다. — 누군가 저 안에서 이쪽으로 오고 있다.',
          '터널을 지나야 산장으로 갈 수 있다. 손전등으로 안을 비춰 보자.'
        ],
        objective: function (g) { return g.flags.s7_inside ? '터널 안쪽으로 들어가기' : '터널 입구 조사 — 안쪽 어둠'; },
        hotspots: [
          {
            id: 'n_dark', x: 0.54, y: 0.47, r: 0.115, mode: 'hold', once: true,
            label: '터널 안 어둠', hint: '길게 눌러 확대', scare: 'js13_tunnel_oncoming_figure',
            peekText: '터널 안 어둠 속… 초록불 아래에 사람 같은 것이 서 있다.',
            steps: [
              { t: 'say', lines: ['터널 안, 초록불 아래에 서 있던 것은… 목이 꺾인 채 미친 듯이 이쪽으로 달려오는 형체였다…!', '…고개를 돌려 보니 터널 입구는 그대로다. 하지만 저 안에, 아직 무언가가 있다.'] },
              { t: 'set', flags: { s7_inside: true } }
            ]
          },
          {
            id: 'n_lamp', x: 0.60, y: 0.20, r: 0.07, mode: 'tap', label: '가로등',
            steps: [{ t: 'say', lines: ['낡은 가로등이 윙— 하고 떨린다. 불빛 아래, 바닥에 검은 자국이 이어져 있다.'] }]
          },
          {
            id: 'n_rubble', x: 0.19, y: 0.63, r: 0.08, mode: 'tap', label: '무너진 잔해',
            steps: [{ t: 'say', lines: ['콘크리트 잔해 사이에 낡은 안전모가 박혀 있다. — 「공사 중 출입 금지」'] }]
          },
          {
            id: 'n_go', x: 0.54, y: 0.55, r: 0.075, mode: 'tap', require: { flag: 's7_inside' },
            lockedText: '터널 안이 너무 어둡다. 먼저 안쪽을 살펴봐야 한다.',
            label: '터널 안으로', steps: [
              { t: 'say', lines: ['숨을 죽이고 터널 안으로 발을 들였다.', '발소리가 터널 벽에 겹겹이 메아리친다… 아주 오랫동안.'] },
              { t: 'goto', beat: 's7_cabin' }
            ]
          }
        ]
      },

      s7_cabin: {
        id: 's7_cabin', type: 'explore', bg: 'bg15_cabin_window_normal', location: '터널 끝 — 폐광 산장',
        enterText: [
          '터널을 빠져나오자, 문이 반쯤 뜯긴 오두막 산장이 나온다.',
          '벽에는 깨진 창문. 창밖은 안개뿐인데… 누군가 창가에 바싹 붙어 서 있다.',
          '창틀 위에 낡은 랜턴이 놓여 있다. 먼저 창문 주변을 살펴보자.'
        ],
        objective: function (g) { return g.clues.s7_lantern ? '창문을 확인하고 산장 뒤쪽 문으로' : '산장 조사 — 창틀과 창문'; },
        hotspots: [
          {
            id: 'c_lantern', x: 0.82, y: 0.76, r: 0.10, mode: 'tap', once: true, label: '창틀 위',
            steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'say', lines: ['창틀 위, 먼지 쌓인 랜턴이 놓여 있다. 유리 안쪽이 깨진 채로.'] },
              { t: 'card', card: CLUES.s7_lantern }
            ]
          },
          {
            id: 'c_window', x: 0.535, y: 0.51, r: 0.13, mode: 'hold', once: true,
            label: '깨진 창문', hint: '길게 눌러 들여다보기',
            anomalyBg: 'bg15_cabin_window_anomaly', scare: 'js14_cabin_window_knock',
            focusX: 0.535, focusY: 0.51,
            peekText: '…또각, 또각. 창문을 두드리는 소리가 들린다. 유리 너머에 누군가 서 있다.',
            steps: [
              { t: 'say', lines: ['창문을 두드리던 여자가, 유리에 얼굴을 바싹 붙이고 하얀 이빨을 드러내 웃고 있었다…!', '…창문 밖에는 아무도 없다. 유리에는 손자국만 남아 있다.'] },
              { t: 'set', flags: { s7_window: true } }
            ]
          },
          {
            id: 'c_wall', x: 0.08, y: 0.50, r: 0.075, mode: 'tap', label: '부서진 벽판',
            steps: [{ t: 'say', lines: ['벽지가 벗겨진 벽판 사이로 오래된 신문 조각이 끼어 있다. — 「산장, 밤마다 누군가 문을 두드린다」'] }]
          },
          {
            id: 'c_door', x: 0.80, y: 0.90, r: 0.085, mode: 'tap', require: { clue: 's7_lantern', flag: 's7_window' },
            lockedText: '산장 뒤쪽 문으로 가기 전에, 창문과 랜턴을 먼저 살펴봐야 한다.',
            label: '산장 뒤쪽 문', steps: [
              { t: 'sfx', name: 'creak' },
              { t: 'say', lines: ['랜턴을 들자, 뒤쪽 문 너머로 아래로 이어진 계단이 보인다.', '내려가자, 차가운 시멘트 냄새와 함께… 지하 주차장이 펼쳐진다.'] },
              { t: 'stage', index: 8 }
            ]
          }
        ]
      }
    }
  };

  /* ==================================================================
     STAGE 8 — 폐아파트 지하주차장·엘리베이터 (최종 클라이맥스)
  ================================================================== */
  var stage8 = {
    id: 'stage8', index: 8, status: 'ready',
    title: '제8구역 · 폐아파트 지하주차장', name: '폐아파트 지하주차장', short: '지하주차장', subtitle: '멈춘 엘리베이터',
    startBeat: 's8_parking',
    extras: ['fx02_ending_dawn_shadow', 'js01_school_girl_closeup'],
    intro: { bg: 'bg16_parking_b3_normal', video: 'vid08_elevator_doors', kicker: '제8구역', title: '폐아파트 지하주차장', sub: '멈춘 엘리베이터 · 마지막 탈출구', duration: 4.2 },
    beats: {
      s8_parking: {
        id: 's8_parking', type: 'explore', bg: 'bg16_parking_b3_normal', location: '폐아파트 지하 3층 주차장',
        enterText: [
          '계단을 내려가자, 끝이 보이지 않는 지하 3층 주차장이 나왔다.',
          '천장 형광등 하나만 켜져 있다. 기둥 사이마다, 검은 물웅덩이가 번들거린다.',
          '저 끝에 멈춰 선 엘리베이터가 있다. 먼저 기둥 뒤를 살펴봐야 한다.'
        ],
        objective: function (g) { return g.clues.s8_fob ? '멈춘 엘리베이터로' : '주차장 조사 — 기둥 뒤와 바닥'; },
        hotspots: [
          {
            id: 'k_pillar', x: 0.21, y: 0.45, r: 0.12, mode: 'hold', once: true,
            label: '왼쪽 기둥 뒤', hint: '길게 눌러 확대',
            anomalyBg: 'bg16_parking_b3_anomaly', scare: 'js16_parking_pillar_lurk',
            focusX: 0.21, focusY: 0.45,
            peekText: '기둥 옆면… 창백한 얼굴과 손가락이 기둥을 붙잡고 있다.',
            steps: [
              { t: 'say', lines: ['기둥 뒤에서 기어 나온 것은… 피부가 찢어진, 사람이 아닌 것이었다. 다섯 손가락이 렌즈를 덮쳤다…!', '…정신을 차려 보니 기둥 옆에는 아무것도 없다. 멀리서 엘리베이터가 덜컹거린다.'] }
            ]
          },
          {
            id: 'k_fob', x: 0.50, y: 0.70, r: 0.095, mode: 'tap', once: true, label: '바닥의 무언가',
            steps: [
              { t: 'sfx', name: 'pickup' },
              { t: 'card', card: CLUES.s8_fob }
            ]
          },
          {
            id: 'k_light', x: 0.52, y: 0.37, r: 0.065, mode: 'tap', label: '천장 형광등',
            steps: [{ t: 'say', lines: ['형광등이 지지직— 하고 떨린다. 불빛이 한 번 꺼졌다가, 다시 켜졌다.'] }]
          },
          {
            id: 'k_elev', x: 0.60, y: 0.47, r: 0.085, mode: 'tap', require: { clue: 's8_fob' },
            lockedText: '엘리베이터 문은 잠겨 있다. 리더기를 열 입주민 카드가 필요하다.',
            label: '멈춘 엘리베이터', steps: [
              { t: 'sfx', name: 'creak' },
              { t: 'say', lines: ['차키 고리에 달린 입주민 카드를 리더기에 대자, 엘리베이터 문이 무겁게 열린다.', '문이 닫히고… 층수 표시가 하나씩, 이상한 숫자로 바뀐다.'] },
              { t: 'goto', beat: 's8_elevator' }
            ]
          }
        ]
      },

      s8_elevator: {
        id: 's8_elevator', type: 'explore', bg: 'bg17_elevator_inside', location: '멈춘 엘리베이터 안',
        enterText: [
          '문이 닫히자 좁은 철제 상자 안에 갇혔다. 천장 전등이 지지직거린다.',
          '왼쪽 벽에는 금이 간 거울, 오른쪽에는 버튼이 늘어선 조작판이 있다.',
          '…거울에 비친 천장에, 아직 아무도 없어야 할 그림자가 걸려 있다.'
        ],
        objective: function (g) { return g.flags.s8_mirror ? '엘리베이터 문을 밀고 탈출' : '거울과 조작판 조사'; },
        hotspots: [
          {
            id: 'e_mirror', x: 0.22, y: 0.42, r: 0.14, mode: 'hold', once: true,
            label: '금이 간 거울', hint: '길게 눌러 들여다보기', scare: 'js15_elevator_mirror_passenger',
            peekText: '거울에 비친 천장에는, 거꾸로 매달린 남자의 그림자가 보인다.',
            steps: [
              { t: 'say', lines: ['거울 속 천장에 거꾸로 매달린 남자가… 고개를 꺾어 나를 내려다보며 웃고 있었다…!', '…고개를 돌리니 천장에는 얼룩진 것 말고 아무것도 없다.'] },
              { t: 'set', flags: { s8_mirror: true } }
            ]
          },
          {
            id: 'e_panel', x: 0.82, y: 0.49, r: 0.08, mode: 'tap', label: '버튼 조작판',
            steps: [{ t: 'say', lines: ['버튼마다 번호가 뒤죽박죽으로 박혀 있다. — B3, B2, …그리고 맨 아래, 「1」.'] }]
          },
          {
            id: 'e_door', x: 0.50, y: 0.88, r: 0.095, mode: 'tap', require: { flag: 's8_mirror' },
            lockedText: '문은 꿈쩍도 않는다. 먼저 저 거울을 살펴봐야 한다.',
            label: '엘리베이터 문', steps: [
              { t: 'say', lines: ['「1」 버튼을 누르자, 천장 전등이 전부 꺼진다.', '그리고 문이, 비명 같은 소리를 내며 열리기 시작한다…!'] },
              { t: 'goto', beat: 's8_rush' }
            ]
          }
        ]
      },

      s8_rush: {
        id: 's8_rush', type: 'rush', bg: 'bg17_elevator_inside', location: '멈춘 엘리베이터 — 최종 탈출',
        rules: '엘리베이터 문을 미세요! 화면을 미친 듯이 연타하라!',
        subRule: '연타 → 문 개방 · 거울 속 남자가 쏟아져 나온다',
        doorLabel: '엘리베이터 문', doorShort: '문',
        needTaps: 34, timeLimit: 11.0,
        stalkerFar: 'js15_elevator_mirror_passenger',
        failScare: 'js15_elevator_mirror_passenger',
        failText: '문이 열리기 직전, 거울 속 남자가 렌즈 앞까지 쏟아져 나왔다.',
        objective: function () { return '엘리베이터 문을 밀어 탈출하라!'; },
        successSteps: [{ t: 'ending' }]
      }
    }
  };

  var stages = [stage1, stage2, stage3, stage4, stage5, stage6, stage7, stage8];

  var StageData = {
    stages: stages,
    CLUES: CLUES,
    readyStages: function () { return stages.filter(function (s) { return s.status === 'ready'; }); },
    byIndex: function (idx) {
      for (var i = 0; i < stages.length; i++) if (stages[i].index === idx) return stages[i];
      return null;
    },
    byId: function (id) {
      for (var i = 0; i < stages.length; i++) if (stages[i].id === id) return stages[i];
      return null;
    },
    nextStage: function (stage) {
      if (!stage) return null;
      var nx = StageData.byIndex(stage.index + 1);
      return (nx && nx.status === 'ready') ? nx : null;
    },
    findBeat: function (stage, beatId) {
      if (!stage || !stage.beats) return null;
      return stage.beats[beatId] || null;
    }
  };

  HN.StageData = StageData;
})();
