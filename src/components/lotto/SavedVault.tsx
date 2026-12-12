// src/components/lotto/SavedVault.tsx
// [malcha lotto] 내 번호 보관함 + 금주(및 역대 회차) 당첨번호 자동 대조·채점기

'use client';

import React, { useMemo, useState } from 'react';
import {
  Trash2,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  Printer,
  Trophy,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Plus,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useLottoStore } from '@/store/useLottoStore';
import { HISTORICAL_DRAWS } from '@/data/historicalDraws';
import { mergeDraws } from '@/lib/sync/drawSync';
import { evaluateCombination } from '@/lib/statistics/evaluator';
import { backtestCombination } from '@/lib/backtest/bitmaskBacktester';
import { LottoBall } from './LottoBall';
import { TicketExportModal } from './TicketExportModal';
import { formatKoreanWon } from '@/lib/utils';
import { LottoCombination, LottoDraw } from '@/types/lotto';

interface MatchEvaluation {
  matchedMain: number[];
  matchedBonus: boolean;
  rank: 1 | 2 | 3 | 4 | 5 | 0; // 0 = 낙첨
  estimatedPrize: number;
  label: string;
}

function evaluateAgainstDraw(numbers: LottoCombination, draw: LottoDraw): MatchEvaluation {
  const mainSet = new Set<number>(draw.numbers);
  const matchedMain = numbers.filter((n) => mainSet.has(n));
  const matchedBonus = numbers.includes(draw.bnusNo);
  const count = matchedMain.length;

  if (count === 6) {
    return {
      matchedMain,
      matchedBonus,
      rank: 1,
      estimatedPrize: draw.firstWinamnt || 2000000000,
      label: '1등 당첨!',
    };
  }
  if (count === 5 && matchedBonus) {
    return {
      matchedMain,
      matchedBonus,
      rank: 2,
      estimatedPrize: draw.secondWinamnt || 50000000,
      label: '2등 당첨!',
    };
  }
  if (count === 5) {
    return {
      matchedMain,
      matchedBonus,
      rank: 3,
      estimatedPrize: 1500000,
      label: '3등 당첨!',
    };
  }
  if (count === 4) {
    return {
      matchedMain,
      matchedBonus,
      rank: 4,
      estimatedPrize: 50000,
      label: '4등 (5만 원)',
    };
  }
  if (count === 3) {
    return {
      matchedMain,
      matchedBonus,
      rank: 5,
      estimatedPrize: 5000,
      label: '5등 (5,000원)',
    };
  }
  return {
    matchedMain,
    matchedBonus,
    rank: 0,
    estimatedPrize: 0,
    label: count > 0 ? `${count}개 일치${matchedBonus ? ' + 보너스' : ''}` : matchedBonus ? '보너스만 일치' : '낙첨',
  };
}

export const SavedVault: React.FC = () => {
  const vault = useLottoStore((s) => s.vault);
  const addToVault = useLottoStore((s) => s.addToVault);
  const removeFromVault = useLottoStore((s) => s.removeFromVault);
  const clearVault = useLottoStore((s) => s.clearVault);
  const setActiveTab = useLottoStore((s) => s.setActiveTab);
  const syncedDraws = useLottoStore((s) => s.syncedDraws);
  const isSyncingDraws = useLottoStore((s) => s.isSyncingDraws);
  const syncLatestDraws = useLottoStore((s) => s.syncLatestDraws);

  const allDraws = useMemo(() => mergeDraws(HISTORICAL_DRAWS, syncedDraws), [syncedDraws]);
  const latestDrawNo = allDraws[0]?.drwNo || 1253;

  const [selectedDrwNo, setSelectedDrwNo] = useState<number>(latestDrawNo);
  const [compareEnabled, setCompareEnabled] = useState<boolean>(true);
  const [onlyWinners, setOnlyWinners] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  // 직접 구매한 번호 추가 폼
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState('');

  const prevLatestRef = React.useRef<number>(latestDrawNo);
  React.useEffect(() => {
    if (latestDrawNo > prevLatestRef.current) {
      if (selectedDrwNo === prevLatestRef.current) {
        setSelectedDrwNo(latestDrawNo);
      }
      prevLatestRef.current = latestDrawNo;
    }
  }, [latestDrawNo, selectedDrwNo]);

  const selectedDraw = useMemo(
    () => allDraws.find((d) => d.drwNo === selectedDrwNo) || allDraws[0],
    [allDraws, selectedDrwNo]
  );

  const recent30 = useMemo(() => allDraws.slice(0, 30), [allDraws]);

  // 보관함 전체 채점 결과 계산
  const evaluatedVault = useMemo(() => {
    return vault.map((item) => ({
      item,
      match: evaluateAgainstDraw(item.numbers, selectedDraw),
    }));
  }, [vault, selectedDraw]);

  const summary = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 0: 0 };
    let totalPrize = 0;
    for (const row of evaluatedVault) {
      counts[row.match.rank]++;
      totalPrize += row.match.estimatedPrize;
    }
    const winGames = counts[1] + counts[2] + counts[3] + counts[4] + counts[5];
    return { counts, totalPrize, winGames };
  }, [evaluatedVault]);

  const displayedList = useMemo(() => {
    if (!onlyWinners) return evaluatedVault;
    return evaluatedVault.filter((row) => row.match.rank > 0);
  }, [evaluatedVault, onlyWinners]);

  const handleCopy = (id: string, numbers: number[]) => {
    navigator.clipboard.writeText(numbers.join(', '));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddManualNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = Array.from(
      new Set(
        (manualInput.match(/\d+/g) || [])
          .map((v) => parseInt(v, 10))
          .filter((n) => n >= 1 && n <= 45)
      )
    ).sort((a, b) => a - b);

    if (nums.length !== 6) {
      setManualError('1~45 사이의 서로 다른 숫자 6개를 입력해 주세요. (예: 3 11 19 27 35 42)');
      return;
    }

    const comb = nums as LottoCombination;
    const metrics = evaluateCombination(comb);
    const backtest = backtestCombination(comb, allDraws);

    addToVault({
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      numbers: comb,
      metrics,
      backtest,
      presetName: '직접 입력 (구매 번호)',
    });

    setManualInput('');
    setManualError('');
    setShowManualForm(false);
  };

  return (
    <div className="space-y-5">
      {/* 1. 금주(선택 회차) 당첨번호 대조 보드 */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              금주 당첨번호 대조
            </h2>
            {selectedDraw.drwNo === latestDrawNo && (
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold">
                최신
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompareEnabled((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
                compareEnabled
                  ? 'bg-slate-900 dark:bg-white border-slate-900 dark:border-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {compareEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{compareEnabled ? '대조 켜짐' : '대조 꺼짐'}</span>
            </button>

            <button
              type="button"
              disabled={isSyncingDraws}
              onClick={() => syncLatestDraws()}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDraws ? 'animate-spin text-blue-600' : ''}`} />
              <span>최신 동기화</span>
            </button>
          </div>
        </div>

        {/* 회차 선택 & 당첨번호 볼 */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectedDrwNo > 1 && setSelectedDrwNo((n) => n - 1)}
              disabled={selectedDrwNo <= 1}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40"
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
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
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

            <button
              type="button"
              onClick={() => selectedDrwNo < latestDrawNo && setSelectedDrwNo((n) => n + 1)}
              disabled={selectedDrwNo >= latestDrawNo}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40"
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

        {/* 보관함 전체 채점 요약 */}
        {vault.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-2.5 py-1 rounded-lg font-extrabold ${
                  summary.winGames > 0
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {summary.winGames > 0
                  ? `🎉 당첨 ${summary.winGames}게임 / 총 ${vault.length}게임`
                  : `당첨 0게임 / 총 ${vault.length}게임`}
              </span>

              {summary.totalPrize > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-extrabold">
                  예상 당첨금 {formatKoreanWon(summary.totalPrize)}
                </span>
              )}

              {([1, 2, 3, 4, 5] as const).map((r) =>
                summary.counts[r] > 0 ? (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[11px]"
                  >
                    {r}등 {summary.counts[r]}
                  </span>
                ) : null
              )}
            </div>

            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setOnlyWinners(false)}
                className={`px-2.5 py-1 rounded-md ${
                  !onlyWinners
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                전체 ({vault.length})
              </button>
              <button
                type="button"
                onClick={() => setOnlyWinners(true)}
                className={`px-2.5 py-1 rounded-md ${
                  onlyWinners
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                당첨만 ({summary.winGames})
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. 보관함 컨트롤 헤더 & 직접 번호 추가 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            내 번호 보관함
          </h2>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {vault.length}게임
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>내 번호 추가</span>
          </button>

          {vault.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setIsTicketModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>티켓 출력</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (confirm('보관함의 모든 번호를 삭제하시겠습니까?')) {
                    clearVault();
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>전체 삭제</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 직접 구매 번호 추가 입력 폼 */}
      {showManualForm && (
        <form
          onSubmit={handleAddManualNumbers}
          className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-blue-200 dark:border-blue-800/60 shadow-sm space-y-2.5"
        >
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            구매했거나 확인할 로또 번호 6개 입력
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => {
                setManualInput(e.target.value);
                setManualError('');
              }}
              placeholder="예: 6 12 16 20 32 41 (공백 또는 쉼표로 구분)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shrink-0"
            >
              보관함에 저장
            </button>
          </div>
          {manualError && <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">{manualError}</p>}
        </form>
      )}

      {/* 3. 보관 조합 리스트 */}
      {vault.length === 0 ? (
        <div className="p-10 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white dark:bg-[#1E293B]">
          <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white mb-1">
            보관함이 비어 있습니다
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            AI 추천 번호를 보관하거나 [내 번호 추가]로 구매한 번호를 넣어 금주 당첨 여부를 확인해 보세요.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI 추천 받으러 가기</span>
          </button>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 text-xs text-slate-500">
          {selectedDraw.drwNo}회차 기준 당첨된 조합이 없습니다.
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayedList.map(({ item, match }, idx) => {
            const isCopied = copiedId === item.id;
            const isWinner = match.rank > 0;
            const mainSet = new Set(match.matchedMain);

            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border shadow-sm transition-colors ${
                  compareEnabled && isWinner
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-300 dark:border-emerald-800/70'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* 좌측: 번호 6개 + 대조 하이라이트 */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>

                    <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1">
                      {item.numbers.map((num) => {
                        const hitMain = compareEnabled && mainSet.has(num);
                        const hitBonus = compareEnabled && !hitMain && num === selectedDraw.bnusNo;
                        const dim = compareEnabled && !hitMain && !hitBonus;

                        return (
                          <div key={num} className="relative shrink-0">
                            <LottoBall
                              number={num}
                              size="md"
                              className={
                                hitMain
                                  ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-[#1E293B]'
                                  : hitBonus
                                  ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-white dark:ring-offset-[#1E293B]'
                                  : dim
                                  ? 'opacity-35'
                                  : ''
                              }
                            />
                            {hitMain && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                                ✓
                              </span>
                            )}
                            {hitBonus && (
                              <span className="absolute -top-1 -right-1 px-1 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                                B
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 우측: 당첨 결과 배지 + 복사/삭제 */}
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    {compareEnabled && (
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold shrink-0 ${
                          match.rank === 1 || match.rank === 2
                            ? 'bg-amber-500 text-white'
                            : match.rank >= 3
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {match.label}
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.numbers)}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        title="번호 복사"
                      >
                        {isCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => removeFromVault(item.id)}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 하단 메타 */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {item.presetName || 'AI 추천'}
                    </span>
                    <span>
                      합계 {item.metrics.sum} · AC {item.metrics.acValue} · EV {item.metrics.evScore}점
                    </span>
                  </div>
                  <span>{new Date(item.createdAt).toLocaleDateString('ko-KR')} 보관</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 실물 로또 티켓 출력 모달 */}
      <TicketExportModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        games={vault}
        title="malcha lotto 보관함 티켓"
      />
    </div>
  );
};
