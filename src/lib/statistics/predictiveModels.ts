// src/lib/statistics/predictiveModels.ts
// [Agent-Quant-Core] 수리통계 가중치 예측 모델러 (Z-Score, Markov, Poisson, EV)

import { LottoDraw, FilterConfig } from '@/types/lotto';

export interface ModelComponents {
  zScores: number[];             // 번호별 Z-Score (1~45)
  markovProbabilities: number[]; // 최신 회차 기반 전이 점수
  coOccurrenceCentrality: number[]; // 동반출현 네트워크 중심성
  evFactors: number[];           // EV 최적화 계수
}

/**
 * 45x45 마르코프 전이 행렬 빌드
 * M[a-1][b-1] = 직전 회차 번호 a 출현 후 다음 회차 번호 b 출현 횟수
 */
export function buildMarkovMatrix(draws: LottoDraw[]): number[][] {
  const matrix: number[][] = Array.from({ length: 45 }, () => Array(45).fill(0));
  // draws는 최신순으로 정렬되어 있으므로 역순(시간순)으로 순회
  for (let t = draws.length - 1; t > 0; t--) {
    const prevNumbers = draws[t].numbers;
    const nextNumbers = draws[t - 1].numbers;

    for (const prev of prevNumbers) {
      for (const next of nextNumbers) {
        matrix[prev - 1][next - 1]++;
      }
    }
  }
  return matrix;
}

/**
 * 45x45 동반출현(Co-occurrence) 행렬 빌드
 * C[a-1][b-1] = 동일 회차에 번호 a와 b가 함께 당첨된 횟수
 */
export function buildCoOccurrenceMatrix(draws: LottoDraw[]): number[][] {
  const matrix: number[][] = Array.from({ length: 45 }, () => Array(45).fill(0));
  for (const draw of draws) {
    const nums = draw.numbers;
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        const u = nums[i] - 1;
        const v = nums[j] - 1;
        matrix[u][v]++;
        matrix[v][u]++;
      }
    }
  }
  return matrix;
}

/**
 * 번호별 Z-Score 및 포아송 미출현 위험률(Hazard Rate) 산출
 */
export function calculateZScoresAndHazard(
  draws: LottoDraw[],
  windowSize = 30
): { zScores: number[]; coldStreaks: number[] } {
  const sample = draws.slice(0, Math.min(windowSize, draws.length));
  const n = sample.length;
  const p = 6 / 45; // 0.1333...
  const expectedMean = n * p;
  const expectedStd = Math.sqrt(n * p * (1 - p));

  const counts = Array(45).fill(0);
  sample.forEach((draw) => {
    draw.numbers.forEach((num) => {
      counts[num - 1]++;
    });
  });

  const zScores = counts.map((count) =>
    expectedStd > 0 ? (count - expectedMean) / expectedStd : 0
  );

  // 미출현 회차(Cold Streak)
  const coldStreaks = Array(45).fill(0);
  for (let num = 1; num <= 45; num++) {
    let streak = 0;
    for (const draw of draws) {
      if (draw.numbers.includes(num)) break;
      streak++;
    }
    coldStreaks[num - 1] = streak;
  }

  return { zScores, coldStreaks };
}

/**
 * 역대 당첨 데이터와 사용자 가중치 설정을 결합하여 1~45번 정규화 확률 벡터 반환 (길이 45)
 */
export function calculateNumberWeights(
  draws: LottoDraw[],
  weights: FilterConfig['weights']
): { normalizedWeights: number[]; components: ModelComponents } {
  if (draws.length === 0) {
    const uniform = Array(45).fill(1 / 45);
    return {
      normalizedWeights: uniform,
      components: {
        zScores: Array(45).fill(0),
        markovProbabilities: Array(45).fill(0),
        coOccurrenceCentrality: Array(45).fill(0),
        evFactors: Array(45).fill(1),
      },
    };
  }

  // 1. Z-Score & 핫/콜드 밸런스
  const { zScores, coldStreaks } = calculateZScoresAndHazard(draws, 30);
  const lambda = 6 / 45;

  // 2. 마르코프 전이 확률
  const latestDraw = draws[0];
  const markovMatrix = buildMarkovMatrix(draws);
  const markovScores = Array(45).fill(0);
  for (const prevNum of latestDraw.numbers) {
    const row = markovMatrix[prevNum - 1];
    for (let j = 0; j < 45; j++) {
      markovScores[j] += row[j];
    }
  }
  const maxMarkov = Math.max(...markovScores, 1);
  const markovNormalized = markovScores.map((s) => s / maxMarkov);

  // 3. 동반출현 네트워크 중심성
  const coOccurMatrix = buildCoOccurrenceMatrix(draws);
  const coOccurScores = Array(45).fill(0);
  // 최근 10회차 출현 번호들과의 동반 출현 합산
  const recentTopDraws = draws.slice(0, 10);
  recentTopDraws.forEach((d) => {
    d.numbers.forEach((num) => {
      const row = coOccurMatrix[num - 1];
      for (let j = 0; j < 45; j++) {
        coOccurScores[j] += row[j];
      }
    });
  });
  const maxCoOccur = Math.max(...coOccurScores, 1);
  const coOccurNormalized = coOccurScores.map((s) => s / maxCoOccur);

  // 4. EV 최적화 (비인기 번호 선호: 생일수 1~31 회피, 32~45 고번호 우대)
  const evFactors = Array(45).fill(1);
  for (let i = 0; i < 45; i++) {
    const ballNumber = i + 1;
    if (ballNumber >= 32) {
      // 32~45번은 생일로 선택되지 않아 1등 당첨 시 독식 확률이 급증함
      evFactors[i] = 1.45;
    } else {
      evFactors[i] = 0.85;
    }
  }

  // 5. 복합 가중치 합성
  const rawWeights = Array(45).fill(1.0);

  for (let i = 0; i < 45; i++) {
    let weight = 1.0;

    // (A) 핫/콜드 밸런스 [-1.0, 1.0]
    // > 0 이면 Z-Score 높은 번호 선호 (핫넘버 모멘텀)
    // < 0 이면 장기미출현 포아송 임박도 선호 (평균회귀)
    const hcCoeff = weights.hotColdBalance;
    if (hcCoeff > 0) {
      weight += hcCoeff * Math.max(0, zScores[i]) * 0.4;
    } else if (hcCoeff < 0) {
      const streak = coldStreaks[i];
      const hazard = 1 - Math.exp(-lambda * streak);
      weight += Math.abs(hcCoeff) * hazard * 0.6;
    }

    // (B) 마르코프 전이 가중치 [0.0, 1.0]
    if (weights.markovTransition > 0) {
      weight += weights.markovTransition * markovNormalized[i] * 0.5;
    }

    // (C) 동반출현 네트워크 가중치 [0.0, 1.0]
    if (weights.coOccurrenceGraph > 0) {
      weight += weights.coOccurrenceGraph * coOccurNormalized[i] * 0.5;
    }

    // (D) EV 최적화 가중치 [0.0, 1.0]
    if (weights.evOptimization > 0) {
      const evModifier = (evFactors[i] - 1.0) * weights.evOptimization;
      weight += evModifier;
    }

    rawWeights[i] = Math.max(0.01, weight);
  }

  // 총합으로 정규화하여 확률 분포 형성
  const sumWeights = rawWeights.reduce((acc, val) => acc + val, 0);
  const normalizedWeights = rawWeights.map((w) => w / sumWeights);

  return {
    normalizedWeights,
    components: {
      zScores,
      markovProbabilities: markovNormalized,
      coOccurrenceCentrality: coOccurNormalized,
      evFactors,
    },
  };
}
