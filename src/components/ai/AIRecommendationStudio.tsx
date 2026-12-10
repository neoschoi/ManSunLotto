// src/components/ai/AIRecommendationStudio.tsx
// [ManSunLotto v3.0] 차분하고 간결한 7대 통계 기반 AI 번호 추천 스튜디오

'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Sliders,
  KeyRound,
  Send,
  Bookmark,
  BookmarkCheck,
  Ticket,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import { useLottoStore } from '@/store/useLottoStore';
import { AIPersona, AIStrategyContributions } from '@/types/lotto';
import { LottoBall } from '@/components/lotto/LottoBall';
import { TicketExportModal } from '@/components/lotto/TicketExportModal';

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

const PERSONAS: { key: AIPersona; label: string }[] = [
  { key: 'balanced', label: '균형 추천' },
  { key: 'monopoly', label: '1등 독식(고EV)' },
  { key: 'reversion', label: '미출현 회귀' },
  { key: 'momentum', label: '핫넘버 추세' },
];

const QUICK_PROMPTS = [
  '1등 독식 노리고 30번대 위주',
  '장기 미출현 + 홀짝 균형',
  '연번 없이 안정 합계 구간',
];

const CONTRIBUTION_LABELS: {
  key: keyof AIStrategyContributions;
  label: string;
}[] = [
  { key: 'coldReversion', label: '미출현' },
  { key: 'hotMomentum', label: '핫넘버' },
  { key: 'markovChain', label: '마르코프' },
  { key: 'coOccurrence', label: '동반출현' },
  { key: 'evMonopoly', label: '독식EV' },
  { key: 'acBalance', label: 'AC균형' },
  { key: 'gaussianSum', label: '합계' },
];

export const AIRecommendationStudio: React.FC = () => {
  const {
    aiPersona,
    setAIPersona,
    aiPrompt,
    setAIPrompt,
    aiReport,
    isAIRunning,
    runAIRecommendation,
    autoTuneResult,
    isAutoTuning,
    runAutoTune,
    applyAutoTuneToFilter,
    geminiApiKey,
    setGeminiApiKey,
    getEffectiveDraws,
    vault,
    addToVault,
  } = useLottoStore();

  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [showTunePanel, setShowTunePanel] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiApiKey);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [appliedTuneNotice, setAppliedTuneNotice] = useState(false);

  const allDraws = getEffectiveDraws();
  const latestDraw = allDraws[0];

  // 첫 페인트 이후 비동기로 초기 추천 1회 생성 (화면 블로킹 방지)
  useEffect(() => {
    if (!aiReport && !isAIRunning) {
      const timer = setTimeout(() => {
        runAIRecommendation();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    setKeyDraft(geminiApiKey);
  }, [geminiApiKey]);

  const handleSaveKey = () => {
    setGeminiApiKey(keyDraft.trim());
    setShowKeyPanel(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAIRecommendation(aiPrompt, aiPersona);
  };

  const handleQuickPrompt = (text: string) => {
    setAIPrompt(text);
    runAIRecommendation(text, aiPersona);
  };

  const handleApplyTune = () => {
    applyAutoTuneToFilter();
    setAppliedTuneNotice(true);
    setTimeout(() => setAppliedTuneNotice(false), 2000);
  };

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveAll = () => {
    if (!aiReport) return;
    aiReport.recommendations.forEach((item) => addToVault(item));
  };

  return (
    <div className="space-y-5">
      {/* 1. AI 추천 컨트롤 카드 */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              AI 번호 추천
            </h1>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
              {geminiApiKey ? 'Gemini 하이브리드' : '내장 Quant AI'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowTunePanel((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>자가 튜닝</span>
              {autoTuneResult && (
                <span className="text-blue-600 dark:text-blue-400 font-bold">
                  {autoTuneResult.top10HitRate}%
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowKeyPanel((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{geminiApiKey ? 'API 연결됨' : 'Gemini 키'}</span>
            </button>
          </div>
        </div>

        {/* 접이식: 워크포워드 자가 튜닝 패널 */}
        {showTunePanel && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                최근 30회 워크포워드 백테스트
                {autoTuneResult && (
                  <span className="ml-2 text-blue-600 dark:text-blue-400">
                    Top10 적중률 {autoTuneResult.top10HitRate}% (기준 대비{' '}
                    {autoTuneResult.improvementPct >= 0 ? '+' : ''}
                    {autoTuneResult.improvementPct}%)
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                {autoTuneResult && (
                  <button
                    type="button"
                    onClick={handleApplyTune}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  >
                    {appliedTuneNotice ? <Check className="w-3 h-3 text-emerald-600" /> : null}
                    <span>{appliedTuneNotice ? '적용 완료' : '수동 필터 반영'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={isAutoTuning}
                  onClick={() => runAutoTune(30)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-bold"
                >
                  {isAutoTuning ? '계산 중...' : '재튜닝'}
                </button>
              </div>
            </div>

            {autoTuneResult && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {[
                  { label: '미출현 회귀', val: autoTuneResult.factorPerformance.coldReversion },
                  { label: '핫넘버 모멘텀', val: autoTuneResult.factorPerformance.hotMomentum },
                  { label: '마르코프 전이', val: autoTuneResult.factorPerformance.markovChain },
                  { label: '동반출현', val: autoTuneResult.factorPerformance.coOccurrence },
                ].map((f) => (
                  <div
                    key={f.label}
                    className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700"
                  >
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-500 dark:text-slate-400">{f.label}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{f.val}</span>
                    </div>
                    <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-400 rounded-full"
                        style={{ width: `${f.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 접이식: Gemini API 키 설정 (BYOK - 사용자별 기기 로컬 저장) */}
        {showKeyPanel && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                개인 Gemini API 키 설정 (선택)
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                무료 키 발급받기 →
              </a>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              키가 없어도 내장 Quant AI 엔진으로 무료 추천을 이용할 수 있습니다. 본인 키를 입력하면 이 기기에만 안전하게 저장되며, 서버로 전송되지 않습니다.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="AIzaSy... (본인 Gemini API 키 입력)"
                className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleSaveKey}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shrink-0"
              >
                저장
              </button>
              {geminiApiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyDraft('');
                    setGeminiApiKey('');
                    setShowKeyPanel(false);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  삭제
                </button>
              )}
            </div>
          </div>
        )}

        {/* 성향 세그먼트 버튼 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {PERSONAS.map((p) => {
            const active = aiPersona === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setAIPersona(p.key)}
                className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* 자연어 조건 입력 */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAIPrompt(e.target.value)}
              placeholder='조건 입력 (예: 30번대 위주, 7번 포함, 12번 제외)'
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={isAIRunning}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors"
            >
              {isAIRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>분석 중</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>AI 번호 추천</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isAIRunning}
                onClick={() => handleQuickPrompt(q)}
                className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* 2. AI 분석 결과 */}
      {aiReport && (
        <div className="space-y-4">
          {/* 간결한 요약 + 유망 번호 TOP 8 */}
          <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{aiReport.latestDrwNo}회 기준 AI 요약</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {aiReport.parsedQuery.summaryTags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {aiReport.marketSummary}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                유망 번호 TOP 8
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {aiReport.topCandidateNumbers.slice(0, 8).map((item) => (
                  <div
                    key={item.number}
                    title={`${item.dominantSignal}: ${item.signalReason}`}
                    className="inline-flex items-center gap-1 pr-2 pl-1 py-0.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <LottoBall number={item.number} size="xs" />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {item.aiScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 추천 조합 헤더 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              추천 조합 {aiReport.recommendations.length}게임
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>티켓 출력</span>
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>전체 보관</span>
              </button>
              <button
                type="button"
                disabled={isAIRunning}
                onClick={() => runAIRecommendation(aiPrompt, aiPersona)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isAIRunning ? 'animate-spin' : ''}`} />
                <span>재추천</span>
              </button>
            </div>
          </div>

          {/* 5게임 카드 리스트 (기본은 깔끔하게, 클릭 시 상세 근거 펼침) */}
          <div className="space-y-2.5">
            {aiReport.recommendations.map((item, idx) => {
              const isSaved = vault.some((v) => v.id === item.id);
              const isExpanded = !!expandedCards[item.id];

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                        {ROW_LABELS[idx] || idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5 overflow-x-auto">
                        {item.numbers.map((n) => (
                          <LottoBall key={n} number={n} size="md" />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-md">
                        AI {item.aiScore}점 ({item.aiGrade})
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        합계 {item.metrics.sum} · AC {item.metrics.acValue} · 홀짝 {item.metrics.oddCount}:
                        {6 - item.metrics.oddCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToVault(item)}
                        disabled={isSaved}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors ${
                          isSaved
                            ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                        <span>{isSaved ? '보관됨' : '보관'}</span>
                      </button>
                    </div>
                  </div>

                  {/* 한 줄 핵심 요약 + 상세 토글 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 flex-1 min-w-[200px]">
                      {item.strategyTag} — {item.aiSummary}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleCard(item.id)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-0.5 shrink-0"
                    >
                      <span>{isExpanded ? '접기' : '근거 보기'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* 상세 근거 (클릭 시 펼침) */}
                  {isExpanded && (
                    <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.aiSummary}
                      </p>

                      {/* 7대 통계 기여도 */}
                      <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5">
                        {CONTRIBUTION_LABELS.map((c) => {
                          const score = item.contributions[c.key];
                          return (
                            <div
                              key={c.key}
                              className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700"
                            >
                              <div className="flex justify-between text-[10px] mb-1">
                                <span className="text-slate-500 dark:text-slate-400">{c.label}</span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">{score}</span>
                              </div>
                              <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className="h-full bg-slate-800 dark:bg-blue-400 rounded-full"
                                  style={{ width: `${score}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 번호별 근거 6개 */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {item.numberReasons.map((nr) => (
                          <div
                            key={nr.number}
                            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-start gap-2"
                          >
                            <LottoBall number={nr.number} size="xs" />
                            <div className="min-w-0 text-[11px]">
                              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                {nr.badge}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 leading-snug">
                                {nr.reason}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {aiReport && (
        <TicketExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          games={aiReport.recommendations}
          title={`malcha lotto AI (${latestDraw.drwNo + 1}회 대비)`}
        />
      )}
    </div>
  );
};
