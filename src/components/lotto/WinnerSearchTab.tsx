// src/components/lotto/WinnerSearchTab.tsx
// [malcha lotto] 역대 누적 1·2등 명당 랭킹 (262~최신회차) & 회차별 당첨 판매점 검색

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Phone,
  ExternalLink,
} from 'lucide-react';
import { useLottoStore } from '@/store/useLottoStore';
import { LottoBall } from './LottoBall';
import { formatKoreanWon } from '@/lib/utils';
import { AllTimeStoreRecord, AllTimeStoresDataset, WinningStore } from '@/types/lotto';

function getStoreKeyFromWinning(s: WinningStore): string {
  if (s.storeId) return `id:${s.storeId.trim()}`;
  return `name:${s.storeName.trim()}|${s.address.trim().slice(0, 14)}`;
}

// 모듈 메모리 캐시 (탭 전환 시 재요청 없이 즉시 표시)
let cachedAllTimeDataset: AllTimeStoresDataset | null = null;

export const WinnerSearchTab: React.FC = () => {
  const {
    getEffectiveDraws,
    getEffectiveWinningStores,
    syncedDraws,
    cachedWinningStores,
    isLoadingStores,
    storeLoadError,
    fetchStoresForDraw,
  } = useLottoStore();

  const allDraws = useMemo(() => getEffectiveDraws(), [getEffectiveDraws, syncedDraws]);
  const allStoreMap = useMemo(
    () => getEffectiveWinningStores(),
    [getEffectiveWinningStores, cachedWinningStores]
  );

  const latestDrawNo = allDraws[0]?.drwNo || 1253;

  const [viewMode, setViewMode] = useState<'ranking' | 'draw'>('ranking');
  const [selectedDrwNo, setSelectedDrwNo] = useState<number>(latestDrawNo);

  // 역대 명당 필터 상태 (기본: 10회 이상)
  const [minWins, setMinWins] = useState<number>(10);
  const [sortBy, setSortBy] = useState<'total' | 'rank1' | 'latest'>('total');
  const [onlyRank1, setOnlyRank1] = useState<boolean>(false);

  // 공통 검색/지역 필터
  const [keyword, setKeyword] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('전체');
  const [rankFilter, setRankFilter] = useState<'all' | 1 | 2>('all');
  const [typeFilter, setTypeFilter] = useState<string>('전체');
  const [visibleLimit, setVisibleLimit] = useState<number>(30);

  // 역대 전체 누적 데이터 로드 상태
  const [allTimeData, setAllTimeData] = useState<AllTimeStoresDataset | null>(cachedAllTimeDataset);
  const [isLoadingAllTime, setIsLoadingAllTime] = useState<boolean>(!cachedAllTimeDataset);

  useEffect(() => {
    if (cachedAllTimeDataset) {
      setAllTimeData(cachedAllTimeDataset);
      setIsLoadingAllTime(false);
      return;
    }

    let cancelled = false;
    setIsLoadingAllTime(true);
    fetch('/data/allTimeWinningStores.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: AllTimeStoresDataset) => {
        cachedAllTimeDataset = data;
        if (!cancelled) {
          setAllTimeData(data);
          setIsLoadingAllTime(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoadingAllTime(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 회차별 보기에서 캐시 없는 회차 선택 시 자동 조회
  useEffect(() => {
    if (viewMode !== 'draw') return;
    const existing = allStoreMap[String(selectedDrwNo)];
    if (!existing) {
      fetchStoresForDraw(selectedDrwNo).catch(() => {});
    }
  }, [viewMode, selectedDrwNo]);

  useEffect(() => {
    setVisibleLimit(30);
  }, [viewMode, selectedDrwNo, minWins, sortBy, onlyRank1, keyword, regionFilter, rankFilter, typeFilter]);

  const selectedDraw = useMemo(
    () => allDraws.find((d) => d.drwNo === selectedDrwNo) || allDraws[0],
    [allDraws, selectedDrwNo]
  );

  // 번들 역대 누적 데이터 + 이후 새로 동기화된 회차 판매점을 자동 합산
  const mergedAllTimeStores = useMemo(() => {
    if (!allTimeData) return { list: [] as AllTimeStoreRecord[], byId: new Map<string, AllTimeStoreRecord>(), asOf: latestDrawNo };

    const map = new Map<string, AllTimeStoreRecord>();
    for (const s of allTimeData.stores) {
      map.set(s.id, { ...s });
    }

    let asOf = allTimeData.asOfDraw;
    // 번들 기준 회차 이후 새로 동기화된 회차가 있으면 자동 +1 합산
    for (const key of Object.keys(allStoreMap)) {
      const drw = Number(key);
      if (drw <= allTimeData.asOfDraw) continue;
      if (drw > asOf) asOf = drw;

      for (const s of allStoreMap[key] || []) {
        const sk = getStoreKeyFromWinning(s);
        const cur = map.get(sk);
        if (cur) {
          cur.total += 1;
          if (s.rank === 1) cur.rank1 += 1;
          else cur.rank2 += 1;
          if (s.purchaseType.includes('반자동')) cur.semiAuto += 1;
          else if (s.purchaseType.includes('수동')) cur.manual += 1;
          else cur.auto += 1;
          if (drw > cur.latestDraw) cur.latestDraw = drw;
        }
      }
    }

    return { list: Array.from(map.values()), byId: map, asOf };
  }, [allTimeData, allStoreMap, latestDrawNo]);

  // 역대 명당 필터링 & 정렬
  const filteredRankingStores = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = mergedAllTimeStores.list.filter((s) => {
      if (s.total < minWins) return false;
      if (onlyRank1 && s.rank1 < 1) return false;
      if (regionFilter !== '전체' && s.region !== regionFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.address} ${s.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'rank1') return b.rank1 - a.rank1 || b.total - a.total;
      if (sortBy === 'latest') return b.latestDraw - a.latestDraw || b.total - a.total;
      return b.total - a.total || b.rank1 - a.rank1;
    });
    return list;
  }, [mergedAllTimeStores.list, minWins, onlyRank1, regionFilter, keyword, sortBy]);

  // 회차별 보기 필터링
  const drawStores = useMemo(() => allStoreMap[String(selectedDrwNo)] || [], [allStoreMap, selectedDrwNo]);
  const filteredDrawStores = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return drawStores.filter((s) => {
      if (rankFilter !== 'all' && s.rank !== rankFilter) return false;
      if (regionFilter !== '전체' && s.region !== regionFilter) return false;
      if (typeFilter !== '전체' && s.purchaseType !== typeFilter) return false;
      if (q) {
        const hay = `${s.storeName} ${s.address} ${s.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [drawStores, rankFilter, regionFilter, typeFilter, keyword]);

  // 지역 필터 목록 (현재 모드 기준)
  const availableRegions = useMemo(() => {
    const counts = new Map<string, number>();
    if (viewMode === 'ranking') {
      for (const s of mergedAllTimeStores.list) {
        if (s.total < minWins || !s.region) continue;
        counts.set(s.region, (counts.get(s.region) || 0) + 1);
      }
    } else {
      for (const s of drawStores) {
        if (!s.region) continue;
        counts.set(s.region, (counts.get(s.region) || 0) + 1);
      }
    }
    return [
      '전체',
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([r]) => r),
    ];
  }, [viewMode, mergedAllTimeStores.list, minWins, drawStores]);

  const recent30 = useMemo(() => allDraws.slice(0, 30), [allDraws]);
  const displayTotalCount =
    viewMode === 'ranking' ? filteredRankingStores.length : filteredDrawStores.length;

  return (
    <div className="space-y-5">
      {/* 1. 회차별 1·2등 당첨금 요약 카드 */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectedDrwNo > 1 && setSelectedDrwNo((n) => n - 1)}
              disabled={selectedDrwNo <= 1}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="이전 회차"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              value={recent30.some((d) => d.drwNo === selectedDrwNo) ? selectedDrwNo : ''}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= latestDrawNo) setSelectedDrwNo(v);
              }}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold"
            >
              {!recent30.some((d) => d.drwNo === selectedDrwNo) && (
                <option value="">
                  {selectedDrwNo}회 ({selectedDraw.drwNoDate})
                </option>
              )}
              {recent30.map((d) => (
                <option key={d.drwNo} value={d.drwNo}>
                  {d.drwNo}회 ({d.drwNoDate})
                </option>
              ))}
            </select>

            <input
              type="number"
              min={1}
              max={latestDrawNo}
              value={selectedDrwNo}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= latestDrawNo) setSelectedDrwNo(v);
              }}
              aria-label="회차 입력"
              className="w-20 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-center"
            />

            <button
              type="button"
              onClick={() => selectedDrwNo < latestDrawNo && setSelectedDrwNo((n) => n + 1)}
              disabled={selectedDrwNo >= latestDrawNo}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="다음 회차"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {selectedDraw.numbers.map((n) => (
              <LottoBall key={n} number={n} size="sm" />
            ))}
            <span className="text-xs font-bold text-slate-400">+</span>
            <LottoBall number={selectedDraw.bnusNo} size="sm" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">1등 당첨금</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {selectedDraw.firstPrzwnerCo.toLocaleString()}명
              </span>
            </div>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {formatKoreanWon(selectedDraw.firstWinamnt)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              자동 {selectedDraw.firstAutoCount ?? '-'} · 수동 {selectedDraw.firstManualCount ?? '-'} · 반자동{' '}
              {selectedDraw.firstSemiAutoCount ?? '-'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">2등 당첨금</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {(selectedDraw.secondPrzwnerCo ?? 0).toLocaleString()}명
              </span>
            </div>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {selectedDraw.secondWinamnt ? formatKoreanWon(selectedDraw.secondWinamnt) : '-'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              보너스 번호 {selectedDraw.bnusNo}번
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">총 판매금액</span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {selectedDraw.drwNoDate}
              </span>
            </div>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {selectedDraw.totSellamnt ? formatKoreanWon(selectedDraw.totSellamnt) : '-'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              역대 누적 집계: {allTimeData ? `${allTimeData.fromDraw}~${mergedAllTimeStores.asOf}회` : '로딩 중'}
            </div>
          </div>
        </div>
      </section>

      {/* 2. 역대 누적 명당 랭킹 / 회차별 보기 */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-3.5">
        {/* 상단 모드 전환 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('ranking')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  viewMode === 'ranking'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                역대 명당 랭킹
              </button>
              <button
                type="button"
                onClick={() => setViewMode('draw')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  viewMode === 'draw'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {selectedDrwNo}회 당첨점
              </button>
            </div>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
              {displayTotalCount.toLocaleString()}곳
            </span>
          </div>

          {viewMode === 'ranking' ? (
            /* 최소 누적 횟수 필터 칩 (기본 10회+) */
            <div className="flex flex-wrap items-center gap-1">
              {[
                { val: 3, label: '전체(3회+)' },
                { val: 5, label: '5회+' },
                { val: 10, label: '10회+' },
                { val: 20, label: '20회+' },
                { val: 30, label: '30회+' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setMinWins(opt.val)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                    minWins === opt.val
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              disabled={isLoadingStores}
              onClick={() => fetchStoresForDraw(selectedDrwNo, true)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingStores ? 'animate-spin' : ''}`} />
              <span>새로고침</span>
            </button>
          )}
        </div>

        {/* 검색창 + 세부 정렬/필터 */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="판매점명 또는 지역·주소 검색 (예: 수원, 강남, 부일)"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          {viewMode === 'ranking' ? (
            <>
              <div className="md:col-span-4 flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { val: 'total', label: '총 누적순' },
                    { val: 'rank1', label: '1등 많은순' },
                    { val: 'latest', label: '최근 당첨순' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setSortBy(opt.val)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-bold ${
                      sortBy === opt.val
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setOnlyRank1((v) => !v)}
                className={`md:col-span-2 py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  onlyRank1
                    ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                1등 배출만
              </button>
            </>
          ) : (
            <>
              <div className="md:col-span-3 flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { val: 'all', label: '전체' },
                    { val: 1, label: '1등' },
                    { val: 2, label: '2등' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setRankFilter(opt.val)}
                    className={`flex-1 py-1 rounded-lg text-xs font-bold ${
                      rankFilter === opt.val
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="md:col-span-3 flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {['전체', '자동', '수동', '반자동'].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTypeFilter(tp)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-bold ${
                      typeFilter === tp
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 지역 필터 */}
        <div className="flex flex-wrap gap-1.5">
          {availableRegions.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setRegionFilter(reg)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                regionFilter === reg
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {reg}
            </button>
          ))}
        </div>

        {/* 결과 리스트 */}
        {(viewMode === 'ranking' && isLoadingAllTime) || (viewMode === 'draw' && isLoadingStores && filteredDrawStores.length === 0) ? (
          <div className="py-10 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
            <span>{viewMode === 'ranking' ? '역대 누적 명당 데이터 불러오는 중...' : `${selectedDrwNo}회 판매점 조회 중...`}</span>
          </div>
        ) : viewMode === 'draw' && storeLoadError && filteredDrawStores.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">{storeLoadError}</p>
            <button
              type="button"
              onClick={() => fetchStoresForDraw(selectedDrwNo, true)}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
            >
              다시 불러오기
            </button>
          </div>
        ) : displayTotalCount === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            조건에 맞는 판매점이 없습니다. 최소 횟수(예: 5회+)나 지역 필터를 조정해 보세요.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {viewMode === 'ranking'
                ? filteredRankingStores.slice(0, visibleLimit).map((store, idx) => {
                    const mapQuery = encodeURIComponent(`${store.name} ${store.address}`);
                    const naverMapUrl = `https://map.naver.com/p/search/${mapQuery}`;
                    const kakaoMapUrl =
                      store.lat && store.lng
                        ? `https://map.kakao.com/link/map/${encodeURIComponent(store.name)},${store.lat},${store.lng}`
                        : `https://map.kakao.com/link/search/${mapQuery}`;

                    return (
                      <div
                        key={store.id}
                        className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-bold text-slate-400 w-5 shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded font-extrabold bg-blue-600 text-white shrink-0">
                              누적 {store.total}회
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {store.name}
                            </h3>
                          </div>

                          <div className="flex items-center gap-1 text-[10px] font-bold shrink-0">
                            {store.rank1 > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                1등 {store.rank1}
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                              2등 {store.rank2}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{store.address || store.region}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400">
                            자동 {store.auto} · 수동 {store.manual} · 최근 {store.latestDraw}회
                          </span>

                          <div className="flex items-center gap-2 font-semibold">
                            {store.phone && (
                              <span className="text-slate-400 hidden sm:inline-flex items-center gap-0.5">
                                <Phone className="w-3 h-3" />
                                {store.phone}
                              </span>
                            )}
                            <a
                              href={naverMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 dark:text-slate-300 hover:text-blue-600 flex items-center gap-0.5"
                            >
                              <span>네이버지도</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <a
                              href={kakaoMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 dark:text-slate-300 hover:text-blue-600 flex items-center gap-0.5"
                            >
                              <span>카카오맵</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })
                : filteredDrawStores.slice(0, visibleLimit).map((store, idx) => {
                    const allTimeMatch = mergedAllTimeStores.byId.get(getStoreKeyFromWinning(store));
                    const mapQuery = encodeURIComponent(`${store.storeName} ${store.address}`);
                    const naverMapUrl = `https://map.naver.com/p/search/${mapQuery}`;
                    const kakaoMapUrl =
                      store.lat && store.lng
                        ? `https://map.kakao.com/link/map/${encodeURIComponent(store.storeName)},${store.lat},${store.lng}`
                        : `https://map.kakao.com/link/search/${mapQuery}`;

                    return (
                      <div
                        key={`${store.draw}-${store.rank}-${store.storeName}-${idx}`}
                        className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                                store.rank === 1
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                              }`}
                            >
                              {store.rank}등
                            </span>
                            <span className="text-[10px] text-slate-500 font-semibold shrink-0">
                              {store.purchaseType}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {store.storeName}
                            </h3>
                          </div>

                          {allTimeMatch ? (
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-blue-600 text-white shrink-0">
                              역대 {allTimeMatch.total}회
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                              {store.region}
                            </span>
                          )}
                        </div>

                        <div className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{store.address}</span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            {store.phone && (
                              <>
                                <Phone className="w-3 h-3" />
                                <span>{store.phone}</span>
                              </>
                            )}
                          </span>
                          <div className="flex items-center gap-2 text-[11px] font-semibold">
                            <a
                              href={naverMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 dark:text-slate-300 hover:text-blue-600 flex items-center gap-0.5"
                            >
                              <span>네이버지도</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <a
                              href={kakaoMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 dark:text-slate-300 hover:text-blue-600 flex items-center gap-0.5"
                            >
                              <span>카카오맵</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
            </div>

            {displayTotalCount > visibleLimit && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 30)}
                  className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                >
                  더 보기 ({visibleLimit}/{displayTotalCount})
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
