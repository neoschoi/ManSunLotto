// src/lib/statistics/nonParametric.ts
// [Agent-Quant-Core] 비모수 통계 - Wald-Wolfowitz 런 검정 (Runs Test)

import { LottoCombination } from '@/types/lotto';

/**
 * 시퀀스의 런(Run, 연속된 동일 상태 블록) 개수를 카운트
 * 예: ['O', 'O', 'E', 'O'] => 3 runs
 */
export function countRuns<T>(sequence: T[]): number {
  if (sequence.length === 0) return 0;
  let runs = 1;
  for (let i = 1; i < sequence.length; i++) {
    if (sequence[i] !== sequence[i - 1]) {
      runs++;
    }
  }
  return runs;
}

/**
 * 6개 번호에 대한 홀짝 및 고저 런 검정 판별 (무작위성 검증)
 * 6개 공 기준:
 * - 홀짝 런 개수(R_odd): 2 ~ 5 통과 (1: 전부 홀/짝이거나 전반부/후반부 극단 분할 제외)
 * - 고저 런 개수(R_high): 2 ~ 5 통과
 */
export function checkRunsTest(numbers: LottoCombination): boolean {
  // 1. 홀짝 시퀀스 판별 ('O': Odd, 'E': Even)
  const oddEvenSeq = numbers.map((n) => (n % 2 === 1 ? 'O' : 'E'));
  const oddEvenRuns = countRuns(oddEvenSeq);

  // 2. 고저 시퀀스 판별 ('L': Low 1~22, 'H': High 23~45)
  const highLowSeq = numbers.map((n) => (n >= 23 ? 'H' : 'L'));
  const highLowRuns = countRuns(highLowSeq);

  // 6개 번호에서 런 개수가 1(모두 동일)이거나 6(인위적 완벽 교차)이 아닌 균형 잡힌 무작위 구간 검증
  const isOddEvenNormal = oddEvenRuns >= 2 && oddEvenRuns <= 5;
  const isHighLowNormal = highLowRuns >= 2 && highLowRuns <= 5;

  return isOddEvenNormal && isHighLowNormal;
}

/**
 * 상세 런 검정 통계량 반환
 */
export function getRunsDetails(numbers: LottoCombination) {
  const oddEvenSeq = numbers.map((n) => (n % 2 === 1 ? 'O' : 'E'));
  const highLowSeq = numbers.map((n) => (n >= 23 ? 'H' : 'L'));

  const oddEvenRuns = countRuns(oddEvenSeq);
  const highLowRuns = countRuns(highLowSeq);

  return {
    oddEvenRuns,
    highLowRuns,
    passed: checkRunsTest(numbers),
  };
}
