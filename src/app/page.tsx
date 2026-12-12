// src/app/page.tsx
// [ManSunLotto v3.0 AI] 차분하고 간결한 퀀트 AI 로또 대시보드

'use client';

import React, { useEffect, useState } from 'react';
import { useLottoStore } from '@/store/useLottoStore';
import { HISTORICAL_DRAWS } from '@/data/historicalDraws';
import { LottoBall } from '@/components/lotto/LottoBall';
import { PresetCards } from '@/components/lotto/PresetCards';
import { FilterDrawer } from '@/components/lotto/FilterDrawer';
import { RecommendationList } from '@/components/lotto/RecommendationList';
import { SavedVault } from '@/components/lotto/SavedVault';
import { LottoCharts } from '@/components/charts/LottoCharts';
import { AIRecommendationStudio } from '@/components/ai/AIRecommendationStudio';
import { WinnerSearchTab } from '@/components/lotto/WinnerSearchTab';
import { LegalDisclaimer } from '@/components/compliance/LegalDisclaimer';
import { formatKoreanWon } from '@/lib/utils';
import { Bot, Sparkles, BarChart2, ShieldCheck, Sun, Moon, Trophy, RefreshCw } from 'lucide-react';

export default function HomePage() {
  const {
    activeTab,
    setActiveTab,
    recommendations,
    generateNumbers,
    theme,
    toggleTheme,
    vault,
    getEffectiveDraws,
    syncStatus,
    isSyncingDraws,
    syncLatestDraws,
  } = useLottoStore();

  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const allDraws = hasMounted ? getEffectiveDraws() : HISTORICAL_DRAWS;
  const latestDraw = allDraws[0];
  const displayVaultCount = hasMounted ? vault.length : 0;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // 수동/테마 탭 진입 시에만 기본 조합 생성
  useEffect(() => {
    if (activeTab === 'generator' && recommendations.length === 0) {
      generateNumbers(5, '다변량 퀀트 최적화');
    }
  }, [activeTab]);

  // 첫 화면 페인트 후 백그라운드 최신 회차 자동 동기화 (1시간 이상 경과 시)
  useEffect(() => {
    const timer = setTimeout(() => {
      const lastSyncMs = syncStatus.lastSyncedAt ? Date.parse(syncStatus.lastSyncedAt) : 0;
      const ONE_HOUR_MS = 60 * 60 * 1000;
      if (!lastSyncMs || Date.now() - lastSyncMs > ONE_HOUR_MS) {
        syncLatestDraws().catch(() => {});
      }
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  const navItems: {
    key: 'ai' | 'generator' | 'winners' | 'stats' | 'vault';
    label: string;
    icon: React.ReactNode;
    mobileIcon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      key: 'ai',
      label: 'AI 추천',
      icon: <Bot className="w-4 h-4" />,
      mobileIcon: <Bot className="w-5 h-5" strokeWidth={2.3} />,
    },
    {
      key: 'winners',
      label: '1·2등 검색',
      icon: <Trophy className="w-4 h-4" />,
      mobileIcon: <Trophy className="w-5 h-5" strokeWidth={2.3} />,
    },
    {
      key: 'generator',
      label: '수동 필터',
      icon: <Sparkles className="w-4 h-4" />,
      mobileIcon: <Sparkles className="w-5 h-5" strokeWidth={2.3} />,
    },
    {
      key: 'stats',
      label: '통계',
      icon: <BarChart2 className="w-4 h-4" />,
      mobileIcon: <BarChart2 className="w-5 h-5" strokeWidth={2.3} />,
    },
    { key: 'vault', label: '보관함', icon: <ShieldCheck className="w-4 h-4" />, mobileIcon: <ShieldCheck className="w-5 h-5" strokeWidth={2.3} />, badge: displayVaultCount },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col justify-between transition-colors">
      {/* 1. 간결한 상단 헤더 */}
      <header className="sticky top-0 z-40 pt-[max(0.5rem,env(safe-area-inset-top))] bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* 브랜드 */}
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/malcha-logo.webp"
              alt="malcha lotto"
              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              malcha lotto
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
              AI
            </span>
          </div>

          {/* 데스크톱 네비게이션 */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span
                      className={`text-[10px] px-1.5 rounded-full font-bold ${
                        active
                          ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* 우측 유틸 */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => syncLatestDraws()}
              disabled={isSyncingDraws}
              title="최신 회차 동기화"
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDraws ? 'animate-spin text-blue-600' : ''}`} />
              <span className="hidden sm:inline">{latestDraw.drwNo}회</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="테마 전환"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* 2. 최신 당첨번호 1줄 요약 바 */}
      <div className="bg-white dark:bg-[#131C2E] border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <span className="font-extrabold text-slate-900 dark:text-white">
              {latestDraw.drwNo}회
            </span>
            <span className="text-slate-400">({latestDraw.drwNoDate})</span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            <span className="hidden sm:inline font-semibold text-blue-600 dark:text-blue-400">
              1등 {formatKoreanWon(latestDraw.firstWinamnt)} ({latestDraw.firstPrzwnerCo}명)
            </span>
          </div>

          <div className="flex items-center gap-1">
            {latestDraw.numbers.map((n) => (
              <LottoBall key={n} number={n} size="xs" />
            ))}
            <span className="text-slate-400 font-bold mx-0.5">+</span>
            <LottoBall number={latestDraw.bnusNo} size="xs" />
          </div>
        </div>
      </div>

      {/* 3. 메인 콘텐츠 */}
      <main className="max-w-5xl mx-auto px-4 py-6 w-full flex-1 pb-24 md:pb-10">
        {activeTab === 'ai' && <AIRecommendationStudio />}

        {activeTab === 'winners' && <WinnerSearchTab />}

        {activeTab === 'generator' && (
          <div className="space-y-6">
            <PresetCards />
            <FilterDrawer />
            <RecommendationList />
          </div>
        )}

        {activeTab === 'stats' && <LottoCharts />}

        {activeTab === 'vault' && <SavedVault />}
      </main>

      {/* 4. 푸터 */}
      <div className="pb-16 md:pb-0">
        <LegalDisclaimer />
      </div>

      {/* 5. 모바일 하단 네비게이션 (고시인성 아이콘 타일 스타일) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-700/80 shadow-[0_-6px_24px_rgba(0,0,0,0.14)] px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className="flex flex-col items-center justify-center gap-1 py-0.5 relative group"
              >
                <span
                  className={`w-11 h-8 rounded-xl flex items-center justify-center transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 scale-105'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 group-active:scale-95'
                  }`}
                >
                  {item.mobileIcon}
                </span>
                <span
                  className={`text-[11px] leading-none tracking-tight whitespace-nowrap ${
                    active
                      ? 'text-blue-600 dark:text-blue-400 font-extrabold'
                      : 'text-slate-600 dark:text-slate-300 font-semibold'
                  }`}
                >
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="absolute -top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
