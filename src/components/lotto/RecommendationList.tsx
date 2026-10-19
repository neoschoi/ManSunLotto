// src/components/lotto/RecommendationList.tsx
// [Rainbow Style] 32px 화이트 카드 & 캔디 볼 & 핫핑크/텐저린 CTA & 티켓 출력

'use client';

import React, { useState } from 'react';
import { useLottoStore } from '@/store/useLottoStore';
import { LottoBall } from './LottoBall';
import { Bookmark, BookmarkCheck, RotateCw, Ticket } from 'lucide-react';
import { RainbowIconTile } from './PresetCards';
import { TicketExportModal } from './TicketExportModal';
import { ScreenScaleControl } from '@/components/ui/ScreenScaleControl';

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export const RecommendationList: React.FC = () => {
  const { recommendations, vault, addToVault, isGenerating, generateNumbers, ballSize } =
    useLottoStore();
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const currentBallSize = ballSize === 'compact' ? 'sm' : ballSize === 'large' ? 'lg' : 'md';

  if (recommendations.length === 0) {
    return (
      <div className="p-12 text-center border-2 border-dashed border-[#c7c7c7] dark:border-[#1F293D] rounded-[32px] bg-white dark:bg-[#121926] shadow-sm">
        <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-[#f1f3f6] dark:bg-[#162032] flex items-center justify-center">
          <RainbowIconTile className="w-10 h-10 shadow-none" />
        </div>
        <h3 className="text-xl font-black text-[#0f101a] dark:text-white mb-2 font-rounded">
          생성된 조합이 아직 없습니다
        </h3>
        <p className="text-sm text-[#777885] dark:text-gray-400 max-w-sm mx-auto mb-6 leading-relaxed">
          상단의 6대 수리통계 원클릭 테마를 누르거나 아래 버튼을 클릭하여 814만 조합 중 엄선된 5게임을 추출하세요.
        </p>
        <button
          type="button"
          disabled={isGenerating}
          onClick={() => generateNumbers(5)}
          className="btn-tangerine px-8 py-3.5 text-sm font-black inline-flex items-center gap-2"
        >
          <span>{isGenerating ? '시뮬레이션 중...' : '지금 5게임 자동 추출하기'}</span>
          <RainbowIconTile className="w-5 h-5 shadow-none" />
        </button>
      </div>
    );
  }

  const handleSaveAll = () => {
    recommendations.forEach((item) => addToVault(item));
  };

  return (
    <>
      <div className="space-y-4">
        {/* 상단 컨트롤 바 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[#0f101a] dark:text-white flex items-center gap-2 font-rounded">
              <span>추천 로또 6/45 조합 패키지</span>
              <span className="text-xs px-3 py-1 rounded-full bg-[#e8fbf0] dark:bg-emerald-950/60 text-[#199d52] dark:text-emerald-400 font-black">
                {recommendations.length}게임
              </span>
            </h2>
            <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">
              {recommendations[0]?.presetName || '수리통계 최적화'} 기반 몬테카를로 검증 완료
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 티켓 출력 (PNG / PDF) 버튼 */}
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="px-4 py-2.5 rounded-[50px] bg-[#fff2e5] dark:bg-amber-950/50 hover:bg-[#ffe5cc] text-[#ff8a00] border border-[#ff8a00]/30 text-xs font-black flex items-center gap-2 shadow-sm transition-all"
            >
              <Ticket className="w-4 h-4" />
              <span>티켓 출력 (PNG / PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-2.5 rounded-[50px] bg-white dark:bg-[#121926] border border-[#c7c7c7] dark:border-[#1F293D] text-xs font-extrabold text-[#0f101a] dark:text-gray-200 hover:bg-[#f1f3f6] dark:hover:bg-[#162032] flex items-center gap-2 shadow-sm transition-all"
            >
              <BookmarkCheck className="w-4 h-4 text-[#ff54bb]" />
              <span>전체 보관</span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => generateNumbers(5)}
              className="btn-hotpink px-5 py-2.5 text-xs font-black flex items-center gap-2 shadow-sm"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>재추출</span>
              <RainbowIconTile className="w-4 h-4 shadow-none" />
            </button>
          </div>
        </div>

        {/* 화면 크기 / 볼 크기 배율 조절 바 */}
        <ScreenScaleControl variant="inline" />

        {/* 조합 카드 목록 */}
        <div className="space-y-3 sm:space-y-3.5">
          {recommendations.map((item, idx) => {
            const isSaved = vault.some((v) => v.id === item.id);
            const { metrics, backtest } = item;

            return (
              <div
                key={item.id}
                className="p-3.5 sm:p-6 rounded-[28px] sm:rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-[#1F293D] hover:border-[#c7c7c7] dark:hover:border-gray-700 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                  {/* 왼쪽: 알파벳 인덱스 및 6개 캔디 볼 */}
                  <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl bg-[#f1f3f6] dark:bg-[#162032] text-[#0f101a] dark:text-gray-200 text-xs sm:text-sm font-black flex items-center justify-center font-rounded shadow-sm shrink-0">
                      {ROW_LABELS[idx] || idx + 1}
                    </span>

                    <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-0.5">
                      {item.numbers.map((num) => (
                        <LottoBall key={num} number={num} size={currentBallSize} />
                      ))}
                    </div>
                  </div>

                  {/* 오른쪽: 보관함 저장 버튼 */}
                  <div className="flex items-center justify-end shrink-0">
                    <button
                      type="button"
                      onClick={() => addToVault(item)}
                      disabled={isSaved}
                      className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all ${
                        isSaved
                          ? 'bg-[#e8fbf0] dark:bg-emerald-950/60 text-[#199d52] dark:text-emerald-400 border border-[#a2ecd0] dark:border-emerald-800 cursor-default'
                          : 'bg-[#f1f3f6] dark:bg-[#162032] hover:bg-[#ffe6f4] text-[#0f101a] dark:text-gray-200 hover:text-[#ff54bb]'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="w-4 h-4 text-[#199d52]" />
                          <span>보관됨</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" />
                          <span>보관</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 하단: 다변량 지표 & 백테스팅 배지 */}
                <div className="mt-4 pt-3.5 border-t border-[#f1f3f6] dark:border-[#1F293D] flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-3 py-1 rounded-[50px] bg-[#f1f3f6] dark:bg-[#162032] text-[#0f101a] dark:text-gray-200 font-black">
                    합계: {metrics.sum}
                  </span>
                  <span className="px-3 py-1 rounded-[50px] bg-[#fff6e5] dark:bg-amber-950/40 text-[#ff8a00] font-black">
                    AC {metrics.acValue}
                  </span>
                  <span className="px-3 py-1 rounded-[50px] bg-[#e6f7ff] dark:bg-blue-950/40 text-[#0288d1] dark:text-sky-300 font-black">
                    엔트로피 {metrics.shannonEntropy}
                  </span>
                  <span className="px-3 py-1 rounded-[50px] bg-[#f4e8ff] dark:bg-purple-950/40 text-[#7b1fa2] dark:text-purple-300 font-black">
                    홀짝 {metrics.oddCount}:{6 - metrics.oddCount}
                  </span>
                  <span className="px-3 py-1 rounded-[50px] bg-[#e8fbf0] dark:bg-emerald-950/40 text-[#199d52] dark:text-emerald-300 font-black">
                    기댓값 {metrics.evScore}점
                  </span>
                  {metrics.runsTestPassed && (
                    <span className="px-3 py-1 rounded-[50px] bg-[#e1f5fe] dark:bg-cyan-950/40 text-[#0277bd] dark:text-cyan-300 font-bold">
                      ✓ 런검정
                    </span>
                  )}

                  {/* 역대 백테스팅 매칭 내역 */}
                  <div className="ml-auto text-xs text-[#777885] dark:text-gray-400 flex items-center gap-1.5 font-medium">
                    <span className="text-[#0f101a] dark:text-gray-200 font-bold">역대 당첨 실적:</span>
                    {backtest.rank1Count > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ff4981] text-white font-black text-[11px]">
                        1등 {backtest.rank1Count}회
                      </span>
                    )}
                    {backtest.rank2Count > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ff8a00] text-white font-black text-[11px]">
                        2등 {backtest.rank2Count}회
                      </span>
                    )}
                    {backtest.rank3Count > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ffcc00] text-[#0f101a] font-black text-[11px]">
                        3등 {backtest.rank3Count}회
                      </span>
                    )}
                    <span className="font-semibold">
                      4등 {backtest.rank4Count}회 · 5등 {backtest.rank5Count}회
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 티켓 출력 모달 */}
      <TicketExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        games={recommendations}
        title={recommendations[0]?.presetName || '수리통계 최적화 추천'}
      />
    </>
  );
};
