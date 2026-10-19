// src/workers/statEngine.worker.ts
// [Agent-Worker-Sim] Web Worker - 몬테카를로 시뮬레이션 및 814만 조합 필터링 엔진

import { LottoCombination, LottoDraw, FilterConfig, GeneratedRecommendation } from '@/types/lotto';
import { evaluateCombination } from '@/lib/statistics/evaluator';
import { calculateNumberWeights } from '@/lib/statistics/predictiveModels';
import { backtestCombination, precomputeDrawMasks } from '@/lib/backtest/bitmaskBacktester';

export interface WorkerRequestData {
  draws: LottoDraw[];
  filter: FilterConfig;
  count: number;
  presetName?: string;
}

export interface WorkerResponseData {
  success: boolean;
  recommendations: GeneratedRecommendation[];
  executionTimeMs: number;
  error?: string;
}

/**
 * 가중치 기반 단일 조합 추출 (Weighted Sampling Without Replacement)
 */
function sampleCombination(
  weights: number[],
  fixedNumbers: number[],
  excludedSet: Set<number>
): LottoCombination | null {
  const chosen: number[] = [...fixedNumbers];
  const chosenSet = new Set<number>(chosen);

  // 1~45번 중 선택 가능한 번호와 현재 가중치 복사
  const poolNumbers: number[] = [];
  const poolWeights: number[] = [];

  for (let i = 0; i < 45; i++) {
    const num = i + 1;
    if (!excludedSet.has(num) && !chosenSet.has(num)) {
      poolNumbers.push(num);
      poolWeights.push(weights[i]);
    }
  }

  // 6개 채우기
  while (chosen.length < 6) {
    if (poolNumbers.length === 0) return null;

    let totalWeight = 0;
    for (let i = 0; i < poolWeights.length; i++) {
      totalWeight += poolWeights[i];
    }

    if (totalWeight <= 0) {
      // 남은 번호 중 임의 선택
      const randIdx = Math.floor(Math.random() * poolNumbers.length);
      chosen.push(poolNumbers[randIdx]);
      chosenSet.add(poolNumbers[randIdx]);
      poolNumbers.splice(randIdx, 1);
      poolWeights.splice(randIdx, 1);
      continue;
    }

    const r = Math.random() * totalWeight;
    let cumulative = 0;
    let selectedIdx = 0;

    for (let i = 0; i < poolWeights.length; i++) {
      cumulative += poolWeights[i];
      if (r <= cumulative) {
        selectedIdx = i;
        break;
      }
    }

    const pickedNum = poolNumbers[selectedIdx];
    chosen.push(pickedNum);
    chosenSet.add(pickedNum);

    // 비복원 제거
    poolNumbers.splice(selectedIdx, 1);
    poolWeights.splice(selectedIdx, 1);
  }

  chosen.sort((a, b) => a - b);
  return chosen as LottoCombination;
}

/**
 * Hard Filter 통과 여부 검사
 */
function passesHardFilter(
  metrics: ReturnType<typeof evaluateCombination>,
  filter: FilterConfig,
  relax = false
): boolean {
  // 완화 모드가 아니면 엄격 검사
  if (!relax) {
    if (metrics.sum < filter.sumRange[0] || metrics.sum > filter.sumRange[1]) return false;
    if (metrics.acValue < filter.acRange[0] || metrics.acValue > filter.acRange[1]) return false;
    if (metrics.shannonEntropy < filter.minEntropy) return false;
    if (!filter.allowedOddCounts.includes(metrics.oddCount)) return false;
    if (!filter.allowedHighCounts.includes(metrics.highCount)) return false;
    if (metrics.consecutivePairs > filter.maxConsecutivePairs) return false;
    if (metrics.sameEndDigitMax > filter.maxSameEndDigit) return false;
    if (filter.requireRunsTestPass && !metrics.runsTestPassed) return false;
  } else {
    // 최소한의 기본 균형만 확인
    if (metrics.sum < 70 || metrics.sum > 210) return false;
    if (metrics.acValue < 5) return false;
  }

  return true;
}

/**
 * 메인 몬테카를로 시뮬레이션 로직
 */
export function runMonteCarloSimulation(
  draws: LottoDraw[],
  filter: FilterConfig,
  count = 5,
  presetName?: string
): GeneratedRecommendation[] {
  const { normalizedWeights } = calculateNumberWeights(draws, filter.weights);
  const excludedSet = new Set<number>(filter.excludedNumbers);
  const cachedMasks = precomputeDrawMasks(draws);

  const recommendations: GeneratedRecommendation[] = [];
  const seenCombinations = new Set<string>();

  const MAX_ATTEMPTS = 50000;
  let attempts = 0;

  // 1단계: 엄격 필터 시뮬레이션
  while (recommendations.length < count && attempts < MAX_ATTEMPTS) {
    attempts++;
    const comb = sampleCombination(normalizedWeights, filter.fixedNumbers, excludedSet);
    if (!comb) break;

    const key = comb.join(',');
    if (seenCombinations.has(key)) continue;

    const metrics = evaluateCombination(comb);
    if (passesHardFilter(metrics, filter, false)) {
      seenCombinations.add(key);
      const backtest = backtestCombination(comb, draws, cachedMasks);
      recommendations.push({
        id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        createdAt: new Date().toISOString(),
        numbers: comb,
        metrics,
        backtest,
        presetName,
      });
    }
  }

  // 2단계 (Fail-Safe): 목표 수량 미달 시 완화 필터로 보충
  if (recommendations.length < count) {
    let fallbackAttempts = 0;
    while (recommendations.length < count && fallbackAttempts < 20000) {
      fallbackAttempts++;
      const comb = sampleCombination(normalizedWeights, filter.fixedNumbers, excludedSet);
      if (!comb) break;

      const key = comb.join(',');
      if (seenCombinations.has(key)) continue;

      const metrics = evaluateCombination(comb);
      if (passesHardFilter(metrics, filter, true)) {
        seenCombinations.add(key);
        const backtest = backtestCombination(comb, draws, cachedMasks);
        recommendations.push({
          id: `rec-fallback-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          createdAt: new Date().toISOString(),
          numbers: comb,
          metrics,
          backtest,
          presetName,
        });
      }
    }
  }

  return recommendations;
}

// Web Worker 메시지 리스너 (브라우저 환경)
if (typeof self !== 'undefined' && 'onmessage' in self) {
  self.onmessage = (e: MessageEvent<WorkerRequestData>) => {
    const startTime = performance.now();
    try {
      const { draws, filter, count, presetName } = e.data;
      const recommendations = runMonteCarloSimulation(draws, filter, count, presetName);
      const executionTimeMs = performance.now() - startTime;

      const response: WorkerResponseData = {
        success: true,
        recommendations,
        executionTimeMs,
      };
      self.postMessage(response);
    } catch (err: any) {
      self.postMessage({
        success: false,
        recommendations: [],
        executionTimeMs: performance.now() - startTime,
        error: err?.message || 'Worker simulation failed',
      });
    }
  };
}
