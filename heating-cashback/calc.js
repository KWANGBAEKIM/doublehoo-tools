/* 우리 집 겨울 난방비 캐시백 계산 로직
 * 근거: work/doublehoo-heating-webtool-spec-2026-12-16.md §4 (K-가스캐시백 2026-12-16 확인 기준)
 * - 캐시백은 사용량(㎥) 기준, 30% 한도, 10원 단위 절사
 * - 기온보정은 공개된 공식 예시(1℃↑ = +5%p, 최소 3→8%, 경계 10/20→15/25%)를 적용한 '시나리오'
 */
export const CASHBACK_CONFIG = {
  lastVerified: "2026-12-17",
  roundLabel: "2026년 동절기 (2026.12~2027.3)",
  applyUrl: "https://k-gascashback.or.kr/ko/",
  contact: "1522-2011",
  capRatePct: 30,
  floorUnitWon: 10,
  baseThresholdsPct: { start: 3, tier2: 10, tier3: 20 },
  tempCorrection: { perDegreePctPoint: 5 },
  defaultExample: { prevUsageM3: 400, prevBillWon: 401500, targetRatePct: 20 },
  itemEstimates: {
    windowSet: 5.5,
    temp20C: 7,
    unusedRoomValve: 4.4,
    boilerPipeCleaning: 5,
    highEfficiencyBoiler: 10.4,
  },
};

const floor10 = (x) => Math.floor(x / 10) * 10;

export function calculateCashback({
  prevUsageM3,
  prevBillWon,
  targetRatePct,
  tempCorrectionPct = 0,
}) {
  const U0 = Number(prevUsageM3) || 0;
  const B0 = Number(prevBillWon) || 0;
  const unit = U0 > 0 && B0 > 0 ? B0 / U0 : 1003.75;
  const r = Math.max(0, Math.min(50, Number(targetRatePct) || 0));
  const c = Math.max(0, Math.min(9.9, Number(tempCorrectionPct) || 0));

  const savedM3 = (U0 * r) / 100;
  const countedM3 = Math.min(savedM3, U0 * (CASHBACK_CONFIG.capRatePct / 100));

  let ratePerM3 = 0;
  if (r >= CASHBACK_CONFIG.baseThresholdsPct.start + c) ratePerM3 = 50;
  if (r >= CASHBACK_CONFIG.baseThresholdsPct.tier2 + c) ratePerM3 = 100;
  if (r >= CASHBACK_CONFIG.baseThresholdsPct.tier3 + c) ratePerM3 = 200;

  const cashbackWon = floor10(countedM3 * ratePerM3);
  const billSavingWon = floor10(savedM3 * unit);

  return {
    unitWonPerM3: unit,
    savedM3,
    countedM3,
    ratePerM3,
    cashbackWon,
    billSavingWon,
    totalWon: cashbackWon + billSavingWon,
    capped: r > CASHBACK_CONFIG.capRatePct,
    usedExampleUnit: !(U0 > 0 && B0 > 0),
  };
}

/** 다음 구간까지 남은 %p와, 넘겼을 때 캐시백 증가분 */
export function nextTierHint({ prevUsageM3, targetRatePct, tempCorrectionPct = 0 }) {
  const U0 = Number(prevUsageM3) || 0;
  const r = Math.max(0, Math.min(50, Number(targetRatePct) || 0));
  const c = Math.max(0, Math.min(9.9, Number(tempCorrectionPct) || 0));
  const bounds = [
    CASHBACK_CONFIG.baseThresholdsPct.start,
    CASHBACK_CONFIG.baseThresholdsPct.tier2,
    CASHBACK_CONFIG.baseThresholdsPct.tier3,
  ].map((b) => b + c);
  const next = bounds.find((b) => b > r);
  if (!next || next > CASHBACK_CONFIG.capRatePct + c) return null;

  const now = calculateCashback({
    prevUsageM3: U0,
    prevBillWon: 0,
    targetRatePct: r,
    tempCorrectionPct: c,
  });
  const then = calculateCashback({
    prevUsageM3: U0,
    prevBillWon: 0,
    targetRatePct: next,
    tempCorrectionPct: c,
  });
  return {
    nextRatePct: next,
    deltaPct: next - r,
    deltaWon: then.cashbackWon - now.cashbackWon,
  };
}

/** 체크리스트 합계 — 3종 세트는 셋 다 체크해야 5.5% */
export function checklistTotal(checked) {
  const E = CASHBACK_CONFIG.itemEstimates;
  let sum = 0;
  const windowSet = ["aircap", "moongpung", "curtain"];
  if (windowSet.every((k) => checked.includes(k))) sum += E.windowSet;
  if (checked.includes("temp20")) sum += E.temp20C;
  if (checked.includes("valve")) sum += E.unusedRoomValve;
  if (checked.includes("boilerClean")) sum += E.boilerPipeCleaning;
  if (checked.includes("boilerReplace")) sum += E.highEfficiencyBoiler;
  return Math.min(50, Math.round(sum * 10) / 10);
}

export const won = (n) => new Intl.NumberFormat("ko-KR").format(Math.round(n));
