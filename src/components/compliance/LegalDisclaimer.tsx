// src/components/compliance/LegalDisclaimer.tsx
// 법적 면책 고지 푸터

import React from 'react';

export const LegalDisclaimer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] py-6 px-4 text-xs text-slate-500 dark:text-slate-400">
      <div className="max-w-5xl mx-auto space-y-2.5">
        <p className="text-[11px] leading-relaxed">
          로또 6/45는 매회 독립시행 무작위 추첨(확률 1/8,145,060)이며, 본 서비스는 통계 분석 참고용 시뮬레이터로 당첨을 보장하지 않습니다. 건전한 여가 범위 내에서 이용해 주세요.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
          <div className="flex items-center gap-2">
            <img
              src="/malcha-logo.webp"
              alt="malcha lotto"
              className="w-5 h-5 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="font-bold text-slate-700 dark:text-slate-200">
              malcha lotto
            </span>
          </div>
          <span>동행복권 공공 통계 데이터 연동 · 만 19세 이상 이용</span>
        </div>
      </div>
    </footer>
  );
};
