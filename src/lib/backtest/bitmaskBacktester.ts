// src/lib/backtest/bitmaskBacktester.ts
// [Agent-Worker-Sim] 64-bit BigInt 비트마스킹 기반 초고속 당첨 백테스터

import { LottoCombination, LottoDraw, BacktestResult } from '@/types/lotto';

export interface PrecomputedDrawMask {
  drwNo: number;
  mainMask: bigint;
  bonusMask: bigint;
}

const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);

/**
 * 6개 번호 조합을 단일 64비트 BigInt 비트마스크로 인코딩
 * 1번 공 -> BigInt(1) << BigInt(1), 45번 공 -> BigInt(1) << BigInt(45)
 */
export function combinationToBitmask(numbers: number[]): bigint {
  let mask = BIGINT_ZERO;
  for (let i = 0; i < numbers.length; i++) {
    mask |= BIGINT_ONE << BigInt(numbers[i]);
  }
  return mask;
}

/**
 * BigInt 비트마스크의 켜진 비트 개수 (Popcount) 계산
 */
export function popcountBigInt(n: bigint): number {
  let count = 0;
  let temp = n;
  while (temp > BIGINT_ZERO) {
    temp &= temp - BIGINT_ONE;
    count++;
  }
  return count;
}

/**
 * 역대 당첨 데이터 배열을 비트마스크 구조로 사전 변환 (메모리 캐싱)
 */
export function precomputeDrawMasks(draws: LottoDraw[]): PrecomputedDrawMask[] {
  return draws.map((draw) => ({
    drwNo: draw.drwNo,
    mainMask: combinationToBitmask(draw.numbers),
    bonusMask: BIGINT_ONE << BigInt(draw.bnusNo),
  }));
}

/**
 * 초고속 과거 당첨 시뮬레이션 백테스터 (0.01초 내 완료)
 * - 6개 일치: 1등
 * - 5개 일치 + 보너스 일치: 2등
 * - 5개 일치: 3등
 * - 4개 일치: 4등
 * - 3개 일치: 5등
 */
export function backtestCombination(
  combination: LottoCombination,
  draws: LottoDraw[],
  cachedMasks?: PrecomputedDrawMask[]
): BacktestResult {
  const combMask = combinationToBitmask(combination);
  const targetMasks = cachedMasks || precomputeDrawMasks(draws);

  let rank1Count = 0;
  let rank2Count = 0;
  let rank3Count = 0;
  let rank4Count = 0;
  let rank5Count = 0;
  const matchedDraws: { drwNo: number; rank: 1 | 2 | 3 | 4 | 5 }[] = [];

  for (let i = 0; i < targetMasks.length; i++) {
    const item = targetMasks[i];
    const matchCount = popcountBigInt(combMask & item.mainMask);

    if (matchCount === 6) {
      rank1Count++;
      matchedDraws.push({ drwNo: item.drwNo, rank: 1 });
    } else if (matchCount === 5) {
      const hasBonus = (combMask & item.bonusMask) !== BIGINT_ZERO;
      if (hasBonus) {
        rank2Count++;
        matchedDraws.push({ drwNo: item.drwNo, rank: 2 });
      } else {
        rank3Count++;
        matchedDraws.push({ drwNo: item.drwNo, rank: 3 });
      }
    } else if (matchCount === 4) {
      rank4Count++;
      matchedDraws.push({ drwNo: item.drwNo, rank: 4 });
    } else if (matchCount === 3) {
      rank5Count++;
      matchedDraws.push({ drwNo: item.drwNo, rank: 5 });
    }
  }

  return {
    rank1Count,
    rank2Count,
    rank3Count,
    rank4Count,
    rank5Count,
    matchedDraws,
  };
}
