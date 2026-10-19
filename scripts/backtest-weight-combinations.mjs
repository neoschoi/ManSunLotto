#!/usr/bin/env node
/**
 * StatLotto - 최근 50회차 가중치 조합 Walk-Forward 백테스팅 시뮬레이터
 * 실행: node scripts/backtest-weight-combinations.mjs 또는 npm run backtest:weights
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const HISTORICAL_FILE = path.join(ROOT_DIR, 'src/data/historicalDraws.ts');

// 1. 역대 데이터 파싱 로더
function loadHistoricalDraws() {
  const content = fs.readFileSync(HISTORICAL_FILE, 'utf8');
  const arrayStart = content.indexOf('export const HISTORICAL_DRAWS: LottoDraw[] = [');
  if (arrayStart === -1) throw new Error('HISTORICAL_DRAWS array not found in historicalDraws.ts');

  const slice = content.slice(arrayStart);
  const openBracket = slice.indexOf('[');
  const closeBracket = slice.indexOf('];');
  const body = slice.slice(openBracket + 1, closeBracket);

  const lines = body.split('\n');
  const draws = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;

    const drwNoMatch = trimmed.match(/drwNo:\s*(\d+)/);
    const dateMatch = trimmed.match(/drwNoDate:\s*'([^']+)'/);
    const numbersMatch = trimmed.match(/numbers:\s*\[([^\]]+)\]/);
    const bnusMatch = trimmed.match(/bnusNo:\s*(\d+)/);
    const winMatch = trimmed.match(/firstWinamnt:\s*(\d+)/);
    const przMatch = trimmed.match(/firstPrzwnerCo:\s*(\d+)/);
    const sellMatch = trimmed.match(/totSellamnt:\s*(\d+)/);

    if (drwNoMatch && numbersMatch && bnusMatch) {
      const numbers = numbersMatch[1].split(',').map((s) => Number(s.trim()));
      draws.push({
        drwNo: Number(drwNoMatch[1]),
        drwNoDate: dateMatch ? dateMatch[1] : '',
        numbers,
        bnusNo: Number(bnusMatch[1]),
        firstWinamnt: winMatch ? Number(winMatch[1]) : 0,
        firstPrzwnerCo: przMatch ? Number(przMatch[1]) : 0,
        totSellamnt: sellMatch ? Number(sellMatch[1]) : 0,
      });
    }
  }

  // 최신순 정렬 (drwNo 내림차순)
  draws.sort((a, b) => b.drwNo - a.drwNo);
  return draws;
}

// 2. 수리통계 가중치 엔진 (Pure Functions)
function buildMarkovMatrix(draws) {
  const matrix = Array.from({ length: 45 }, () => Array(45).fill(0));
  for (let t = draws.length - 1; t > 0; t--) {
    const prev = draws[t].numbers;
    const next = draws[t - 1].numbers;
    for (const p of prev) {
      for (const n of next) {
        matrix[p - 1][n - 1]++;
      }
    }
  }
  return matrix;
}

function buildCoOccurrenceMatrix(draws) {
  const matrix = Array.from({ length: 45 }, () => Array(45).fill(0));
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

function calculateZScoresAndHazard(draws, windowSize = 30) {
  const sample = draws.slice(0, Math.min(windowSize, draws.length));
  const n = sample.length;
  const p = 6 / 45;
  const mean = n * p;
  const std = Math.sqrt(n * p * (1 - p));

  const counts = Array(45).fill(0);
  sample.forEach((draw) => {
    draw.numbers.forEach((num) => {
      counts[num - 1]++;
    });
  });

  const zScores = counts.map((c) => (std > 0 ? (c - mean) / std : 0));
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

function computeNumberWeights(draws, weights) {
  if (draws.length === 0) return Array(45).fill(1 / 45);

  const { zScores, coldStreaks } = calculateZScoresAndHazard(draws, 30);
  const lambda = 6 / 45;

  const latestDraw = draws[0];
  const markovMatrix = buildMarkovMatrix(draws);
  const markovScores = Array(45).fill(0);
  for (const prev of latestDraw.numbers) {
    const row = markovMatrix[prev - 1];
    for (let j = 0; j < 45; j++) {
      markovScores[j] += row[j];
    }
  }
  const maxMarkov = Math.max(...markovScores, 1);
  const markovNorm = markovScores.map((s) => s / maxMarkov);

  const coOccurMatrix = buildCoOccurrenceMatrix(draws);
  const coOccurScores = Array(45).fill(0);
  const recent10 = draws.slice(0, 10);
  recent10.forEach((d) => {
    d.numbers.forEach((num) => {
      const row = coOccurMatrix[num - 1];
      for (let j = 0; j < 45; j++) {
        coOccurScores[j] += row[j];
      }
    });
  });
  const maxCoOccur = Math.max(...coOccurScores, 1);
  const coOccurNorm = coOccurScores.map((s) => s / maxCoOccur);

  const evFactors = Array(45).fill(1);
  for (let i = 0; i < 45; i++) {
    evFactors[i] = i + 1 >= 32 ? 1.45 : 0.85;
  }

  const rawWeights = Array(45).fill(1.0);
  for (let i = 0; i < 45; i++) {
    let w = 1.0;
    const hc = weights.hotColdBalance;
    if (hc > 0) {
      w += hc * Math.max(0, zScores[i]) * 0.4;
    } else if (hc < 0) {
      const hazard = 1 - Math.exp(-lambda * coldStreaks[i]);
      w += Math.abs(hc) * hazard * 0.6;
    }

    if (weights.markovTransition > 0) {
      w += weights.markovTransition * markovNorm[i] * 0.5;
    }
    if (weights.coOccurrenceGraph > 0) {
      w += weights.coOccurrenceGraph * coOccurNorm[i] * 0.5;
    }
    if (weights.evOptimization > 0) {
      w += (evFactors[i] - 1.0) * weights.evOptimization;
    }
    rawWeights[i] = Math.max(0.01, w);
  }

  const sum = rawWeights.reduce((a, b) => a + b, 0);
  return rawWeights.map((w) => w / sum);
}

// 3. 비트마스킹 채점 유틸리티
function combinationToBitmask(numbers) {
  let mask = 0n;
  for (const n of numbers) {
    mask |= 1n << BigInt(n);
  }
  return mask;
}

function popcount(n) {
  let count = 0;
  let temp = n;
  while (temp > 0n) {
    temp &= temp - 1n;
    count++;
  }
  return count;
}

// 4. 가중치 기반 단일 조합 샘플링
function sampleWeightedCombination(weights) {
  const poolNumbers = Array.from({ length: 45 }, (_, i) => i + 1);
  const poolWeights = [...weights];
  const chosen = [];

  while (chosen.length < 6) {
    let totalWeight = poolWeights.reduce((a, b) => a + b, 0);
    const r = Math.random() * totalWeight;
    let cum = 0;
    let idx = 0;
    for (let i = 0; i < poolWeights.length; i++) {
      cum += poolWeights[i];
      if (r <= cum) {
        idx = i;
        break;
      }
    }
    chosen.push(poolNumbers[idx]);
    poolNumbers.splice(idx, 1);
    poolWeights.splice(idx, 1);
  }
  chosen.sort((a, b) => a - b);
  return chosen;
}

// 5. 산술 복잡도 및 엔트로피 필터
function checkCombinationFilters(numbers, minAc = 7, minEntropy = 1.5) {
  const sum = numbers.reduce((a, b) => a + b, 0);
  if (sum < 100 || sum > 175) return false;

  const diffSet = new Set();
  for (let i = 0; i < 6; i++) {
    for (let j = i + 1; j < 6; j++) {
      diffSet.add(Math.abs(numbers[i] - numbers[j]));
    }
  }
  const ac = Math.max(0, diffSet.size - 5);
  if (ac < minAc) return false;

  const buckets = [0, 0, 0, 0, 0];
  for (const n of numbers) {
    if (n <= 10) buckets[0]++;
    else if (n <= 20) buckets[1]++;
    else if (n <= 30) buckets[2]++;
    else if (n <= 40) buckets[3]++;
    else buckets[4]++;
  }
  let entropy = 0;
  for (const c of buckets) {
    if (c > 0) {
      const p = c / 6;
      entropy -= p * Math.log2(p);
    }
  }
  if (entropy < minEntropy) return false;

  return true;
}

// 6. 벤치마크할 가중치 모델 후보 세트
const CANDIDATE_CONFIGS = [
  {
    id: 'baseline_uniform',
    name: '기준선 (순수 균등 확률)',
    weights: { hotColdBalance: 0.0, markovTransition: 0.0, coOccurrenceGraph: 0.0, evOptimization: 0.0 },
  },
  {
    id: 'pure_zscore_momentum',
    name: '핫넘버 모멘텀 (Z-Score +1.0)',
    weights: { hotColdBalance: 1.0, markovTransition: 0.0, coOccurrenceGraph: 0.0, evOptimization: 0.0 },
  },
  {
    id: 'pure_zscore_reversion',
    name: '장기미출현 회귀 (Z-Score -1.0)',
    weights: { hotColdBalance: -1.0, markovTransition: 0.0, coOccurrenceGraph: 0.0, evOptimization: 0.0 },
  },
  {
    id: 'pure_markov',
    name: '마르코프 전이 체인 (Markov 1.0)',
    weights: { hotColdBalance: 0.0, markovTransition: 1.0, coOccurrenceGraph: 0.0, evOptimization: 0.0 },
  },
  {
    id: 'pure_cooccur',
    name: '동반출현 네트워크 (Co-Occur 1.0)',
    weights: { hotColdBalance: 0.0, markovTransition: 0.0, coOccurrenceGraph: 1.0, evOptimization: 0.0 },
  },
  {
    id: 'pure_ev',
    name: '고번호 EV 독식 (EV 1.0)',
    weights: { hotColdBalance: 0.0, markovTransition: 0.0, coOccurrenceGraph: 0.0, evOptimization: 1.0 },
  },
  {
    id: 'hybrid_markov_momentum',
    name: '모멘텀 + 마르코프 결합',
    weights: { hotColdBalance: 0.6, markovTransition: 0.8, coOccurrenceGraph: 0.3, evOptimization: 0.2 },
  },
  {
    id: 'hybrid_reversion_network',
    name: '평균회귀 + 동반출현 결합',
    weights: { hotColdBalance: -0.6, markovTransition: 0.2, coOccurrenceGraph: 0.8, evOptimization: 0.3 },
  },
  {
    id: 'hybrid_balanced',
    name: '전략 밸런스형 하이브리드',
    weights: { hotColdBalance: 0.1, markovTransition: 0.5, coOccurrenceGraph: 0.5, evOptimization: 0.5 },
  },
  {
    id: 'optimal_quant_search_1',
    name: '다변량 퀀트 최적화 A (Markov 0.7 + CoOccur 0.5 + Reversion -0.3)',
    weights: { hotColdBalance: -0.3, markovTransition: 0.7, coOccurrenceGraph: 0.5, evOptimization: 0.4 },
  },
  {
    id: 'optimal_quant_search_2',
    name: '다변량 퀀트 최적화 B (Markov 0.9 + Momentum 0.4 + CoOccur 0.4)',
    weights: { hotColdBalance: 0.4, markovTransition: 0.9, coOccurrenceGraph: 0.4, evOptimization: 0.3 },
  },
  {
    id: 'optimal_quant_search_3',
    name: '다변량 퀀트 최적화 C (Markov 0.8 + Reversion -0.5 + EV 0.6)',
    weights: { hotColdBalance: -0.5, markovTransition: 0.8, coOccurrenceGraph: 0.3, evOptimization: 0.6 },
  },
];

/**
 * 7. 메인 백테스팅 루프 (최근 50회차 Walk-Forward 평가)
 */
async function runBacktest() {
  console.log('🔬 [StatLotto] 최근 50회차 가중치 조합 Walk-Forward 백테스팅을 시작합니다...\n');

  const allDraws = loadHistoricalDraws();
  const TEST_DRAW_COUNT = 50;

  if (allDraws.length < TEST_DRAW_COUNT + 100) {
    throw new Error('백테스팅을 위한 데이터가 충분하지 않습니다.');
  }

  // 최근 50개 회차 추출 (예: 1197회 ~ 1246회)
  // allDraws는 최신순(내림차순) 정렬되어 있음: index 0: 최신(1246), index 49: (1197)
  const testDraws = allDraws.slice(0, TEST_DRAW_COUNT).reverse(); // 시간순 정렬
  const oldestTest = testDraws[0];
  const latestTest = testDraws[testDraws.length - 1];

  console.log(`📅 [백테스팅 대상 기간] ${oldestTest.drwNo}회차(${oldestTest.drwNoDate}) ~ ${latestTest.drwNo}회차(${latestTest.drwNoDate}) (총 ${TEST_DRAW_COUNT}회)`);
  console.log(`📊 [평가 모델 수] ${CANDIDATE_CONFIGS.length}개 가중치 조합\n`);

  const results = [];

  for (const config of CANDIDATE_CONFIGS) {
    let totalTop10Hits = 0;
    let totalTop15Hits = 0;
    let rank1Count = 0;
    let rank2Count = 0;
    let rank3Count = 0;
    let rank4Count = 0;
    let rank5Count = 0;
    let totalScore = 0; // 가중 적중 배점

    // 50개 회차에 대해 순회 (미래 데이터 누수 없는 Walk-Forward 평가)
    for (let i = 0; i < testDraws.length; i++) {
      const targetDraw = testDraws[i];
      const targetNo = targetDraw.drwNo;

      // targetDraw 직전까지의 과거 회차만 훈련 세트로 사용
      const pastDraws = allDraws.filter((d) => d.drwNo < targetNo);

      // 모델 가중치 계산
      const weights = computeNumberWeights(pastDraws, config.weights);

      // 1) Top-N 번호 적중률 평가
      const indexedWeights = weights.map((w, idx) => ({ num: idx + 1, weight: w }));
      indexedWeights.sort((a, b) => b.weight - a.weight);

      const top10 = new Set(indexedWeights.slice(0, 10).map((x) => x.num));
      const top15 = new Set(indexedWeights.slice(0, 15).map((x) => x.num));

      const hits10 = targetDraw.numbers.filter((n) => top10.has(n)).length;
      const hits15 = targetDraw.numbers.filter((n) => top15.has(n)).length;

      totalTop10Hits += hits10;
      totalTop15Hits += hits15;

      // 2) 5게임 시뮬레이션 조합 추출 및 당첨 백테스트
      const targetMask = combinationToBitmask(targetDraw.numbers);
      const bonusMask = 1n << BigInt(targetDraw.bnusNo);

      // 필터를 통과하는 5게임 추출
      const games = [];
      let attempts = 0;
      while (games.length < 5 && attempts < 2000) {
        attempts++;
        const comb = sampleWeightedCombination(weights);
        if (checkCombinationFilters(comb)) {
          games.push(comb);
        }
      }

      for (const game of games) {
        const gameMask = combinationToBitmask(game);
        const match = popcount(gameMask & targetMask);
        const hasBonus = (gameMask & bonusMask) !== 0n;

        if (match === 6) {
          rank1Count++;
          totalScore += 100000;
        } else if (match === 5 && hasBonus) {
          rank2Count++;
          totalScore += 5000;
        } else if (match === 5) {
          rank3Count++;
          totalScore += 1500;
        } else if (match === 4) {
          rank4Count++;
          totalScore += 50;
        } else if (match === 3) {
          rank5Count++;
          totalScore += 5;
        }
      }
    }

    const avgTop10Hits = Number((totalTop10Hits / TEST_DRAW_COUNT).toFixed(3));
    const avgTop15Hits = Number((totalTop15Hits / TEST_DRAW_COUNT).toFixed(3));
    const hitRateTop10Pct = Number(((totalTop10Hits / (TEST_DRAW_COUNT * 6)) * 100).toFixed(1));
    const hitRateTop15Pct = Number(((totalTop15Hits / (TEST_DRAW_COUNT * 6)) * 100).toFixed(1));

    results.push({
      ...config,
      totalTop10Hits,
      avgTop10Hits,
      hitRateTop10Pct,
      totalTop15Hits,
      avgTop15Hits,
      hitRateTop15Pct,
      rank1Count,
      rank2Count,
      rank3Count,
      rank4Count,
      rank5Count,
      totalPrizesCount: rank1Count + rank2Count + rank3Count + rank4Count + rank5Count,
      totalScore,
    });
  }

  // Top 10 적중률 및 종합 당첨 점수 기준으로 정렬
  results.sort((a, b) => {
    if (b.avgTop10Hits !== a.avgTop10Hits) {
      return b.avgTop10Hits - a.avgTop10Hits;
    }
    return b.totalScore - a.totalScore;
  });

  // 콘솔 리포트 출력
  console.log('='.repeat(96));
  console.log('🏆 [최근 50회차 백테스팅 시뮬레이션 결과 랭킹]');
  console.log('='.repeat(96));
  console.log(
    '순위 | 모델명'.padEnd(35) +
    '| Top10 평균적중 | Top15 평균적중 | 4등 | 5등 | 총 당첨수 | 성과 점수'
  );
  console.log('-'.repeat(96));

  results.forEach((res, rank) => {
    const rankStr = `${rank + 1}위`.padStart(3);
    const nameStr = res.name.padEnd(28);
    const top10Str = `${res.avgTop10Hits}개 (${res.hitRateTop10Pct}%)`.padStart(15);
    const top15Str = `${res.avgTop15Hits}개 (${res.hitRateTop15Pct}%)`.padStart(15);
    const r4Str = `${res.rank4Count}회`.padStart(5);
    const r5Str = `${res.rank5Count}회`.padStart(5);
    const totalPStr = `${res.totalPrizesCount}회`.padStart(8);
    const scoreStr = `${res.totalScore}점`.padStart(8);

    console.log(`${rankStr} | ${nameStr} | ${top10Str} | ${top15Str} | ${r4Str} | ${r5Str} | ${totalPStr} | ${scoreStr}`);
  });
  console.log('='.repeat(96));

  const best = results[0];
  const baseline = results.find((r) => r.id === 'baseline_uniform');

  console.log(`\n🥇 [최고 성과 가중치 조합]`);
  console.log(`   - 모델명: ${best.name}`);
  console.log(`   - 세부 가중치: ${JSON.stringify(best.weights, null, 2)}`);
  console.log(`   - Top 10 번호 당첨 적중률: 회차당 평균 ${best.avgTop10Hits}개 (이론적 기준선 대비 +${((best.avgTop10Hits / (baseline ? baseline.avgTop10Hits : 1.33) - 1) * 100).toFixed(1)}% 알파)`);
  console.log(`   - Top 15 번호 당첨 적중률: 회차당 평균 ${best.avgTop15Hits}개`);
  console.log(`   - 5게임 시뮬레이션 당첨 실적: 4등 ${best.rank4Count}회, 5등 ${best.rank5Count}회 (총 ${best.totalPrizesCount}회 적중)`);

  // 최적화 가중치 JSON 파일로 저장
  const outputPath = path.join(ROOT_DIR, 'src/data/backtestOptimizedWeights.json');
  const outputData = {
    evaluatedAt: new Date().toISOString(),
    testedPeriod: `${oldestTest.drwNo}회차 ~ ${latestTest.drwNo}회차 (50회)`,
    bestConfig: best,
    rankings: results,
  };
  fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2), 'utf8');
  console.log(`\n💾 [반영 완료] 백테스트 결과가 ${outputPath} 에 저장되었습니다.`);

  return outputData;
}

runBacktest().catch((err) => {
  console.error('백테스트 실행 실패:', err);
  process.exit(1);
});
