#!/usr/bin/env node
/**
 * malcha lotto - 동행복권 역대 전체(1회~최신회차) 1·2등 당첨 판매점 누적 집계기
 * 실행: node scripts/crawl-all-time-stores.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(ROOT_DIR, 'public/data/allTimeWinningStores.json');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://www.dhlottery.co.kr/wnprchsplcsrch/home',
  Accept: 'application/json, text/javascript, */*; q=0.01',
  'X-Requested-With': 'XMLHttpRequest',
};

function getStoreKey(s) {
  if (s.ltShpId) return `id:${String(s.ltShpId).trim()}`;
  const name = String(s.shpNm || s.tradNm || '').trim();
  const addr = String(s.shpAddr || s.befAddr || s.rdnm || '').trim().slice(0, 14);
  return `name:${name}|${addr}`;
}

async function fetchAllRecordsOnce() {
  const url =
    'https://www.dhlottery.co.kr/wnprchsplcsrch/selectLtWnShp.do?srchWnShpRnk=all&srchLtEpsd=&srchShpLctn=&pageNum=1&recordCountPerPage=100000';
  console.log('🌐 동행복권 역대 전체 1·2등 당첨 판매점 일괄 요청 중...');
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const total = Number(json?.data?.total || 0);
  const list = json?.data?.list;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('응답 리스트가 비어 있습니다.');
  }
  console.log(`✅ 일괄 응답 수신: ${list.length.toLocaleString()} / ${total.toLocaleString()}건`);
  return list;
}

async function main() {
  const startMs = Date.now();
  const rawList = await fetchAllRecordsOnce();

  const storeMap = new Map();
  let minDraw = Infinity;
  let maxDraw = 0;

  for (const s of rawList) {
    const rank = Number(s.wnShpRnk);
    if (rank !== 1 && rank !== 2) continue;

    const draw = Number(s.draw || 0);
    if (draw > 0) {
      if (draw < minDraw) minDraw = draw;
      if (draw > maxDraw) maxDraw = draw;
    }

    const key = getStoreKey(s);
    const name = String(s.shpNm || s.tradNm || '알 수 없음').trim();
    const address = String(s.shpAddr || s.befAddr || s.rdnm || '').trim();
    const region = String(s.region || '').trim();
    const phone = s.shpTelno ? String(s.shpTelno).trim() : null;
    const lat = s.shpLat ? Number(s.shpLat) : null;
    const lng = s.shpLot ? Number(s.shpLot) : null;
    const pType = String(
      s.atmtPsvYnTxt || (s.atmtPsvYn === 'Q' ? '자동' : s.atmtPsvYn === 'M' ? '수동' : '반자동')
    );

    let entry = storeMap.get(key);
    if (!entry) {
      entry = {
        id: key,
        name,
        address,
        region,
        phone,
        lat,
        lng,
        total: 0,
        rank1: 0,
        rank2: 0,
        auto: 0,
        manual: 0,
        semiAuto: 0,
        latestDraw: draw,
      };
      storeMap.set(key, entry);
    }

    entry.total += 1;
    if (rank === 1) entry.rank1 += 1;
    else entry.rank2 += 1;

    if (pType.includes('반자동')) entry.semiAuto += 1;
    else if (pType.includes('수동')) entry.manual += 1;
    else entry.auto += 1;

    // 최신 회차의 상호/주소/전화번호로 갱신
    if (draw >= entry.latestDraw) {
      entry.latestDraw = draw;
      if (name) entry.name = name;
      if (address) entry.address = address;
      if (region) entry.region = region;
      if (phone) entry.phone = phone;
      if (lat) entry.lat = lat;
      if (lng) entry.lng = lng;
    }
  }

  const allStores = Array.from(storeMap.values()).sort(
    (a, b) => b.total - a.total || b.rank1 - a.rank1 || b.latestDraw - a.latestDraw
  );

  // 앱 번들 최적화를 위해 누적 3회 이상 배출한 판매점(또는 1등 2회 이상)만 저장
  const filteredStores = allStores.filter((s) => s.total >= 3 || s.rank1 >= 2);

  const count30 = allStores.filter((s) => s.total >= 30).length;
  const count20 = allStores.filter((s) => s.total >= 20).length;
  const count10 = allStores.filter((s) => s.total >= 10).length;
  const count5 = allStores.filter((s) => s.total >= 5).length;

  const payload = {
    generatedAt: new Date().toISOString(),
    fromDraw: Number.isFinite(minDraw) ? minDraw : 1,
    asOfDraw: maxDraw,
    totalRecords: rawList.length,
    totalUniqueStores: allStores.length,
    stores: filteredStores,
  };

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(payload), 'utf8');

  const sizeKb = Math.round(fs.statSync(OUTPUT_FILE).size / 1024);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);

  console.log(`\n🎉 역대 누적 명당 집계 완료 (${elapsedSec}초)`);
  console.log(`   - 대상 회차: ${payload.fromDraw}회 ~ ${payload.asOfDraw}회 (총 ${rawList.length.toLocaleString()}건)`);
  console.log(`   - 고유 판매점: ${allStores.length.toLocaleString()}곳 -> 저장(3회+): ${filteredStores.length.toLocaleString()}곳 (${sizeKb} KB)`);
  console.log(`   - 분포: 30회+ (${count30}곳) | 20회+ (${count20}곳) | 10회+ (${count10}곳) | 5회+ (${count5}곳)`);
  console.log(`   - TOP 5 명당:`);
  filteredStores.slice(0, 5).forEach((s, idx) => {
    console.log(`     ${idx + 1}. ${s.name} (${s.region}) - 총 ${s.total}회 (1등 ${s.rank1} · 2등 ${s.rank2})`);
  });
}

main().catch((err) => {
  console.error('❌ 오류:', err);
  process.exit(1);
});
