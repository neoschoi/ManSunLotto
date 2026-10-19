// src/components/ui/ScreenScaleControl.tsx
// [ScreenScaleControl] 모바일 및 데스크톱 화면 크기·글자·로또볼 배율 확대/축소 컨트롤러

'use client';

import React from 'react';
import { useLottoStore, BallSizePreference } from '@/store/useLottoStore';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';

interface ScreenScaleControlProps {
  variant?: 'compact' | 'inline';
  className?: string;
}

export const ScreenScaleControl: React.FC<ScreenScaleControlProps> = ({
  variant = 'inline',
  className = '',
}) => {
  const {
    screenScale,
    ballSize,
    setBallSize,
    zoomIn,
    zoomOut,
    resetScale,
  } = useLottoStore();

  const percentage = Math.round((screenScale || 1.0) * 100);

  // 3단계 빠른 선택 프리셋
  const presets: { label: string; size: BallSizePreference; pct: string }[] = [
    { label: '작게', size: 'compact', pct: '85%' },
    { label: '보통', size: 'standard', pct: '100%' },
    { label: '크게', size: 'large', pct: '115%' },
  ];

  if (variant === 'compact') {
    return (
      <div
        className={`inline-flex items-center gap-0.5 sm:gap-1 bg-[#f1f3f6] dark:bg-white/10 rounded-full p-1 text-xs shadow-sm shrink-0 whitespace-nowrap ${className}`}
        role="group"
        aria-label="화면 크기 조절"
      >
        <button
          type="button"
          onClick={zoomOut}
          disabled={percentage <= 75}
          title="화면 축소 (더 작게)"
          aria-label="화면 축소"
          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-white/20 text-[#0f101a] dark:text-white transition-all disabled:opacity-30 active:scale-95"
        >
          <ZoomOut className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </button>

        <button
          type="button"
          onClick={resetScale}
          title="기본 배율(100%)로 복구"
          aria-label="기본 크기 복구"
          className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-[#ff8a00] hover:underline"
        >
          {percentage}%
        </button>

        <button
          type="button"
          onClick={zoomIn}
          disabled={percentage >= 130}
          title="화면 확대 (더 크게)"
          aria-label="화면 확대"
          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-white/20 text-[#0f101a] dark:text-white transition-all disabled:opacity-30 active:scale-95"
        >
          <ZoomIn className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </button>
      </div>
    );
  }

  // inline variant (추천 조합 및 보관함 상단에 배치되는 배율 조절 바)
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-2xl bg-[#f8fafc] dark:bg-[#162032] border border-[#e2e8f0] dark:border-white/10 shadow-sm transition-all ${className}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-xs font-black text-[#0f101a] dark:text-gray-200 flex items-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5 text-[#ff8a00]" />
          <span>화면·번호 크기:</span>
        </span>

        {/* 3단 퀵 프리셋 탭 */}
        <div className="inline-flex rounded-full bg-white dark:bg-[#0B0F19] p-0.5 border border-[#e2e8f0] dark:border-white/10 shadow-inner">
          {presets.map((p) => {
            const isActive = ballSize === p.size;
            return (
              <button
                key={p.size}
                type="button"
                onClick={() => setBallSize(p.size)}
                className={`px-3 py-1 rounded-full text-xs font-black transition-all ${
                  isActive
                    ? 'bg-[#ff8a00] text-white shadow-sm scale-105'
                    : 'text-[#777885] dark:text-gray-300 hover:text-[#0f101a] dark:hover:text-white'
                }`}
              >
                <span>{p.label}</span>
                <span className="text-[10px] ml-1 opacity-80 font-normal">
                  ({p.pct})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 미세 확대/축소 버튼 및 현재 배율 */}
      <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
        <button
          type="button"
          onClick={zoomOut}
          disabled={percentage <= 75}
          title="5% 축소"
          className="w-7 h-7 rounded-lg bg-white dark:bg-[#0B0F19] border border-[#e2e8f0] dark:border-white/10 flex items-center justify-center text-[#0f101a] dark:text-white hover:bg-[#f1f3f6] dark:hover:bg-white/10 text-xs font-bold disabled:opacity-30 shadow-sm active:scale-95 transition-all"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <span className="text-xs font-black min-w-[44px] text-center text-[#0f101a] dark:text-white font-rounded">
          {percentage}%
        </span>

        <button
          type="button"
          onClick={zoomIn}
          disabled={percentage >= 130}
          title="5% 확대"
          className="w-7 h-7 rounded-lg bg-white dark:bg-[#0B0F19] border border-[#e2e8f0] dark:border-white/10 flex items-center justify-center text-[#0f101a] dark:text-white hover:bg-[#f1f3f6] dark:hover:bg-white/10 text-xs font-bold disabled:opacity-30 shadow-sm active:scale-95 transition-all"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        {percentage !== 100 && (
          <button
            type="button"
            onClick={resetScale}
            title="기본 배율(100%)로 복구"
            className="p-1.5 rounded-lg text-[#777885] dark:text-gray-400 hover:text-[#ff4981] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
