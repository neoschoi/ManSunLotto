// src/components/lotto/PresetCards.tsx
// [Rainbow Style] 32px 곡률 화이트 카드 & 텐저린/핫핑크 알약 CTA & 추출기법 상세 설명 코너

'use client';

import React, { useState } from 'react';
import { useLottoStore, PRESET_INFOS, PresetKey } from '@/store/useLottoStore';
import { cn } from '@/lib/utils';
import {
  Sparkles,
  TrendingUp,
  Cpu,
  DollarSign,
  Shuffle,
  Activity,
  Trophy,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { StrategyGuideSection, STRATEGY_DETAILS } from './StrategyGuideSection';

export function RainbowIconTile({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <div
      className={`rounded-xl bg-white flex items-center justify-center p-1 shadow-sm shrink-0 ${className}`}
    >
      <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
        <path
          d="M 4 24 A 12 12 0 0 1 28 24"
          stroke="#ff4981"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 6.5 24 A 9.5 9.5 0 0 1 25.5 24"
          stroke="#ff8a00"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 9 24 A 7 7 0 0 1 23 24"
          stroke="#ffcc00"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 11.5 24 A 4.5 4.5 0 0 1 20.5 24"
          stroke="#34c759"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 14 24 A 2 2 0 0 1 18 24"
          stroke="#5ac8fa"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

const PRESET_ICONS: Record<PresetKey, React.ReactNode> = {
  cold_reversion: <TrendingUp className="w-5 h-5 text-[#5AC8FA]" />,
  quant_optimal: <Trophy className="w-5 h-5 text-[#34C759]" />,
  hot_momentum: <Activity className="w-5 h-5 text-[#FF4981]" />,
  ac_balance: <Cpu className="w-5 h-5 text-[#FFCC00]" />,
  ev_monopoly: <DollarSign className="w-5 h-5 text-[#ff8a00]" />,
  markov_chain: <Shuffle className="w-5 h-5 text-[#ff54bb]" />,
  gaussian_sum: <Sparkles className="w-5 h-5 text-[#5AC8FA]" />,
};

export const PresetCards: React.FC = () => {
  const { selectedPreset, applyPreset, generateNumbers, isGenerating } = useLottoStore();
  const [expandedKey, setExpandedKey] = useState<PresetKey | null>(null);

  const handleSelect = (key: PresetKey, title: string) => {
    applyPreset(key);
    generateNumbers(5, title);
  };

  const toggleExpand = (e: React.MouseEvent, key: PresetKey) => {
    e.stopPropagation();
    setExpandedKey(expandedKey === key ? null : key);
  };

  return (
    <div className="space-y-6">
      {/* 상단 섹션 타이틀 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <RainbowIconTile className="w-8 h-8 shadow" />
          <div>
            <h2 className="text-xl font-black text-[#0f101a] dark:text-white tracking-tight font-rounded flex items-center gap-2">
              <span>수리통계 7대 원클릭 테마</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#e8fbf0] dark:bg-emerald-950/60 text-[#199d52] dark:text-emerald-400 font-black">
                814만 조합 몬테카를로
              </span>
            </h2>
            <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">
              원하는 수리 전략 카드를 누르면 다변량 퀀트 시뮬레이션이 즉시 실행됩니다. (카드 내 [원리 보기]로 수식 확인 가능)
            </p>
          </div>
        </div>
      </div>

      {/* 7대 전략 카드 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PRESET_INFOS.map((preset) => {
          const isSelected = selectedPreset === preset.key;
          const isChampion = preset.key === 'cold_reversion' || preset.key === 'quant_optimal';
          const isExpanded = expandedKey === preset.key;
          const detail = STRATEGY_DETAILS[preset.key];

          return (
            <div
              key={preset.key}
              onClick={() => handleSelect(preset.key, preset.title)}
              className={cn(
                'group relative p-5 sm:p-6 rounded-[32px] text-left cursor-pointer transition-all duration-300',
                'bg-white dark:bg-[#121926] border-2 flex flex-col justify-between',
                isSelected
                  ? 'border-[#ff8a00] shadow-[0_20px_40px_-12px_rgba(255,138,0,0.25)] ring-4 ring-[#ff8a00]/15'
                  : 'border-[#f1f3f6] dark:border-white/10 hover:border-[#c7c7c7] dark:hover:border-white/25 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_16px_36px_rgb(0,0,0,0.07)]'
              )}
            >
              <div>
                {/* 카드 헤더: 아이콘 + 제목 + 뱃지 */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#0f101a] dark:text-white shrink-0">
                      {PRESET_ICONS[preset.key]}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-[#0f101a] dark:text-white group-hover:text-[#ff8a00] transition-colors font-rounded">
                        {preset.title}
                      </h3>
                      <p className="text-[11px] text-[#777885] dark:text-gray-400 font-semibold">
                        {preset.subtitle}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'px-3 py-1 rounded-full text-[11px] font-black tracking-tight shrink-0',
                      isChampion
                        ? 'bg-[#e8fbf0] dark:bg-emerald-950/40 text-[#199d52] dark:text-emerald-400 border border-[#a2ecd0] dark:border-emerald-800'
                        : 'bg-[#f1f3f6] dark:bg-white/10 text-[#0f101a] dark:text-gray-200'
                    )}
                  >
                    {preset.badge}
                  </span>
                </div>

                {/* 전략 요약 설명문 */}
                <p className="text-xs text-[#777885] dark:text-gray-400 leading-relaxed mb-3 font-medium">
                  {preset.description}
                </p>

                {/* 카드별 [수학 공식 및 원리 보기] 인라인 토글 버튼 */}
                <button
                  type="button"
                  onClick={(e) => toggleExpand(e, preset.key)}
                  className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f1f3f6] dark:bg-white/10 hover:bg-[#fff2e5] text-[#ff8a00] text-[11px] font-bold transition-all"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>{isExpanded ? '원리 설명 닫기' : '수학 공식 및 원리 보기'}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* 인라인 펼침 상세 해설 블록 */}
                {isExpanded && detail && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mb-4 p-3.5 rounded-2xl bg-[#fafbfe] dark:bg-[#0B0F19] border border-[#e2e8f0] dark:border-white/10 text-xs space-y-2.5 animate-fadeIn"
                  >
                    <div>
                      <span className="text-[10px] font-black text-[#ff8a00] block mb-1">
                        📐 알고리즘 수식:
                      </span>
                      <div className="font-mono text-[10px] p-2 rounded-xl bg-white dark:bg-[#162032] text-[#0f101a] dark:text-sky-300 font-bold border border-[#f1f3f6] dark:border-white/5 overflow-x-auto">
                        {detail.formula}
                      </div>
                    </div>

                    <p className="text-[11px] text-[#777885] dark:text-gray-300 leading-relaxed font-medium">
                      {detail.mathExplanation}
                    </p>

                    <div className="p-2 rounded-xl bg-[#e8fbf0] dark:bg-emerald-950/30 text-[11px] font-bold text-[#199d52] dark:text-emerald-300 border border-[#a2ecd0] dark:border-emerald-900">
                      🎯 실적: {detail.backtestResult}
                    </div>
                  </div>
                )}
              </div>

              {/* Rainbow 스타일 알약 CTA 버튼 */}
              <button
                type="button"
                disabled={isGenerating}
                className={cn(
                  'w-full py-3 px-5 rounded-[50px] text-sm font-extrabold flex items-center justify-between transition-all duration-200 mt-2',
                  isSelected
                    ? 'btn-tangerine text-white'
                    : 'bg-[#f1f3f6] dark:bg-white/10 hover:bg-[#e9e2f6] dark:hover:bg-white/20 text-[#0f101a] dark:text-white'
                )}
              >
                <span>
                  {isGenerating && isSelected ? '시뮬레이션 중...' : '이 테마로 5게임 추출'}
                </span>
                <RainbowIconTile className="w-6 h-6 shadow-none" />
              </button>
            </div>
          );
        })}
      </div>

      {/* 추출기법 화면 한켠의 종합 백과사전 & 상세 해설서 코너 */}
      <StrategyGuideSection />
    </div>
  );
};
