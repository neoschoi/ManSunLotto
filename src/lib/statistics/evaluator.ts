// src/lib/statistics/evaluator.ts
// [Agent-Quant-Core] 다변량 통계 지표 산출 모듈 (Pure TypeScript, O(1))

import { LottoCombination, CombinationMetrics } from '@/types/lotto';
import { checkRunsTest } from './nonParametric';

// 1~45 범위 내의 소수 집합 (Set Lookup O(1))
const PRIME_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]);

/**
 * 산술적 복잡도 (Arithmetic Complexity, AC값) 산출
 * AC = (15개 두 수의 차이값 집합의 고유 원소 수) - (6 - 1)
 * 범위: 0 ~ 10
 */
export function calculateACValue(numbers: LottoCombination): number {
  const diffSet = new Set<number>();
  for (let i = 0; i < 6; i++) {
    for (let j = i + 1; j < 6; j++) {
      diffSet.add(Math.abs(numbers[i] - numbers[j]));
    }
  }
  return Math.max(0, diffSet.size - 5);
}

/**
 * 5개 번대 구간(1-10, 11-20, 21-30, 31-40, 41-45)의 섀넌 엔트로피 산출
 * H = -sum(p * log2(p)), 최대 약 2.3219
 */
export function calculateShannonEntropy(numbers: LottoCombination): number {
  const buckets = [0, 0, 0, 0, 0];

  for (let i = 0; i < 6; i++) {
    const num = numbers[i];
    if (num <= 10) buckets[0]++;
    else if (num <= 20) buckets[1]++;
    else if (num <= 30) buckets[2]++;
    else if (num <= 40) buckets[3]++;
    else buckets[4]++;
  }

  let entropy = 0;
  for (let i = 0; i < 5; i++) {
    const count = buckets[i];
    if (count > 0) {
      const p = count / 6;
      entropy -= p * Math.log2(p);
    }
  }

  return Number(entropy.toFixed(3));
}

/**
 * 연번(Consecutive Pair) 개수 계산
 * 예: [3, 4, 15, 22, 23, 40] -> 2개 (3-4, 22-23)
 */
export function calculateConsecutivePairs(numbers: LottoCombination): number {
  let pairs = 0;
  for (let i = 0; i < 5; i++) {
    if (numbers[i + 1] - numbers[i] === 1) {
      pairs++;
    }
  }
  return pairs;
}

/**
 * 동일 끝수 최대 중복 개수
 * 예: [3, 13, 23, 31, 35, 42] -> 끝수 3이 3개이므로 3
 */
export function calculateMaxSameEndDigit(numbers: LottoCombination): number {
  const endDigitCounts: Record<number, number> = {};
  let maxCount = 1;

  for (let i = 0; i < 6; i++) {
    const digit = numbers[i] % 10;
    endDigitCounts[digit] = (endDigitCounts[digit] || 0) + 1;
    if (endDigitCounts[digit] > maxCount) {
      maxCount = endDigitCounts[digit];
    }
  }

  return maxCount;
}

/**
 * 1등 독식(비인기 번호) 기댓값 점수 (EV Score, 0 ~ 100)
 * - 한국 로또 구매자의 생일수(1~31) 쏠림 회피
 * - 32~45번 번호 포함 개수 가중치
 * - 연번 및 산술 복잡도 균형 반영
 */
export function calculateEVScore(
  numbers: LottoCombination,
  acValue: number,
  entropy: number
): number {
  // 32~45번(비인기 생일 외 번호) 개수: 개당 +15점 (최대 6개 = 90점)
  const highTierCount = numbers.filter((n) => n >= 32).length;
  let score = 25 + highTierCount * 10;

  // AC값이 7 이상이면 복잡도 보너스 +10점
  if (acValue >= 7) score += 10;
  else if (acValue <= 4) score -= 15;

  // 엔트로피가 1.5 이상이면 분산 보너스 +10점
  if (entropy >= 1.5) score += 10;

  // 동일 끝수가 3개 이상 과도하면 감점
  const maxEnd = calculateMaxSameEndDigit(numbers);
  if (maxEnd >= 3) score -= 15;

  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * 단일 조합의 10대 다변량 통계 지표 종합 산출 (O(1) 순수 함수)
 */
export function evaluateCombination(numbers: LottoCombination): CombinationMetrics {
  // 1. 합계
  let sum = 0;
  let oddCount = 0;
  let highCount = 0;
  let primeCount = 0;

  for (let i = 0; i < 6; i++) {
    const num = numbers[i];
    sum += num;
    if (num % 2 === 1) oddCount++;
    if (num >= 23) highCount++;
    if (PRIME_SET.has(num)) primeCount++;
  }

  // 2. 복합 통계 지표
  const acValue = calculateACValue(numbers);
  const shannonEntropy = calculateShannonEntropy(numbers);
  const consecutivePairs = calculateConsecutivePairs(numbers);
  const sameEndDigitMax = calculateMaxSameEndDigit(numbers);
  const runsTestPassed = checkRunsTest(numbers);
  const evScore = calculateEVScore(numbers, acValue, shannonEntropy);

  return {
    sum,
    acValue,
    shannonEntropy,
    oddCount,
    highCount,
    consecutivePairs,
    sameEndDigitMax,
    primeCount,
    runsTestPassed,
    evScore,
  };
}
