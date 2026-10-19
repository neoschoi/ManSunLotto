#!/usr/bin/env node
/**
 * 동행복권 1회 ~ 최신 회차 전체 당첨번호 고속 수집기
 * 실행: node fetch-all-draws.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const API_URL = 'https://www.dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=';
const OUTPUT_PATH = path.join(process.cwd(), 'src/data/historicalDraws.ts');
const BATCH_SIZE = 25; // 동시 요청 개수 (차단 방지 및 속도 최적화)

// 단일 회차 데이터 페칭 (재시도 로직 포함)
async function fetchDraw(drwNo, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${API_URL}${drwNo}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const data = await res.json();
      if (data && data.returnValue === 'success') {
        const numbers = [
          data.drwtNo1, data.drwtNo2, data.drwtNo3,
          data.drwtNo4, data.drwtNo5, data.drwtNo6
        ].sort((a, b) => a - b);

        return {
          drwNo: data.drwNo,
          drwNoDate: data.drwNoDate,
          numbers,
          bnusNo: data.bnusNo,
          firstWinamnt: data.firstWinamnt,
          firstPrzwnerCo: data.firstPrzwnerCo,
          totSellamnt: data.totSellamnt,
        };
      }
      return null; // 아직 추첨되지 않은 미래 회차
    } catch (err) {
      if (attempt === retries) return null;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
  return null;
}

// 1회차 기준일(2002-12-07)을 바탕으로 현재 최신 회차 번호 탐색
async function findLatestDrawNo() {
  const firstDrawDate = new Date('2002-12-07T20:45:00+09:00');
  const now = new Date();
  let estimated = Math.floor((now - firstDrawDate) / (7 * 24 * 60 * 60 * 1000)) + 1;

  while (estimated > 1000) {
    const check = await fetchDraw(estimated);
    if (check) {
      const nextCheck = await fetchDraw(estimated + 1);
      if (!nextCheck) return estimated;
      estimated++;
    } else {
      estimated--;
    }
  }
  return 1200;
}

async function main() {
  console.log('🔍 동행복권 최신 회차 번호를 확인하는 중...');
  const latestNo = await findLatestDrawNo();
  console.log(`✅ 최신 회차 확인 완료: 제 ${latestNo}회\n`);
  console.log(`🚀 1회 ~ ${latestNo}회 전체 당첨 데이터를 병렬 수집합니다...`);

  const allDraws = [];

  for (let start = 1; start <= latestNo; start += BATCH_SIZE) {
    const end = Math.min(start + BATCH_SIZE - 1, latestNo);
    const promises = [];
    for (let i = start; i <= end; i++) {
      promises.push(fetchDraw(i));
    }

    const results = await Promise.all(promises);
    for (const item of results) {
      if (item) allDraws.push(item);
    }

    const percent = Math.round((end / latestNo) * 100);
    process.stdout.write(`\r⏳ 진행률: ${percent}% (${allDraws.length}/${latestNo}회 수집 완료)`);
  }

  // 최신 회차가 맨 위로 오도록 내림차순 정렬
  allDraws.sort((a, b) => b.drwNo - a.drwNo);

  const fileContent = `// src/data/historicalDraws.ts
// [자동 생성됨] 동행복권 1회 ~ ${latestNo}회 실제 당첨 데이터 (${allDraws.length}개 회차)
import { LottoDraw } from '../types/lotto';

export const HISTORICAL_DRAWS: LottoDraw[] = ${JSON.stringify(allDraws, null, 2)};

export function getLatestDraw(): LottoDraw {
  return HISTORICAL_DRAWS[0];
}
`;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, fileContent, 'utf8');

  console.log(`\n\n🎉 수집 완료! 총 ${allDraws.length}개 회차의 실제 데이터가 아래 파일에 저장되었습니다:`);
  console.log(`👉 ${OUTPUT_PATH}\n`);
}

main();