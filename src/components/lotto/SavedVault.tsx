// src/components/lotto/SavedVault.tsx
// [Rainbow Style] 32px 화이트 카드 기반 내 번호 보관함(Vault)

'use client';

import React, { useState } from 'react';
import { useLottoStore } from '@/store/useLottoStore';
import { LottoBall } from './LottoBall';
import { Trash2, Copy, Check, ShieldCheck, Sparkles, Printer } from 'lucide-react';
import { RainbowIconTile } from './PresetCards';
import { TicketExportModal } from './TicketExportModal';
import { ScreenScaleControl } from '@/components/ui/ScreenScaleControl';

export const SavedVault: React.FC = () => {
  const { vault, removeFromVault, clearVault, setActiveTab, ballSize } = useLottoStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  const currentBallSize = ballSize === 'compact' ? 'sm' : ballSize === 'large' ? 'lg' : 'md';

  const handleCopy = (id: string, numbers: number[]) => {
    navigator.clipboard.writeText(numbers.join(', '));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (vault.length === 0) {
    return (
      <div className="p-12 text-center border-2 border-dashed border-[#c7c7c7] dark:border-white/10 rounded-[32px] bg-white dark:bg-[#121926] shadow-sm">
        <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-[#f1f3f6] dark:bg-white/5 flex items-center justify-center">
          <ShieldCheck className="w-8 h-8 text-[#ff8a00]" />
        </div>
        <h3 className="text-xl font-black text-[#0f101a] dark:text-white mb-2 font-rounded">
          보관함이 비어있습니다
        </h3>
        <p className="text-sm text-[#777885] dark:text-gray-400 max-w-sm mx-auto mb-6 leading-relaxed font-medium">
          추출된 추천 번호 중 마음에 드는 조합의 [보관] 버튼을 누르면 기기 로컬 저장소에 안전하게 영구 저장됩니다.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('generator')}
          className="btn-tangerine px-8 py-3.5 text-sm font-black inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>번호 생성기로 이동</span>
          <RainbowIconTile className="w-5 h-5 shadow-none" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#0f101a] dark:text-white flex items-center gap-2 font-rounded">
            <span>내 번호 보관함 (Vault)</span>
            <span className="text-xs px-3 py-1 rounded-full bg-[#f1f3f6] dark:bg-white/10 text-[#ff8a00] font-black">
              총 {vault.length}개 보관 중
            </span>
          </h2>
          <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">기기에 안전하게 로컬 암호화 보관됩니다.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTicketModalOpen(true)}
            className="px-4 py-2 rounded-[50px] bg-[#f1f3f6] dark:bg-white/10 hover:bg-[#e9e2f6] text-[#0f101a] dark:text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Printer className="w-3.5 h-3.5 text-[#ff54bb]" />
            <span>티켓 출력 (PNG / PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirm('보관함의 모든 번호를 삭제하시겠습니까?')) {
                clearVault();
              }
            }}
            className="px-4 py-2 rounded-[50px] bg-[#fff0f0] dark:bg-red-950/30 hover:bg-[#ffe0e0] text-[#ff4981] text-xs font-black flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>전체 비우기</span>
          </button>
        </div>
      </div>

      {/* 화면 배율 조절 바 */}
      <ScreenScaleControl variant="inline" />

      <div className="space-y-3 sm:space-y-3.5">
        {vault.map((item, idx) => {
          const isCopied = copiedId === item.id;

          return (
            <div
              key={item.id}
              className="p-3.5 sm:p-6 rounded-[28px] sm:rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 hover:border-[#c7c7c7] dark:hover:border-white/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                  <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#0f101a] dark:text-white text-xs sm:text-sm font-black flex items-center justify-center font-rounded shadow-sm shrink-0">
                    {idx + 1}
                  </span>

                  <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                    {item.numbers.map((num) => (
                      <LottoBall key={num} number={num} size={currentBallSize} />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.numbers)}
                    className="p-2.5 rounded-full bg-[#f1f3f6] dark:bg-white/10 hover:bg-[#e9e2f6] text-[#0f101a] dark:text-white transition-all shadow-sm"
                    title="번호 텍스트 복사"
                  >
                    {isCopied ? (
                      <Check className="w-4 h-4 text-[#34c759]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromVault(item.id)}
                    className="p-2.5 rounded-full bg-[#fff0f0] dark:bg-red-950/30 hover:bg-[#ffe0e0] text-[#ff4981] transition-all shadow-sm"
                    title="보관함에서 삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#f1f3f6] dark:border-white/10 flex flex-wrap items-center justify-between text-xs text-[#777885] dark:text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-[50px] bg-[#f1f3f6] dark:bg-white/10 text-[#0f101a] dark:text-white font-bold">
                    {item.presetName || '수리통계 추천'}
                  </span>
                  <span className="font-semibold">
                    합계: {item.metrics.sum} · AC: {item.metrics.acValue} · EV: {item.metrics.evScore}점
                  </span>
                </div>
                <span className="text-[11px] text-[#777885] dark:text-gray-400">
                  {new Date(item.createdAt).toLocaleDateString('ko-KR')} 보관
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 실물 로또 티켓 출력 모달 */}
      <TicketExportModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        games={vault}
        title="내 보관함 티켓"
      />
    </div>
  );
};
