#!/usr/bin/env node
/**
 * StatLotto - 동행복권 역대 전체 당첨번호 자동 크롤러 및 파일 생성기
 * 실행: node scripts/crawl-historical-draws.mjs 또는 npm run crawl:draws
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TARGET_FILE = path.join(ROOT_DIR, 'src/data/historicalDraws.ts');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://www.dhlottery.co.kr/lt645/result',
  Accept: 'application/json, text/javascript, */*; q=0.01',
  'X-Requested-With': 'XMLHttpRequest',
};

/**
 * 날짜 문자열 YYYYMMDD -> YYYY-MM-DD 포맷팅
 */
function formatDate(ymd) {
  if (!ymd || typeof ymd !== 'string') return '';
  const clean = ymd.replace(/[^0-9]/g, '');
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  }
  return ymd;
}

/**
 * 1. 동행복권 전회차 일괄 조회 API 호출 (최신 엔드포인트)
 */
async function fetchAllDrawsBatch() {
  const url = `https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=all&_=${Date.now()}`;
  console.log(`🌐 [동행복권 API] 전회차 데이터 일괄 요청 중...\n   URL: ${url}`);

  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  const rawList = json?.data?.list;

  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error('응답 데이터에 회차 목록(data.list)이 비어있습니다.');
  }

  const parsedList = rawList.map((item) => {
    const numbers = [
      Number(item.tm1WnNo),
      Number(item.tm2WnNo),
      Number(item.tm3WnNo),
      Number(item.tm4WnNo),
      Number(item.tm5WnNo),
      Number(item.tm6WnNo),
    ].sort((a, b) => a - b);

    return {
      drwNo: Number(item.ltEpsd),
      drwNoDate: formatDate(item.ltRflYmd),
      numbers,
      bnusNo: Number(item.bnsWnNo),
      firstWinamnt: Number(item.rnk1WnAmt || 0),
      firstPrzwnerCo: Number(item.rnk1WnNope || 0),
      totSellamnt: Number(item.wholEpsdSumNtslAmt || item.wholPrchAmt || item.rnk1SumWnAmt || 0),
      secondWinamnt: Number(item.rnk2WnAmt || 0),
      secondPrzwnerCo: Number(item.rnk2WnNope || 0),
      firstAutoCount: Number(item.winType1 || 0),
      firstManualCount: Number(item.winType2 || 0),
      firstSemiAutoCount: Number(item.winType3 || 0),
    };
  });

  return parsedList;
}

/**
 * 2. 개별 회차 순회 폴백 크롤러 (배치 API 실패 시 대비)
 */
async function fetchDrawsSequentiallyFallback() {
  console.log('⚠️ [폴백 모드] 개별 회차 순차 크롤링을 시작합니다...');
  const draws = [];
  let drwNo = 1;
  let consecutiveFails = 0;

  while (consecutiveFails < 3) {
    try {
      const url = `https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=${drwNo}&_=${Date.now()}`;
      const res = await fetch(url, { headers: HEADERS });
      const json = await res.json();
      const item = json?.data?.list?.[0];

      if (item && item.ltEpsd) {
        const numbers = [
          Number(item.tm1WnNo),
          Number(item.tm2WnNo),
          Number(item.tm3WnNo),
          Number(item.tm4WnNo),
          Number(item.tm5WnNo),
          Number(item.tm6WnNo),
        ].sort((a, b) => a - b);

        draws.push({
          drwNo: Number(item.ltEpsd),
          drwNoDate: formatDate(item.ltRflYmd),
          numbers,
          bnusNo: Number(item.bnsWnNo),
          firstWinamnt: Number(item.rnk1WnAmt || 0),
          firstPrzwnerCo: Number(item.rnk1WnNope || 0),
          totSellamnt: Number(item.wholEpsdSumNtslAmt || item.wholPrchAmt || 0),
          secondWinamnt: Number(item.rnk2WnAmt || 0),
          secondPrzwnerCo: Number(item.rnk2WnNope || 0),
          firstAutoCount: Number(item.winType1 || 0),
          firstManualCount: Number(item.winType2 || 0),
          firstSemiAutoCount: Number(item.winType3 || 0),
        });

        consecutiveFails = 0;
        if (drwNo % 50 === 0) {
          console.log(`   [진행률] ${drwNo}회차 수집 완료...`);
        }
      } else {
        consecutiveFails++;
      }
    } catch {
      consecutiveFails++;
    }
    drwNo++;
  }

  return draws;
}

/**
 * 3. TypeScript 파일 포맷팅 및 디스크 기록
 */
function generateHistoricalDrawsTs(draws) {
  // 최신 회차가 배열 앞(인덱스 0)에 오도록 내림차순 정렬
  draws.sort((a, b) => b.drwNo - a.drwNo);

  const formattedItems = draws.map((d) => {
    return `  { drwNo: ${d.drwNo}, drwNoDate: '${d.drwNoDate}', numbers: [${d.numbers.join(', ')}], bnusNo: ${d.bnusNo}, firstWinamnt: ${d.firstWinamnt}, firstPrzwnerCo: ${d.firstPrzwnerCo}, totSellamnt: ${d.totSellamnt}, secondWinamnt: ${d.secondWinamnt || 0}, secondPrzwnerCo: ${d.secondPrzwnerCo || 0}, firstAutoCount: ${d.firstAutoCount || 0}, firstManualCount: ${d.firstManualCount || 0}, firstSemiAutoCount: ${d.firstSemiAutoCount || 0} },`;
  });

  const latest = draws[0];
  const oldest = draws[draws.length - 1];

  const content = `// src/data/historicalDraws.ts
// [Agent-Data-Infra] 동행복권 공식 1회차(${oldest.drwNo}회)부터 최신 ${latest.drwNo}회차(${latest.drwNoDate})까지의 실제 전회차 당첨 데이터
// 자동 생성 일시: ${new Date().toISOString()}
// 총 누적 회차: ${draws.length}회차

import { LottoDraw, LottoCombination, LottoNumber } from '@/types/lotto';

/**
 * 동행복권 1회차부터 최신 ${latest.drwNo}회차까지의 실제 당첨 데이터셋 (내림차순 정렬)
 */
export const HISTORICAL_DRAWS: LottoDraw[] = [
${formattedItems.join('\n')}
];

/**
 * 동행복권 API JSON 응답을 LottoDraw 객체로 변환하는 파서
 */
export function parseLottoApiResponse(data: any): LottoDraw | null {
  if (!data || data.returnValue !== 'success') return null;

  const numbers: LottoCombination = [
    data.drwtNo1,
    data.drwtNo2,
    data.drwtNo3,
    data.drwtNo4,
    data.drwtNo5,
    data.drwtNo6,
  ].sort((a, b) => a - b) as LottoCombination;

  return {
    drwNo: data.drwNo,
    drwNoDate: data.drwNoDate,
    numbers,
    bnusNo: data.bnusNo as LottoNumber,
    firstWinamnt: data.firstWinamnt || 0,
    firstPrzwnerCo: data.firstPrzwnerCo || 0,
    totSellamnt: data.totSellamnt,
  };
}

/**
 * 오프라인 상태에서도 안전하게 최신 회차 데이터를 가져오는 헬퍼
 */
export function getLatestDraw(): LottoDraw {
  return HISTORICAL_DRAWS[0];
}

/**
 * 특정 회차 번호로 회차 정보 조회
 */
export function getDrawByNo(drwNo: number): LottoDraw | undefined {
  return HISTORICAL_DRAWS.find((d) => d.drwNo === drwNo);
}
`;

  return content;
}

/**
 * 메인 실행 함수
 */
async function main() {
  console.log('🚀 [StatLotto] 동행복권 전체 역대 당첨번호 크롤링을 시작합니다...\n');

  let draws = [];
  try {
    draws = await fetchAllDrawsBatch();
    console.log(`✅ [성공] 총 ${draws.length}개 회차 데이터를 일괄 성공적으로 가져왔습니다.`);
  } catch (err) {
    console.warn(`⚠️ [경고] 일괄 요청 실패 (${err.message}). 폴백 방식으로 전환합니다.`);
    draws = await fetchDrawsSequentiallyFallback();
  }

  if (draws.length === 0) {
    console.error('❌ [오류] 당첨 데이터를 가져오지 못했습니다. 네트워크 상태를 확인하세요.');
    process.exit(1);
  }

  console.log('\n📝 [파일 생성] src/data/historicalDraws.ts 파일로 변환 중...');
  const tsContent = generateHistoricalDrawsTs(draws);

  // 대상 디렉토리 보장
  fs.mkdirSync(path.dirname(TARGET_FILE), { recursive: true });
  fs.writeFileSync(TARGET_FILE, tsContent, 'utf8');

  const latest = draws[0];
  const oldest = draws[draws.length - 1];

  console.log(`\n🎉 [완료] 파일 저장 완료: ${TARGET_FILE}`);
  console.log(`   - 수집된 회차: ${oldest.drwNo}회 (${oldest.drwNoDate}) ~ ${latest.drwNo}회 (${latest.drwNoDate})`);
  console.log(`   - 총 누적 회차 수: ${draws.length}회차`);
  console.log(`   - 최신 1등 당첨번호: [${latest.numbers.join(', ')}] + 보너스 ${latest.bnusNo}`);
  console.log(`   - 최신 1인당 당첨금: ${(latest.firstWinamnt / 100000000).toFixed(2)}억 원 (${latest.firstPrzwnerCo}명)`);

  // 최근 10회차 1등/2등 배출 판매점 시드 데이터 수집
  const STORES_FILE = path.join(ROOT_DIR, 'src/data/recentWinningStores.json');
  console.log('\n🏪 [판매점 수집] 최근 10회차 1등/2등 배출 판매점 데이터를 수집합니다...');
  const storeMap = {};
  const recentDrawNos = draws.slice(0, 10).map((d) => d.drwNo);

  for (const drwNo of recentDrawNos) {
    try {
      const storeUrl = `https://www.dhlottery.co.kr/wnprchsplcsrch/selectLtWnShp.do?srchWnShpRnk=all&srchLtEpsd=${drwNo}&srchShpLctn=&pageNum=1&recordCountPerPage=500`;
      const res = await fetch(storeUrl, {
        headers: {
          ...HEADERS,
          Referer: 'https://www.dhlottery.co.kr/wnprchsplcsrch/home',
        },
      });
      if (!res.ok) continue;
      const json = await res.json();
      const list = json?.data?.list;
      if (Array.isArray(list)) {
        storeMap[String(drwNo)] = list
          .filter((s) => s.wnShpRnk === 1 || s.wnShpRnk === 2)
          .map((s) => ({
            draw: Number(s.draw || drwNo),
            rank: s.wnShpRnk === 1 ? 1 : 2,
            storeName: s.shpNm || s.tradNm || '알 수 없음',
            address: s.shpAddr || s.befAddr || s.rdnm || '',
            region: s.region || '',
            purchaseType: s.atmtPsvYnTxt || (s.atmtPsvYn === 'Q' ? '자동' : s.atmtPsvYn === 'M' ? '수동' : '반자동'),
            phone: s.shpTelno || null,
            lat: s.shpLat ? Number(s.shpLat) : null,
            lng: s.shpLot ? Number(s.shpLot) : null,
            storeId: s.ltShpId ? String(s.ltShpId) : undefined,
          }))
          .sort((a, b) => a.rank - b.rank);
        console.log(`   ✅ ${drwNo}회: 1·2등 배출점 ${storeMap[String(drwNo)].length}곳 수집`);
      }
    } catch (err) {
      console.warn(`   ⚠️ ${drwNo}회 판매점 수집 스킵:`, err.message);
    }
  }

  fs.writeFileSync(STORES_FILE, JSON.stringify(storeMap, null, 2), 'utf8');
  console.log(`🎉 [완료] 최근 10회차 1·2등 판매점 저장 완료: ${STORES_FILE}`);
}

main().catch((err) => {
  console.error('치명적 오류 발생:', err);
  process.exit(1);
});
