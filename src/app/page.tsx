// src/app/page.tsx
// [ManSunLotto] 만선의 기쁨과 행운! Mobile-First & Rainbow 캔디 대시보드

'use client';

import React, { useEffect } from 'react';
import { useLottoStore } from '@/store/useLottoStore';
import { HISTORICAL_DRAWS } from '@/data/historicalDraws';
import { LottoBall } from '@/components/lotto/LottoBall';
import { PresetCards, RainbowIconTile } from '@/components/lotto/PresetCards';
import { FilterDrawer } from '@/components/lotto/FilterDrawer';
import { RecommendationList } from '@/components/lotto/RecommendationList';
import { SavedVault } from '@/components/lotto/SavedVault';
import { LottoCharts } from '@/components/charts/LottoCharts';
import { LegalDisclaimer } from '@/components/compliance/LegalDisclaimer';
import { ScreenScaleControl } from '@/components/ui/ScreenScaleControl';
import { formatKoreanWon } from '@/lib/utils';
import { Sparkles, BarChart2, ShieldCheck, Zap, Sun, Moon } from 'lucide-react';

export default function HomePage() {
  const {
    activeTab,
    setActiveTab,
    recommendations,
    generateNumbers,
    theme,
    toggleTheme,
    vault,
    screenScale,
  } = useLottoStore();
  const latestDraw = HISTORICAL_DRAWS[0];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // 화면 배율(Zoom) 브라우저 루트 스타일에 동기화
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const zoomVal = screenScale ? String(screenScale) : '1.0';
      (document.documentElement.style as any).zoom = zoomVal;
    }
  }, [screenScale]);

  useEffect(() => {
    if (recommendations.length === 0) {
      generateNumbers(5, '다변량 퀀트 최적화');
    }
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] text-[#0f101a] dark:text-[#f3f4f6] flex flex-col justify-between selection:bg-[#ff8a00] selection:text-white font-rounded transition-colors duration-200">
      {/* 1. 상단 스티키 헤더 */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md border-b border-[#f1f3f6] dark:border-white/10 transition-colors">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* 브랜드 로고 (ManSunLotto 3D 앱 아이콘) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-2xl overflow-hidden shadow-md shrink-0 border border-amber-200/50 dark:border-white/10">
              <img
                src="/mansun-icon.png"
                alt="ManSunLotto"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="shrink-0">
              <h1 className="text-base sm:text-xl font-black tracking-tight text-[#0f101a] dark:text-white flex items-center gap-1.5 font-rounded whitespace-nowrap">
                <span>ManSunLotto</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#fff2e5] dark:bg-amber-950/40 text-[#ff8a00] font-black shrink-0">
                  만선 v2.5
                </span>
              </h1>
              <p className="text-[10px] sm:text-[11px] text-[#777885] dark:text-gray-400 font-semibold whitespace-nowrap">
                만선의 기쁨과 행운! 814만 수리통계 예측 엔진
              </p>
            </div>
          </div>

          {/* 최신 회차 당첨번호 퀵 캡슐 (xl 이상 와이드 화면에서만 여유 있게 노출) */}
          <div className="hidden xl:flex items-center gap-3 px-3.5 py-1.5 rounded-[50px] bg-[#f1f3f6] dark:bg-white/5 text-xs shadow-inner shrink-0 whitespace-nowrap">
            <div className="text-right shrink-0 whitespace-nowrap leading-tight">
              <span className="text-[#0f101a] dark:text-gray-200 font-extrabold whitespace-nowrap block text-[11px]">
                최신 {latestDraw.drwNo}회차
              </span>
              <span className="text-[10px] text-[#ff8a00] font-black whitespace-nowrap block">
                1등 {formatKoreanWon(latestDraw.firstWinamnt)}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {latestDraw.numbers.map((n) => (
                <LottoBall key={n} number={n} size="xs" />
              ))}
              <span className="text-[#777885] dark:text-gray-400 font-bold mx-0.5 text-xs">+</span>
              <LottoBall number={latestDraw.bnusNo} size="xs" />
            </div>
          </div>

          {/* 데스크톱 알약 탭 & 다크모드 & 줌 토글 버튼 (글자 짤림 방지 whitespace-nowrap 적용) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <nav className="hidden md:inline-flex rounded-[50px] p-1 bg-[#f1f3f6] dark:bg-white/5 shrink-0 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setActiveTab('generator')}
                className={`px-3 sm:px-3.5 py-1.5 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'generator'
                    ? 'bg-white dark:bg-white/15 text-[#0f101a] dark:text-white shadow-sm'
                    : 'text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ff8a00] shrink-0" />
                <span className="whitespace-nowrap">번호 생성</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stats')}
                className={`px-3 sm:px-3.5 py-1.5 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'stats'
                    ? 'bg-white dark:bg-white/15 text-[#0f101a] dark:text-white shadow-sm'
                    : 'text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5 text-[#ff54bb] shrink-0" />
                <span className="whitespace-nowrap">통계 분석</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vault')}
                className={`px-3 sm:px-3.5 py-1.5 rounded-[50px] text-xs font-black flex items-center gap-1.5 transition-all relative whitespace-nowrap shrink-0 ${
                  activeTab === 'vault'
                    ? 'bg-white dark:bg-white/15 text-[#0f101a] dark:text-white shadow-sm'
                    : 'text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#34c759] shrink-0" />
                <span className="whitespace-nowrap">내 보관함</span>
                {vault.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-[#ff4981] text-white text-[9px] font-black shrink-0">
                    {vault.length}
                  </span>
                )}
              </button>
            </nav>

            {/* 화면 크기 축소/확대 컴팩트 조절기 */}
            <div className="shrink-0">
              <ScreenScaleControl variant="compact" />
            </div>

            {/* 다크모드 / 라이트모드 전환 토글 알약 버튼 */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 rounded-full bg-[#f1f3f6] dark:bg-white/10 hover:bg-[#e9e2f6] dark:hover:bg-white/20 text-[#0f101a] dark:text-white transition-all shadow-sm flex items-center justify-center shrink-0"
              title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              aria-label="테마 전환"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#ff8a00] animate-spin-slow" />
              ) : (
                <Moon className="w-4 h-4 text-[#777885]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 2. 모바일 전용 상단 최신 당첨번호 퀵 바 */}
      <div className="lg:hidden px-4 pt-3 pb-1 bg-[#fafbfe] dark:bg-[#0B0F19]/60 border-b border-[#f1f3f6] dark:border-white/5">
        <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-black text-[#ff8a00]">
              {latestDraw.drwNo}회 당첨:
            </span>
          </div>
          <div className="flex items-center gap-1">
            {latestDraw.numbers.map((n) => (
              <LottoBall key={n} number={n} size="xs" />
            ))}
            <span className="text-[10px] text-[#777885] dark:text-gray-400 font-bold mx-0.5">+</span>
            <LottoBall number={latestDraw.bnusNo} size="xs" />
          </div>
        </div>
      </div>

      {/* 3. ManSunLotto 3D 비주얼 히어로 섹션 */}
      {activeTab === 'generator' && (
        <section className="relative overflow-hidden pt-6 pb-8 sm:pt-8 sm:pb-10 px-4 bg-[radial-gradient(94.9%_94.9%_at_50%_100%,#94ffe8_0%,#e9e2f6_35%,#ffffff_100%)] dark:bg-[radial-gradient(94.9%_94.9%_at_50%_100%,rgba(148,255,232,0.12)_0%,rgba(233,226,246,0.06)_35%,#0B0F19_100%)] border-b border-[#f1f3f6] dark:border-white/10 transition-colors">
          <div className="max-w-4xl mx-auto text-center space-y-4">
            {/* 3D 행운의 만선 배(Full Ship) 모바일 맞춤 히어로 아트워크 */}
            <div className="relative mx-auto w-full max-w-[320px] sm:max-w-md rounded-[28px] sm:rounded-[32px] overflow-hidden shadow-2xl border-2 border-white/80 dark:border-white/10 group">
              <img
                src="/mansun-hero.png"
                alt="만선의 기쁨 - 행운의 만선 배와 황금 로또볼"
                className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-end justify-between p-3.5 sm:p-4">
                <span className="text-white text-[11px] sm:text-xs font-black px-3 py-1 rounded-full bg-[#ff8a00]/90 backdrop-blur-md shadow">
                  🚢 만선(滿船)의 행운을 싣고 출항
                </span>
                <span className="text-white/90 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md">
                  실제 1246회 실데이터 학습
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/90 dark:bg-white/10 shadow-sm text-xs font-black text-[#ff8a00] border border-white dark:border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-[#ff8a00]" />
              <span>최근 50회차 실증 1위 가중치 (Golden Ratio) 탑재</span>
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[#0f101a] dark:text-white tracking-tight font-rounded leading-tight">
              만선의 행운을 담은 <span className="text-[#ff8a00]">황금 비율</span>로<br />
              다음 회차 6/45 조합을 추출하세요
            </h2>

            <p className="text-xs sm:text-sm text-[#777885] dark:text-gray-300 max-w-xl mx-auto font-medium leading-relaxed px-2">
              1회차부터 1246회차까지 전회차 실데이터 학습. 포아송 평균회귀, 마르코프 체인,
              814만 조합 비트마스킹 백테스팅으로 완성된 퀀트 시뮬레이터입니다.
            </p>

            {/* Rainbow 듀오 CTA 버튼 (Tangerine + Hot Pink) */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={() => generateNumbers(5, '다변량 퀀트 최적화')}
                className="btn-tangerine px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-black flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                <span>골든 레이시오 5게임 추출</span>
                <RainbowIconTile className="w-4 h-4 sm:w-5 sm:h-5 shadow-none" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('stats')}
                className="btn-hotpink px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-black flex items-center gap-2"
              >
                <BarChart2 className="w-4 h-4" />
                <span>50회 백테스트 랭킹</span>
                <RainbowIconTile className="w-4 h-4 sm:w-5 sm:h-5 shadow-none" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. 메인 콘텐츠 영역 (모바일 하단 탭바 여백 pb-28 적용) */}
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-8 w-full flex-1 pb-28 md:pb-10">
        {activeTab === 'generator' && (
          <div className="space-y-6 sm:space-y-8">
            <PresetCards />
            <FilterDrawer />
            <RecommendationList />
          </div>
        )}

        {activeTab === 'stats' && <LottoCharts />}

        {activeTab === 'vault' && <SavedVault />}
      </main>

      {/* 5. 법적 컴플라이언스 및 면책조항 푸터 */}
      <div className="pb-20 md:pb-0">
        <LegalDisclaimer />
      </div>

      {/* 6. 모바일 전용 스티키 하단 네비게이션 바 (Mobile Bottom Navigation Bar) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-lg border-t border-[#f1f3f6] dark:border-white/10 px-6 py-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-[0_-8px_25px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-around max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`flex flex-col items-center gap-1 py-1 transition-all ${
              activeTab === 'generator'
                ? 'text-[#ff8a00] font-black scale-105'
                : 'text-[#777885] dark:text-gray-400 font-bold'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[10px]">번호 생성</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`flex flex-col items-center gap-1 py-1 transition-all ${
              activeTab === 'stats'
                ? 'text-[#ff54bb] font-black scale-105'
                : 'text-[#777885] dark:text-gray-400 font-bold'
            }`}
          >
            <BarChart2 className="w-5 h-5" />
            <span className="text-[10px]">통계 분석</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`flex flex-col items-center gap-1 py-1 transition-all relative ${
              activeTab === 'vault'
                ? 'text-[#34c759] font-black scale-105'
                : 'text-[#777885] dark:text-gray-400 font-bold'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
            <span className="text-[10px]">내 보관함</span>
            {vault.length > 0 && (
              <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full bg-[#ff4981] text-white text-[9px] font-black shadow-sm">
                {vault.length}
              </span>
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
