// src/lib/sync/drawSync.ts
// [ManSunLotto v3.0] 동행복권 최신 회차 & 1·2등 배출 판매점 실시간 자동 동기화 모듈 (Web + Capacitor 호환)

import { LottoCombination, LottoDraw, LottoNumber, WinningStore } from '@/types/lotto';
import { parseLottoApiResponse } from '@/data/historicalDraws';

// 2026년 리뉴얼 동행복권 공식 JSON 엔드포인트
const NEW_DRAW_API_BASE = 'https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=';
const NEW_STORE_API_BASE =
  'https://www.dhlottery.co.kr/wnprchsplcsrch/selectLtWnShp.do?srchWnShpRnk=all&srchShpLctn=&pageNum=1&recordCountPerPage=500&srchLtEpsd=';

// 1회차 추첨 일시 (2002-12-07 20:45 KST)
const FIRST_DRAW_EPOCH_MS = Date.parse('2002-12-07T20:45:00+09:00');
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * 현재 시각 기준 예상 최신 동행복권 회차 번호 산출
 */
export function estimateExpectedLatestDrwNo(nowMs: number = Date.now()): number {
  const diff = nowMs - FIRST_DRAW_EPOCH_MS;
  if (diff < 0) return 1;
  return Math.floor(diff / WEEK_MS) + 1;
}

function formatYmd(ymd: unknown): string {
  if (!ymd || typeof ymd !== 'string') return '';
  const clean = ymd.replace(/[^0-9]/g, '');
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  }
  return ymd;
}

/**
 * 리뉴얼 동행복권 API 응답(selectPstLt645Info.do) 항목을 LottoDraw로 변환
 */
export function parseNewDrawItem(item: any): LottoDraw | null {
  if (!item || !item.ltEpsd) return null;
  const nums = [
    Number(item.tm1WnNo),
    Number(item.tm2WnNo),
    Number(item.tm3WnNo),
    Number(item.tm4WnNo),
    Number(item.tm5WnNo),
    Number(item.tm6WnNo),
  ]
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 45)
    .sort((a, b) => a - b);

  if (nums.length !== 6) return null;

  return {
    drwNo: Number(item.ltEpsd),
    drwNoDate: formatYmd(item.ltRflYmd),
    numbers: nums as LottoCombination,
    bnusNo: Number(item.bnsWnNo) as LottoNumber,
    firstWinamnt: Number(item.rnk1WnAmt || 0),
    firstPrzwnerCo: Number(item.rnk1WnNope || 0),
    totSellamnt: Number(item.wholEpsdSumNtslAmt || item.wholPrchAmt || item.rnk1SumWnAmt || 0),
    secondWinamnt: Number(item.rnk2WnAmt || 0),
    secondPrzwnerCo: Number(item.rnk2WnNope || 0),
    firstAutoCount: Number(item.winType1 || 0),
    firstManualCount: Number(item.winType2 || 0),
    firstSemiAutoCount: Number(item.winType3 || 0),
  };
}

/**
 * 타임아웃이 적용된 JSON fetch 헬퍼
 */
async function fetchJsonWithTimeout(url: string, timeoutMs = 6500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json, text/plain, */*' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * CORS 프록시 폴백 목록 구성 (Web + Capacitor 양쪽 호환)
 */
function buildFetchCandidates(targetUrl: string): string[] {
  return [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
    targetUrl,
  ];
}

/**
 * 단일 회차 당첨번호 조회 (신규 동행복권 공식 API 사용)
 */
export async function fetchSingleDraw(drwNo: number): Promise<LottoDraw | null> {
  const targetUrl = `${NEW_DRAW_API_BASE}${drwNo}`;
  const candidates = buildFetchCandidates(targetUrl);

  for (const url of candidates) {
    try {
      const json = await fetchJsonWithTimeout(url, 6000);
      const list = json?.data?.list;
      if (Array.isArray(list)) {
        if (list.length === 0) return null; // 아직 추첨 전 회차
        const parsed = parseNewDrawItem(list[0]);
        if (parsed && parsed.drwNo === drwNo) return parsed;
      }
      // 구 포맷 호환
      const legacy = parseLottoApiResponse(json?.draw ? json.draw : json);
      if (legacy && legacy.drwNo === drwNo) return legacy;
    } catch {
      // 다음 엔드포인트 시도
    }
  }

  return null;
}

/**
 * 특정 회차의 1등 / 2등 당첨 배출 판매점 실시간 조회
 */
export async function fetchWinningStoresByDraw(drwNo: number): Promise<WinningStore[]> {
  const targetUrl = `${NEW_STORE_API_BASE}${drwNo}`;
  const candidates = buildFetchCandidates(targetUrl);

  for (const url of candidates) {
    try {
      const json = await fetchJsonWithTimeout(url, 7000);
      const list = json?.data?.list;
      if (Array.isArray(list)) {
        return list
          .filter((s: any) => s.wnShpRnk === 1 || s.wnShpRnk === 2)
          .map(
            (s: any): WinningStore => ({
              draw: Number(s.draw || drwNo),
              rank: s.wnShpRnk === 1 ? 1 : 2,
              storeName: String(s.shpNm || s.tradNm || '판매점 정보 없음'),
              address: String(s.shpAddr || s.befAddr || s.rdnm || ''),
              region: String(s.region || ''),
              purchaseType: String(
                s.atmtPsvYnTxt ||
                  (s.atmtPsvYn === 'Q' ? '자동' : s.atmtPsvYn === 'M' ? '수동' : '반자동')
              ),
              phone: s.shpTelno ? String(s.shpTelno) : null,
              lat: s.shpLat ? Number(s.shpLat) : null,
              lng: s.shpLot ? Number(s.shpLot) : null,
              storeId: s.ltShpId ? String(s.ltShpId) : undefined,
            })
          )
          .sort((a, b) => a.rank - b.rank);
      }
    } catch {
      // 다음 엔드포인트 시도
    }
  }

  throw new Error(`${drwNo}회차 1·2등 당첨 판매점 정보를 불러오지 못했습니다.`);
}

/**
 * 번들 데이터와 동기화된 회차 데이터를 중복 없이 최신순으로 병합
 */
export function mergeDraws(bundledDraws: LottoDraw[], syncedDraws: LottoDraw[]): LottoDraw[] {
  if (!syncedDraws || syncedDraws.length === 0) return bundledDraws;
  const map = new Map<number, LottoDraw>();
  for (const d of bundledDraws) {
    map.set(d.drwNo, d);
  }
  for (const d of syncedDraws) {
    map.set(d.drwNo, d);
  }
  return Array.from(map.values()).sort((a, b) => b.drwNo - a.drwNo);
}

export interface SyncDrawsResult {
  newDraws: LottoDraw[];
  latestDrwNo: number;
  expectedDrwNo: number;
  upToDate: boolean;
  error?: string;
}

/**
 * 현재 보유 중인 최신 회차 이후의 신규 동행복권 당첨 회차를 자동 동기화
 */
export async function syncLatestLottoDraws(
  currentDraws: LottoDraw[]
): Promise<SyncDrawsResult> {
  const currentLatest = currentDraws[0]?.drwNo || 1253;
  const expectedLatest = estimateExpectedLatestDrwNo();

  if (expectedLatest <= currentLatest) {
    return {
      newDraws: [],
      latestDrwNo: currentLatest,
      expectedDrwNo: expectedLatest,
      upToDate: true,
    };
  }

  // 한 번에 과도한 요청을 방지하기 위해 최대 16회차까지 순차 확인
  const maxCheck = Math.min(expectedLatest, currentLatest + 16);
  const newDraws: LottoDraw[] = [];
  let consecutiveFailures = 0;

  for (let drw = currentLatest + 1; drw <= maxCheck; drw++) {
    const fetched = await fetchSingleDraw(drw);
    if (fetched) {
      newDraws.push(fetched);
      consecutiveFailures = 0;
    } else {
      consecutiveFailures++;
      if (consecutiveFailures >= 2) break;
    }
  }

  const latestDrwNo =
    newDraws.length > 0
      ? Math.max(currentLatest, ...newDraws.map((d) => d.drwNo))
      : currentLatest;

  if (newDraws.length === 0 && expectedLatest > currentLatest) {
    return {
      newDraws: [],
      latestDrwNo,
      expectedDrwNo: expectedLatest,
      upToDate: false,
      error:
        '신규 회차가 아직 추첨 전이거나 네트워크 제한으로 동기화하지 못했습니다.',
    };
  }

  return {
    newDraws,
    latestDrwNo,
    expectedDrwNo: expectedLatest,
    upToDate: latestDrwNo >= expectedLatest,
  };
}
