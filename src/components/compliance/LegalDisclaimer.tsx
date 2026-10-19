// src/components/compliance/LegalDisclaimer.tsx
// [Rainbow Style] 클라우드 그레이 배경의 앱스토어/스토어 심사 법적 면책 고지 배너

import React from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { RainbowIconTile } from '../lotto/PresetCards';

export const LegalDisclaimer: React.FC = () => {
  return (
    <footer className="border-t border-[#f1f3f6] dark:border-white/10 bg-[#f8f9fb] dark:bg-[#0B0F19] py-10 px-4 text-xs text-[#777885] dark:text-gray-400 transition-colors">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="p-6 rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 shadow-sm flex items-start gap-4">
          <div className="p-2.5 rounded-2xl bg-[#fff2e5] dark:bg-amber-950/40 text-[#ff8a00] shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <span className="font-extrabold text-[#0f101a] dark:text-white block font-rounded text-sm">
              공식 법적 고지 및 사행성 방지 면책조항 (Compliance)
            </span>
            <p className="text-xs text-[#777885] dark:text-gray-400 leading-relaxed font-medium">
              로또 6/45는 매회 독립시행 무작위 물리 추첨 게임(당첨 확률 1/8,145,060 동일)입니다. 본
              앱은 과거 누적 통계 데이터 분포를 연구·분석하는 통계학적 시뮬레이션 유틸리티일 뿐이며,
              미래 추첨의 당첨을 결코 보장하거나 확약하지 않습니다. 과도한 복권 구매는 도박중독으로
              이어질 수 있으므로 건전한 여가 문화 범위 내에서 소액으로 즐기시길 권장합니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#777885] dark:text-gray-400 px-2 font-medium">
          <div className="flex items-center gap-2">
            <RainbowIconTile className="w-6 h-6 shadow-none" />
            <span className="font-extrabold text-[#0f101a] dark:text-white font-rounded">
              ManSunLotto (만선로또) Quantitative App
            </span>
          </div>
          <span>동행복권 공공 통계 데이터 연동 · 청소년 보호법 준수</span>
        </div>
      </div>
    </footer>
  );
};
