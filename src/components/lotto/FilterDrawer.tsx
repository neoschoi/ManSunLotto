// src/components/lotto/FilterDrawer.tsx
// [Rainbow Style] 32px 곡률 화이트 카드 & 캔디 볼 매트릭스 필터 제어판

'use client';

import React, { useState } from 'react';
import { useLottoStore } from '@/store/useLottoStore';
import { LottoBall } from './LottoBall';
import { LottoNumber } from '@/types/lotto';
import { cn } from '@/lib/utils';
import { Sliders, Pin, Ban, RotateCcw, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { RainbowIconTile } from './PresetCards';

export const FilterDrawer: React.FC = () => {
  const {
    filter,
    setFilter,
    toggleFixedNumber,
    toggleExcludedNumber,
    resetFilter,
    generateNumbers,
    isGenerating,
  } = useLottoStore();

  const [isOpen, setIsOpen] = useState(false);
  const [ballSelectMode, setBallSelectMode] = useState<'fixed' | 'excluded'>('fixed');

  const handleBallClick = (num: LottoNumber) => {
    if (ballSelectMode === 'fixed') {
      toggleFixedNumber(num);
    } else {
      toggleExcludedNumber(num);
    }
  };

  const handleOddToggle = (count: number) => {
    const current = filter.allowedOddCounts;
    const next = current.includes(count)
      ? current.filter((c) => c !== count)
      : [...current, count].sort();
    if (next.length > 0) {
      setFilter({ allowedOddCounts: next });
    }
  };

  return (
    <div className="bg-white dark:bg-[#121926] border-2 border-[#f1f3f6] dark:border-white/10 rounded-[32px] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all">
      {/* 아코디언 헤더 */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="p-5 sm:p-6 flex items-center justify-between cursor-pointer hover:bg-[#f8f9fb] dark:hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#ff8a00]">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-[#0f101a] dark:text-white flex items-center gap-2 font-rounded">
              <span>전문가 정밀 필터 & 고정/제외수 볼 매트릭스</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f3f6] dark:bg-white/10 text-[#777885] dark:text-gray-400 font-bold">
                25개 파라미터
              </span>
            </h3>
            <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">
              고정수 {filter.fixedNumbers.length}개 / 제외수 {filter.excludedNumbers.length}개 설정됨
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetFilter();
            }}
            className="p-2 rounded-full text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white hover:bg-[#f1f3f6] dark:hover:bg-white/10 transition-colors"
            title="필터 기본값 초기화"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-full bg-[#f1f3f6] dark:bg-white/10 flex items-center justify-center text-[#0f101a] dark:text-white">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="p-6 border-t border-[#f1f3f6] dark:border-white/10 space-y-6 bg-[#fafbfe] dark:bg-[#0B0F19]">
          {/* 1. 고정수/제외수 볼 매트릭스 */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#0f101a] dark:text-white">볼 선택 모드:</span>
                <div className="inline-flex rounded-[50px] p-1 bg-[#f1f3f6] dark:bg-white/10">
                  <button
                    type="button"
                    onClick={() => setBallSelectMode('fixed')}
                    className={cn(
                      'px-4 py-1.5 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all',
                      ballSelectMode === 'fixed'
                        ? 'bg-[#34c759] text-white shadow-sm'
                        : 'text-[#777885] hover:text-[#0f101a]'
                    )}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>고정수 ({filter.fixedNumbers.length}/5)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBallSelectMode('excluded')}
                    className={cn(
                      'px-4 py-1.5 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all',
                      ballSelectMode === 'excluded'
                        ? 'bg-[#ff4981] text-white shadow-sm'
                        : 'text-[#777885] hover:text-[#0f101a]'
                    )}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>제외수 ({filter.excludedNumbers.length}/35)</span>
                  </button>
                </div>
              </div>

              <span className="text-xs text-[#777885] dark:text-gray-400">번호 볼을 눌러 고정수 또는 제외수로 지정하세요</span>
            </div>

            {/* 45개 볼 그리드 */}
            <div className="p-4 bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 rounded-[28px] shadow-sm">
              <div className="grid grid-cols-5 sm:grid-cols-9 md:grid-cols-9 gap-2.5 justify-items-center">
                {Array.from({ length: 45 }, (_, i) => {
                  const num = (i + 1) as LottoNumber;
                  const isFixed = filter.fixedNumbers.includes(num);
                  const isExcluded = filter.excludedNumbers.includes(num);
                  const status = isFixed ? 'fixed' : isExcluded ? 'excluded' : 'default';

                  return (
                    <LottoBall
                      key={num}
                      number={num}
                      size="sm"
                      status={status}
                      interactive
                      onClick={() => handleBallClick(num)}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. 슬라이더 & 필터 제어판 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* 왼쪽: 기하학적 & 산술 필터 */}
            <div className="space-y-4 p-5 bg-white dark:bg-[#121926] rounded-[28px] border border-[#f1f3f6] dark:border-white/10 shadow-sm">
              <h4 className="text-xs font-black text-[#ff8a00] tracking-wider uppercase font-rounded">
                산술 및 구간 필터
              </h4>

              {/* 총합 범위 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">총합 범위 (Sum Range)</span>
                  <span className="text-[#ff8a00]">
                    {filter.sumRange[0]} ~ {filter.sumRange[1]} (이론 평균 138)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min="60"
                    max="140"
                    value={filter.sumRange[0]}
                    onChange={(e) =>
                      setFilter({ sumRange: [Number(e.target.value), filter.sumRange[1]] })
                    }
                    className="w-full accent-[#ff8a00]"
                  />
                  <input
                    type="range"
                    min="140"
                    max="220"
                    value={filter.sumRange[1]}
                    onChange={(e) =>
                      setFilter({ sumRange: [filter.sumRange[0], Number(e.target.value)] })
                    }
                    className="w-full accent-[#ff8a00]"
                  />
                </div>
              </div>

              {/* AC 복잡도 최소값 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">산술 복잡도 (AC 최소값)</span>
                  <span className="text-[#ff8a00]">AC ≥ {filter.acRange[0]}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={filter.acRange[0]}
                  onChange={(e) => setFilter({ acRange: [Number(e.target.value), 10] })}
                  className="w-full accent-[#ff8a00]"
                />
              </div>

              {/* 섀넌 엔트로피 최소값 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">구간 섀넌 엔트로피 최소</span>
                  <span className="text-[#34c759]">H ≥ {filter.minEntropy}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2.3"
                  step="0.1"
                  value={filter.minEntropy}
                  onChange={(e) => setFilter({ minEntropy: Number(e.target.value) })}
                  className="w-full accent-[#34c759]"
                />
              </div>

              {/* 홀짝 비율 선택기 */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0f101a] dark:text-white block">허용 홀수 개수</span>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6].map((cnt) => {
                    const active = filter.allowedOddCounts.includes(cnt);
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => handleOddToggle(cnt)}
                        className={cn(
                          'flex-1 py-1.5 text-xs font-black rounded-[50px] transition-all',
                          active
                            ? 'bg-[#0f101a] dark:bg-white text-white dark:text-[#0f101a] shadow-sm'
                            : 'bg-[#f1f3f6] dark:bg-white/10 text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white'
                        )}
                      >
                        {cnt}개
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 오른쪽: 시계열 & 고급 가중치 모델 */}
            <div className="space-y-4 p-5 bg-white dark:bg-[#121926] rounded-[28px] border border-[#f1f3f6] dark:border-white/10 shadow-sm">
              <h4 className="text-xs font-black text-[#ff54bb] tracking-wider uppercase font-rounded">
                시계열 예측 & EV 최적화 모델
              </h4>

              {/* 핫콜드 / 평균회귀 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">핫/콜드 밸런스</span>
                  <span className="text-[#ff54bb]">
                    {filter.weights.hotColdBalance < 0
                      ? `장기미출현 임박도 (${filter.weights.hotColdBalance.toFixed(1)})`
                      : filter.weights.hotColdBalance > 0
                      ? `핫넘버 모멘텀 (+${filter.weights.hotColdBalance.toFixed(1)})`
                      : '중립 (0.0)'}
                  </span>
                </div>
                <input
                  type="range"
                  min="-1.0"
                  max="1.0"
                  step="0.1"
                  value={filter.weights.hotColdBalance}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      weights: { ...prev.weights, hotColdBalance: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#ff54bb]"
                />
              </div>

              {/* 마르코프 전이 행렬 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">마르코프 전이 가중치</span>
                  <span className="text-[#5ac8fa]">
                    {filter.weights.markovTransition.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.1"
                  value={filter.weights.markovTransition}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      weights: { ...prev.weights, markovTransition: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#5ac8fa]"
                />
              </div>

              {/* 1등 독식(EV) 최적화 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#0f101a] dark:text-white">1등 독식(EV) 최적화</span>
                  <span className="text-[#34c759]">
                    {filter.weights.evOptimization.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.1"
                  value={filter.weights.evOptimization}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      weights: { ...prev.weights, evOptimization: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#34c759]"
                />
              </div>

              {/* 무작위성 런 검정 토글 */}
              <label className="flex items-center gap-3 p-3 rounded-2xl bg-[#f1f3f6] dark:bg-white/5 cursor-pointer hover:bg-[#e9e2f6] dark:hover:bg-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={filter.requireRunsTestPass}
                  onChange={(e) => setFilter({ requireRunsTestPass: e.target.checked })}
                  className="w-4 h-4 rounded text-[#ff8a00] focus:ring-0 accent-[#ff8a00]"
                />
                <div className="text-xs">
                  <span className="font-extrabold text-[#0f101a] dark:text-white block">런 검정(무작위성) 강제</span>
                  <span className="text-[#777885] dark:text-gray-400 text-[11px]">
                    인위적 쏠림 및 기계적 교차 패턴을 원천 필터링
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* 하단 추출 액션 버튼 */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => generateNumbers(5, '사용자 맞춤 필터')}
              className="btn-tangerine px-8 py-3.5 text-sm font-black flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{isGenerating ? '시뮬레이션 중...' : '맞춤 필터 적용 및 5게임 생성'}</span>
              <RainbowIconTile className="w-5 h-5 shadow-none" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
