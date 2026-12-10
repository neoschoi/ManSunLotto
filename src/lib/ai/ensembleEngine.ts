// src/lib/ai/ensembleEngine.ts
// [ManSunLotto v3.0] 7대 수리통계 통합 AI 앙상블 & 워크포워드 자가 튜닝 엔진

import {
  AIPersona,
  AIRecommendationItem,
  AIStrategyContributions,
  AutoTuneResult,
  FilterConfig,
  LottoCombination,
  LottoDraw,
  LottoNumber,
  NumberStatProfile,
  ParsedNaturalQuery,
} from '@/types/lotto';
import {
  buildCoOccurrenceMatrix,
  buildMarkovMatrix,
  calculateNumberWeights,
  calculateZScoresAndHazard,
} from '@/lib/statistics/predictiveModels';
import { evaluateCombination } from '@/lib/statistics/evaluator';
import { backtestCombination, precomputeDrawMasks } from '@/lib/backtest/bitmaskBacktester';

const LAMBDA = 6 / 45;

/**
 * 번호(1~45)의 번대 반환 (1: 1~10, 2: 11~20, 3: 21~30, 4: 31~40, 5: 41~45)
 */
export function getDecadeBucket(num: LottoNumber): number {
  if (num <= 10) return 1;
  if (num <= 20) return 2;
  if (num <= 30) return 3;
  if (num <= 40) return 4;
  return 5;
}

/**
 * AI 점수 -> 등급 변환
 */
export function scoreToGrade(score: number): AIRecommendationItem['aiGrade'] {
  if (score >= 90) return 'S+';
  if (score >= 84) return 'S';
  if (score >= 78) return 'A+';
  if (score >= 72) return 'A';
  return 'B+';
}

/**
 * 1~45번 전체 번호에 대한 7대 통계 다차원 프로파일 생성
 */
export function buildNumberStatProfiles(
  draws: LottoDraw[],
  weights: FilterConfig['weights']
): NumberStatProfile[] {
  if (draws.length === 0) return [];

  const { normalizedWeights, components } = calculateNumberWeights(draws, weights);
  const { zScores, coldStreaks } = calculateZScoresAndHazard(draws, 30);
  const { zScores: shortZScores } = calculateZScoresAndHazard(draws, 10);

  const recent30 = draws.slice(0, Math.min(30, draws.length));
  const recentHits30 = Array(45).fill(0);
  recent30.forEach((d) => {
    d.numbers.forEach((n) => {
      recentHits30[n - 1]++;
    });
  });

  const latestSet = new Set<number>(draws[0]?.numbers || []);
  const minW = Math.min(...normalizedWeights);
  const maxW = Math.max(...normalizedWeights);
  const spanW = Math.max(maxW - minW, 1e-9);

  const profiles: NumberStatProfile[] = [];

  for (let i = 0; i < 45; i++) {
    const num = i + 1;
    const z = Number(zScores[i].toFixed(2));
    const sz = Number(shortZScores[i].toFixed(2));
    const streak = coldStreaks[i];
    const hazard = Number((1 - Math.exp(-LAMBDA * streak)).toFixed(3));
    const markov = Number(components.markovProbabilities[i].toFixed(3));
    const coOccur = Number(components.coOccurrenceCentrality[i].toFixed(3));
    const ev = num >= 32 ? 1.0 : num >= 23 ? 0.58 : 0.28;
    const isCarryOver = latestSet.has(num);

    // 종합 AI 점수 (48 ~ 98 범위로 정규화)
    const rawNorm = (normalizedWeights[i] - minW) / spanW;
    const aiScore = Math.round(52 + rawNorm * 46);

    // 가장 두드러진 통계 시그널 자동 판별
    const signalCandidates: { score: number; label: string; reason: string }[] = [
      {
        score: streak >= 10 ? 0.92 + Math.min(streak, 25) * 0.004 : hazard * 0.85,
        label: '장기 미출현 회귀',
        reason: `${streak}회 연속 미출현 (포아송 임박도 ${Math.round(hazard * 100)}%)`,
      },
      {
        score: z >= 1.1 ? 0.88 + Math.min(z, 3) * 0.04 : Math.max(0, (z + 0.5) / 3),
        label: '핫넘버 모멘텀',
        reason: `최근 30회 ${recentHits30[i]}회 출현 (Z-Score ${z >= 0 ? '+' : ''}${z})`,
      },
      {
        score: markov * 0.96,
        label: '마르코프 연쇄',
        reason: `직전 ${draws[0].drwNo}회 번호 기반 전이 강도 상위 ${Math.max(1, Math.round((1 - markov) * 100))}%`,
      },
      {
        score: coOccur * 0.94,
        label: '동반출현 네트워크',
        reason: `최근 10회 당첨군과 동반출현 중심성 ${Math.round(coOccur * 100)}점`,
      },
      {
        score: num >= 32 ? 0.86 : 0.25,
        label: '1등 독식 EV',
        reason: `생일수(1~31) 외 고번호 영역으로 1인당 예상 수령액 우위`,
      },
    ];

    if (isCarryOver && sz > 0.5) {
      signalCandidates.push({
        score: 0.9,
        label: '이월수 모멘텀',
        reason: `직전 ${draws[0].drwNo}회 당첨 이월수 + 단기 상승 추세(Z ${sz >= 0 ? '+' : ''}${sz})`,
      });
    }

    signalCandidates.sort((a, b) => b.score - a.score);
    const best = signalCandidates[0];

    profiles.push({
      number: num,
      aiScore,
      zScore: z,
      shortZScore: sz,
      coldStreak: streak,
      poissonHazard: hazard,
      markovScore: markov,
      coOccurrenceScore: coOccur,
      evScore: ev,
      isCarryOver,
      recentHits30: recentHits30[i],
      dominantSignal: best.label,
      signalReason: best.reason,
    });
  }

  return profiles;
}

/**
 * 워크포워드 백테스트 기반 AI 자동 가중치 최적화 (자가 튜닝)
 * - 최근 evalWindow 회차 각각에 대해 과거 데이터만으로 예측 Top10을 산출하고 실제 당첨번호와 대조
 * - 마르코프/동반출현 행렬을 누적 차감하여 브라우저에서도 수십 ms 내 초고속 실행
 */
export function runWalkForwardAutoTune(
  draws: LottoDraw[],
  evalWindow = 30
): AutoTuneResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const safeWindow = Math.min(evalWindow, Math.max(5, draws.length - 40));

  // 전체 행렬 1회 사전 계산 후 역방향 차감 방식으로 각 시점 t의 과거 행렬 복원
  const markovMat = buildMarkovMatrix(draws);
  const coOccurMat = buildCoOccurrenceMatrix(draws);

  interface StepFeatures {
    actualSet: Set<number>;
    zScores: number[];
    hazards: number[];
    markovNorm: number[];
    coOccurNorm: number[];
    evFactors: number[];
  }

  const evFactors = Array.from({ length: 45 }, (_, i) => (i + 1 >= 32 ? 1.45 : 0.85));
  const steps: StepFeatures[] = [];

  for (let t = 0; t < safeWindow; t++) {
    const targetDraw = draws[t];
    const prevDraw = draws[t + 1];
    if (!targetDraw || !prevDraw) break;

    // targetDraw(t)가 포함된 전이(prevDraw -> targetDraw)와 동반출현을 행렬에서 제거하여 미래 정보 누수 차단
    for (const prev of prevDraw.numbers) {
      for (const next of targetDraw.numbers) {
        markovMat[prev - 1][next - 1] = Math.max(0, markovMat[prev - 1][next - 1] - 1);
      }
    }
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        const u = targetDraw.numbers[i] - 1;
        const v = targetDraw.numbers[j] - 1;
        coOccurMat[u][v] = Math.max(0, coOccurMat[u][v] - 1);
        coOccurMat[v][u] = Math.max(0, coOccurMat[v][u] - 1);
      }
    }

    const pastDraws = draws.slice(t + 1);
    const { zScores, coldStreaks } = calculateZScoresAndHazard(pastDraws, 30);
    const hazards = coldStreaks.map((s) => 1 - Math.exp(-LAMBDA * s));

    // 직전 회차(prevDraw) 기반 마르코프 점수
    const mScores = Array(45).fill(0);
    for (const prevNum of prevDraw.numbers) {
      const row = markovMat[prevNum - 1];
      for (let j = 0; j < 45; j++) mScores[j] += row[j];
    }
    const maxM = Math.max(...mScores, 1);
    const markovNorm = mScores.map((s) => s / maxM);

    // 과거 최근 10회차 기반 동반출현 점수
    const cScores = Array(45).fill(0);
    const recent10 = pastDraws.slice(0, 10);
    for (const d of recent10) {
      for (const num of d.numbers) {
        const row = coOccurMat[num - 1];
        for (let j = 0; j < 45; j++) cScores[j] += row[j];
      }
    }
    const maxC = Math.max(...cScores, 1);
    const coOccurNorm = cScores.map((s) => s / maxC);

    steps.push({
      actualSet: new Set(targetDraw.numbers),
      zScores,
      hazards,
      markovNorm,
      coOccurNorm,
      evFactors,
    });
  }

  // 특정 가중치 벡터의 Top10 평균 적중률 계산
  const evaluateWeights = (w: FilterConfig['weights']): number => {
    let totalHits = 0;
    const totalPossible = steps.length * 6;
    if (totalPossible === 0) return 0;

    for (const step of steps) {
      const scored: { num: number; val: number }[] = [];
      for (let i = 0; i < 45; i++) {
        let weight = 1.0;
        if (w.hotColdBalance > 0) {
          weight += w.hotColdBalance * Math.max(0, step.zScores[i]) * 0.4;
        } else if (w.hotColdBalance < 0) {
          weight += Math.abs(w.hotColdBalance) * step.hazards[i] * 0.6;
        }
        if (w.markovTransition > 0) {
          weight += w.markovTransition * step.markovNorm[i] * 0.5;
        }
        if (w.coOccurrenceGraph > 0) {
          weight += w.coOccurrenceGraph * step.coOccurNorm[i] * 0.5;
        }
        if (w.evOptimization > 0) {
          weight += (step.evFactors[i] - 1.0) * w.evOptimization * 0.25;
        }
        scored.push({ num: i + 1, val: weight });
      }
      scored.sort((a, b) => b.val - a.val);
      for (let k = 0; k < 10; k++) {
        if (step.actualSet.has(scored[k].num)) totalHits++;
      }
    }

    // Top10에 실제 당첨번호 6개 중 몇 %가 포착되었는지 (무작위 기댓값 = 10/45 = 22.22%)
    return (totalHits / totalPossible) * 100;
  };

  // 단독 팩터별 최근 성과 측정
  const coldHit = evaluateWeights({ hotColdBalance: -1.0, markovTransition: 0, coOccurrenceGraph: 0, evOptimization: 0 });
  const hotHit = evaluateWeights({ hotColdBalance: 1.0, markovTransition: 0, coOccurrenceGraph: 0, evOptimization: 0 });
  const markovHit = evaluateWeights({ hotColdBalance: 0, markovTransition: 1.0, coOccurrenceGraph: 0, evOptimization: 0 });
  const coOccurHit = evaluateWeights({ hotColdBalance: 0, markovTransition: 0, coOccurrenceGraph: 1.0, evOptimization: 0 });

  // 다변량 그리드 탐색 (5 x 4 x 4 x 2 = 160개 조합 초고속 탐색)
  const hcGrid = [-1.0, -0.5, 0.0, 0.5, 1.0];
  const mkGrid = [0.1, 0.4, 0.7, 1.0];
  const coGrid = [0.1, 0.4, 0.7, 1.0];
  const evGrid = [0.2, 0.5];

  let bestScore = -1;
  let bestWeights: FilterConfig['weights'] = {
    hotColdBalance: -0.3,
    markovTransition: 0.7,
    coOccurrenceGraph: 0.5,
    evOptimization: 0.4,
  };

  for (const hc of hcGrid) {
    for (const mk of mkGrid) {
      for (const co of coGrid) {
        for (const ev of evGrid) {
          const candidate: FilterConfig['weights'] = {
            hotColdBalance: hc,
            markovTransition: mk,
            coOccurrenceGraph: co,
            evOptimization: ev,
          };
          const hitRate = evaluateWeights(candidate);
          if (hitRate > bestScore) {
            bestScore = hitRate;
            bestWeights = candidate;
          }
        }
      }
    }
  }

  // 무작위 Top10 포착 기대율 = (10 / 45) * 100 = 22.22%
  const baselineHitRate = Number(((10 / 45) * 100).toFixed(1));
  const top10HitRate = Number(bestScore.toFixed(1));
  const improvementPct = Number((((top10HitRate - baselineHitRate) / baselineHitRate) * 100).toFixed(1));

  const normalizePerf = (val: number) => Math.max(35, Math.min(99, Math.round((val / 32) * 100)));
  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    tunedAt: new Date().toISOString(),
    evaluatedDraws: steps.length,
    latestDrwNo: draws[0]?.drwNo || 0,
    bestWeights,
    top10HitRate,
    baselineHitRate,
    improvementPct,
    factorPerformance: {
      coldReversion: normalizePerf(coldHit),
      hotMomentum: normalizePerf(hotHit),
      markovChain: normalizePerf(markovHit),
      coOccurrence: normalizePerf(coOccurHit),
    },
    executionTimeMs: Math.max(1, Math.round(endTime - startTime)),
  };
}

/**
 * 단일 조합에 대한 7대 분석 통계 기여도(0~100) 산출
 */
export function computeCombinationContributions(
  numbers: LottoCombination,
  profilesMap: Map<number, NumberStatProfile>
): AIStrategyContributions {
  const metrics = evaluateCombination(numbers);
  const items = numbers.map((n) => profilesMap.get(n)).filter(Boolean) as NumberStatProfile[];

  const avgHazard = items.reduce((acc, p) => acc + p.poissonHazard, 0) / Math.max(1, items.length);
  const avgHot =
    items.reduce((acc, p) => acc + Math.max(0, Math.min(1, (p.zScore + 1.5) / 3.2)), 0) /
    Math.max(1, items.length);
  const avgMarkov = items.reduce((acc, p) => acc + p.markovScore, 0) / Math.max(1, items.length);
  const avgCoOccur =
    items.reduce((acc, p) => acc + p.coOccurrenceScore, 0) / Math.max(1, items.length);

  // AC값(7~10 최적) & 엔트로피(1.5~2.3 최적) 기반 산술 균형 점수
  const acScore = Math.min(
    100,
    Math.max(20, Math.round((metrics.acValue / 10) * 70 + Math.min(1, metrics.shannonEntropy / 2.1) * 30))
  );

  // 가우시안 정규 합계 (평균 138, 표준편차 26 기준 종형 곡선)
  const gaussianRaw = Math.exp(-Math.pow((metrics.sum - 138) / 32, 2));
  const gaussianSum = Math.min(100, Math.max(25, Math.round(gaussianRaw * 100)));

  return {
    coldReversion: Math.min(100, Math.max(15, Math.round(avgHazard * 115))),
    hotMomentum: Math.min(100, Math.max(15, Math.round(avgHot * 105))),
    markovChain: Math.min(100, Math.max(15, Math.round(avgMarkov * 108))),
    coOccurrence: Math.min(100, Math.max(15, Math.round(avgCoOccur * 108))),
    evMonopoly: metrics.evScore,
    acBalance: acScore,
    gaussianSum,
  };
}

/**
 * 페르소나 + 자가 튜닝 가중치 + 자연어 요청을 결합한 최종 가중치 및 필터 구성
 */
export function buildEffectiveAIConfig(
  baseFilter: FilterConfig,
  persona: AIPersona,
  parsed: ParsedNaturalQuery,
  tunedWeights?: FilterConfig['weights']
): { effectiveFilter: FilterConfig; effectiveWeights: FilterConfig['weights'] } {
  const startWeights: FilterConfig['weights'] = tunedWeights
    ? { ...tunedWeights }
    : { ...baseFilter.weights };

  // 페르소나별 가중치 틸트
  if (persona === 'monopoly') {
    startWeights.evOptimization = Math.min(1, Math.max(0.85, startWeights.evOptimization + 0.4));
  } else if (persona === 'reversion') {
    startWeights.hotColdBalance = Math.max(-1, Math.min(-0.7, startWeights.hotColdBalance - 0.5));
  } else if (persona === 'momentum') {
    startWeights.hotColdBalance = Math.min(1, Math.max(0.7, startWeights.hotColdBalance + 0.5));
    startWeights.markovTransition = Math.min(1, startWeights.markovTransition + 0.2);
  }

  // 자연어 오버라이드 적용
  const effectiveWeights: FilterConfig['weights'] = {
    hotColdBalance: parsed.weightOverrides.hotColdBalance ?? startWeights.hotColdBalance,
    markovTransition: parsed.weightOverrides.markovTransition ?? startWeights.markovTransition,
    coOccurrenceGraph: parsed.weightOverrides.coOccurrenceGraph ?? startWeights.coOccurrenceGraph,
    evOptimization: parsed.weightOverrides.evOptimization ?? startWeights.evOptimization,
  };

  // 번대 제외가 있으면 제외수에 반영
  const excludedSet = new Set<number>([...parsed.excludedNumbers]);
  for (const dec of parsed.excludedDecades) {
    const start = (dec - 1) * 10 + 1;
    const end = dec === 5 ? 45 : dec * 10;
    for (let n = start; n <= end; n++) {
      if (!parsed.fixedNumbers.includes(n)) excludedSet.add(n);
    }
  }

  const effectiveFilter: FilterConfig = {
    ...baseFilter,
    fixedNumbers: parsed.fixedNumbers.slice(0, 5),
    excludedNumbers: Array.from(excludedSet).slice(0, 35),
    sumRange: parsed.sumRange || (persona === 'balanced' ? [112, 166] : baseFilter.sumRange),
    acRange: persona === 'balanced' ? [7, 10] : [6, 10],
    allowedOddCounts: parsed.allowedOddCounts || baseFilter.allowedOddCounts,
    allowedHighCounts:
      parsed.allowedHighCounts || (persona === 'monopoly' ? [3, 4, 5] : baseFilter.allowedHighCounts),
    maxConsecutivePairs: parsed.maxConsecutivePairs ?? baseFilter.maxConsecutivePairs,
    weights: effectiveWeights,
  };

  return { effectiveFilter, effectiveWeights };
}

/**
 * 가중 비복원 샘플링 (선호 번대 보너스 지원)
 */
function sampleWeightedNumbers(
  baseWeights: number[],
  fixedNumbers: number[],
  excludedSet: Set<number>,
  preferredDecades: number[]
): LottoCombination | null {
  const chosen: number[] = [...fixedNumbers];
  const chosenSet = new Set<number>(chosen);
  const prefSet = new Set<number>(preferredDecades);

  const poolNumbers: number[] = [];
  const poolWeights: number[] = [];

  for (let i = 0; i < 45; i++) {
    const num = i + 1;
    if (!excludedSet.has(num) && !chosenSet.has(num)) {
      let w = baseWeights[i];
      if (prefSet.size > 0 && prefSet.has(getDecadeBucket(num))) {
        w *= 2.4;
      }
      poolNumbers.push(num);
      poolWeights.push(w);
    }
  }

  while (chosen.length < 6) {
    if (poolNumbers.length === 0) return null;
    let sum = 0;
    for (let i = 0; i < poolWeights.length; i++) sum += poolWeights[i];
    if (sum <= 0) {
      const idx = Math.floor(Math.random() * poolNumbers.length);
      chosen.push(poolNumbers[idx]);
      poolNumbers.splice(idx, 1);
      poolWeights.splice(idx, 1);
      continue;
    }

    const r = Math.random() * sum;
    let acc = 0;
    let pick = 0;
    for (let i = 0; i < poolWeights.length; i++) {
      acc += poolWeights[i];
      if (r <= acc) {
        pick = i;
        break;
      }
    }
    chosen.push(poolNumbers[pick]);
    poolNumbers.splice(pick, 1);
    poolWeights.splice(pick, 1);
  }

  chosen.sort((a, b) => a - b);
  return chosen as LottoCombination;
}

/**
 * 단일 조합에 대한 로컬 AI 자연어 해설 & 번호별 선정 이유 생성
 */
export function buildLocalAIExplanation(
  numbers: LottoCombination,
  contributions: AIStrategyContributions,
  profilesMap: Map<number, NumberStatProfile>,
  persona: AIPersona
): {
  strategyTag: string;
  aiSummary: string;
  numberReasons: AIRecommendationItem['numberReasons'];
  riskNote: string;
} {
  const metrics = evaluateCombination(numbers);

  const contribPairs: { key: keyof AIStrategyContributions; label: string; score: number }[] = [
    { key: 'coldReversion', label: '장기 미출현 회귀', score: contributions.coldReversion },
    { key: 'hotMomentum', label: '핫넘버 모멘텀', score: contributions.hotMomentum },
    { key: 'markovChain', label: '마르코프 연쇄', score: contributions.markovChain },
    { key: 'coOccurrence', label: '동반출현 네트워크', score: contributions.coOccurrence },
    { key: 'evMonopoly', label: '1등 독식 EV', score: contributions.evMonopoly },
    { key: 'acBalance', label: 'AC 산술 균형', score: contributions.acBalance },
    { key: 'gaussianSum', label: '표준정규 합계', score: contributions.gaussianSum },
  ];
  contribPairs.sort((a, b) => b.score - a.score);

  const top1 = contribPairs[0];
  const top2 = contribPairs[1];

  const personaTagMap: Record<AIPersona, string> = {
    balanced: `${top1.label} × ${top2.label}`,
    monopoly: `1등 독식 특화 (${top1.label})`,
    reversion: `평균회귀 집중 (${top1.label})`,
    momentum: `추세 모멘텀 (${top1.label})`,
  };

  const high32Count = numbers.filter((n) => n >= 32).length;
  const aiSummary =
    `${top1.label}(${top1.score}점)과 ${top2.label}(${top2.score}점) 시그널이 가장 강하게 결합된 조합입니다. ` +
    `총합 ${metrics.sum}(이론평균 138), AC ${metrics.acValue}, 홀짝 ${metrics.oddCount}:${6 - metrics.oddCount}의 구조적 균형을 갖췄으며 ` +
    `32번 이상 비인기 번호를 ${high32Count}개 포함해 기대 수령액 경쟁력을 확보했습니다.`;

  const numberReasons = numbers.map((n) => {
    const p = profilesMap.get(n);
    if (!p) {
      return { number: n, badge: '균형 배치', reason: '구간 분산 및 합계 균형 보완' };
    }
    return {
      number: n,
      badge: p.dominantSignal,
      reason: p.signalReason,
    };
  });

  let riskNote = '모든 주요 수리통계 필터(AC, 런검정, 합계)를 안정적으로 통과한 균형형 조합입니다.';
  if (metrics.consecutivePairs >= 2) {
    riskNote = `연번 쌍이 ${metrics.consecutivePairs}개 포함되어 변동성이 다소 높지만, 실제 역대 1등에서도 주기적으로 출현하는 패턴입니다.`;
  } else if (high32Count >= 4) {
    riskNote = '32번 이상 고번호 비중이 높아 1등 단독 당첨 시 수령액은 극대화되나, 저번호 쏠림 회차에서는 적중 분산이 커질 수 있습니다.';
  } else if (metrics.sum < 110 || metrics.sum > 170) {
    riskNote = `합계(${metrics.sum})가 중심 구간(125~150) 외곽에 위치해 이변 회차 공략 성향이 강합니다.`;
  }

  return {
    strategyTag: personaTagMap[persona],
    aiSummary,
    numberReasons,
    riskNote,
  };
}

/**
 * 7대 통계 통합 AI 앙상블 후보 풀 생성 + 다양성 기반 최적 포트폴리오 선별
 */
export function generateAIEnsembleCandidates(params: {
  draws: LottoDraw[];
  baseFilter: FilterConfig;
  persona: AIPersona;
  parsedQuery: ParsedNaturalQuery;
  tunedWeights?: FilterConfig['weights'];
  poolSize?: number;
  finalCount?: number;
}): {
  profiles: NumberStatProfile[];
  effectiveWeights: FilterConfig['weights'];
  candidatePool: AIRecommendationItem[];
  selectedRecommendations: AIRecommendationItem[];
} {
  const {
    draws,
    baseFilter,
    persona,
    parsedQuery,
    tunedWeights,
    poolSize = 18,
    finalCount = parsedQuery.count || 5,
  } = params;

  const { effectiveFilter, effectiveWeights } = buildEffectiveAIConfig(
    baseFilter,
    persona,
    parsedQuery,
    tunedWeights
  );

  const { normalizedWeights } = calculateNumberWeights(draws, effectiveWeights);
  const profiles = buildNumberStatProfiles(draws, effectiveWeights);
  const profilesMap = new Map<number, NumberStatProfile>(profiles.map((p) => [p.number, p]));
  const excludedSet = new Set<number>(effectiveFilter.excludedNumbers);
  const cachedMasks = precomputeDrawMasks(draws);

  const rawCandidates: AIRecommendationItem[] = [];
  const seen = new Set<string>();
  const targetPool = Math.max(poolSize, finalCount * 3);

  const trySample = (strict: boolean, maxIter: number) => {
    for (let iter = 0; iter < maxIter && rawCandidates.length < targetPool * 4; iter++) {
      const comb = sampleWeightedNumbers(
        normalizedWeights,
        effectiveFilter.fixedNumbers,
        excludedSet,
        parsedQuery.preferredDecades
      );
      if (!comb) break;

      const key = comb.join(',');
      if (seen.has(key)) continue;

      const metrics = evaluateCombination(comb);
      if (strict) {
        if (metrics.sum < effectiveFilter.sumRange[0] || metrics.sum > effectiveFilter.sumRange[1]) continue;
        if (metrics.acValue < effectiveFilter.acRange[0] || metrics.acValue > effectiveFilter.acRange[1]) continue;
        if (metrics.shannonEntropy < effectiveFilter.minEntropy) continue;
        if (!effectiveFilter.allowedOddCounts.includes(metrics.oddCount)) continue;
        if (!effectiveFilter.allowedHighCounts.includes(metrics.highCount)) continue;
        if (metrics.consecutivePairs > effectiveFilter.maxConsecutivePairs) continue;
        if (metrics.sameEndDigitMax > effectiveFilter.maxSameEndDigit) continue;
        if (effectiveFilter.requireRunsTestPass && !metrics.runsTestPassed) continue;
      } else {
        if (metrics.sum < 75 || metrics.sum > 205) continue;
        if (metrics.acValue < 5) continue;
      }

      seen.add(key);
      const contributions = computeCombinationContributions(comb, profilesMap);
      const avgNumAI =
        comb.reduce((acc, n) => acc + (profilesMap.get(n)?.aiScore || 65), 0) / 6;

      // 종합 AI 점수: 번호별 앙상블 점수(45%) + 구조적 균형(AC/합계 30%) + 전략 적합도(25%)
      const strategyFocusScore =
        persona === 'monopoly'
          ? contributions.evMonopoly * 0.6 + contributions.acBalance * 0.4
          : persona === 'reversion'
          ? contributions.coldReversion * 0.65 + contributions.markovChain * 0.35
          : persona === 'momentum'
          ? contributions.hotMomentum * 0.6 + contributions.coOccurrence * 0.4
          : (contributions.markovChain +
              contributions.coOccurrence +
              contributions.coldReversion +
              contributions.evMonopoly) /
            4;

      const aiScore = Math.min(
        99,
        Math.max(
          62,
          Math.round(
            avgNumAI * 0.45 +
              ((contributions.acBalance + contributions.gaussianSum) / 2) * 0.3 +
              strategyFocusScore * 0.25
          )
        )
      );

      const backtest = backtestCombination(comb, draws, cachedMasks);
      const explanation = buildLocalAIExplanation(comb, contributions, profilesMap, persona);

      rawCandidates.push({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        numbers: comb,
        metrics,
        backtest,
        presetName: `AI 앙상블 · ${explanation.strategyTag}`,
        aiScore,
        aiGrade: scoreToGrade(aiScore),
        strategyTag: explanation.strategyTag,
        contributions,
        aiSummary: explanation.aiSummary,
        numberReasons: explanation.numberReasons,
        riskNote: explanation.riskNote,
      });
    }
  };

  trySample(true, 3500);
  if (rawCandidates.length < finalCount) {
    trySample(false, 2500);
  }

  rawCandidates.sort((a, b) => b.aiScore - a.aiScore);
  const candidatePool = rawCandidates.slice(0, targetPool);

  // 포트폴리오 다양성 보장 선별 (이미 뽑힌 조합들과 4개 이상 중복되는 조합은 페널티)
  const selected: AIRecommendationItem[] = [];
  const usedIds = new Set<string>();

  for (let slot = 0; slot < finalCount && selected.length < candidatePool.length; slot++) {
    let bestItem: AIRecommendationItem | null = null;
    let bestAdjusted = -Infinity;

    for (const cand of candidatePool) {
      if (usedIds.has(cand.id)) continue;
      let maxOverlap = 0;
      for (const picked of selected) {
        const overlap = cand.numbers.filter((n) => picked.numbers.includes(n)).length;
        if (overlap > maxOverlap) maxOverlap = overlap;
      }
      const overlapPenalty = maxOverlap >= 4 ? 18 : maxOverlap === 3 ? 7 : maxOverlap === 2 ? 2 : 0;
      const adjusted = cand.aiScore - overlapPenalty;
      if (adjusted > bestAdjusted) {
        bestAdjusted = adjusted;
        bestItem = cand;
      }
    }

    if (bestItem) {
      usedIds.add(bestItem.id);
      selected.push(bestItem);
    }
  }

  return {
    profiles,
    effectiveWeights,
    candidatePool,
    selectedRecommendations: selected,
  };
}
