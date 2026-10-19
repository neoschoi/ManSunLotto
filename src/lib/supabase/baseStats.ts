// src/lib/supabase/baseStats.ts
// [Agent-Data-Infra] 최근 N회차 기준 기초 기술 통계 분석 모듈

import { LottoDraw, LottoNumber } from '@/types/lotto';

export interface BaseStatistics {
  drawCount: number;
  frequency: Record<LottoNumber, number>;
  coldStreaks: Record<LottoNumber, number>;
  ballColors: {
    yellow: number; // 1 ~ 10
    blue: number;   // 11 ~ 20
    red: number;    // 21 ~ 30
    gray: number;   // 31 ~ 40
    green: number;  // 41 ~ 45
  };
  rangeDistribution: {
    '1-10': number;
    '11-20': number;
    '21-30': number;
    '31-40': number;
    '41-45': number;
  };
  oddEvenRatio: {
    odd: number;
    even: number;
  };
  highLowRatio: {
    high: number; // 23 ~ 45
    low: number;  // 1 ~ 22
  };
  mostFrequent: { number: LottoNumber; count: number }[];
  leastFrequent: { number: LottoNumber; count: number }[];
  longestCold: { number: LottoNumber; streak: number }[];
}

/**
 * 1~45번 번호의 색상 분류 반환
 */
export function getBallColorCategory(num: LottoNumber): 'yellow' | 'blue' | 'red' | 'gray' | 'green' {
  if (num <= 10) return 'yellow';
  if (num <= 20) return 'blue';
  if (num <= 30) return 'red';
  if (num <= 40) return 'gray';
  return 'green';
}

/**
 * 최근 N회차 기준 기초 기술통계 종합 산출 (Pure Function)
 */
export function calculateBaseStats(
  allDraws: LottoDraw[],
  limit?: number
): BaseStatistics {
  const draws = limit && limit > 0 ? allDraws.slice(0, limit) : allDraws;
  const drawCount = draws.length;

  const frequency: Record<LottoNumber, number> = {} as any;
  const coldStreaks: Record<LottoNumber, number> = {} as any;

  for (let i = 1; i <= 45; i++) {
    frequency[i] = 0;
    coldStreaks[i] = 0;
  }

  // 1. 출현 빈도 집계
  draws.forEach((draw) => {
    draw.numbers.forEach((num) => {
      frequency[num] = (frequency[num] || 0) + 1;
    });
  });

  // 2. 미출현 주기(Cold Streak) 집계 (최신 회차부터 거슬러 올라감)
  for (let num = 1; num <= 45; num++) {
    let streak = 0;
    for (const draw of allDraws) {
      if (draw.numbers.includes(num)) {
        break;
      }
      streak++;
    }
    coldStreaks[num] = streak;
  }

  // 3. 색상 및 구간 분포, 홀짝/고저 집계
  const ballColors = { yellow: 0, blue: 0, red: 0, gray: 0, green: 0 };
  const rangeDistribution = {
    '1-10': 0,
    '11-20': 0,
    '21-30': 0,
    '31-40': 0,
    '41-45': 0,
  };
  let oddCount = 0;
  let evenCount = 0;
  let highCount = 0;
  let lowCount = 0;

  draws.forEach((draw) => {
    draw.numbers.forEach((num) => {
      const color = getBallColorCategory(num);
      ballColors[color]++;

      if (num <= 10) rangeDistribution['1-10']++;
      else if (num <= 20) rangeDistribution['11-20']++;
      else if (num <= 30) rangeDistribution['21-30']++;
      else if (num <= 40) rangeDistribution['31-40']++;
      else rangeDistribution['41-45']++;

      if (num % 2 === 1) oddCount++;
      else evenCount++;

      if (num >= 23) highCount++;
      else lowCount++;
    });
  });

  // 정렬 목록 산출
  const sortedByFreq = Object.entries(frequency)
    .map(([num, count]) => ({ number: Number(num) as LottoNumber, count }))
    .sort((a, b) => b.count - a.count);

  const sortedByCold = Object.entries(coldStreaks)
    .map(([num, streak]) => ({ number: Number(num) as LottoNumber, streak }))
    .sort((a, b) => b.streak - a.streak);

  return {
    drawCount,
    frequency,
    coldStreaks,
    ballColors,
    rangeDistribution,
    oddEvenRatio: { odd: oddCount, even: evenCount },
    highLowRatio: { high: highCount, low: lowCount },
    mostFrequent: sortedByFreq.slice(0, 5),
    leastFrequent: [...sortedByFreq].reverse().slice(0, 5),
    longestCold: sortedByCold.slice(0, 5),
  };
}
