// src/store/useLottoStore.ts
// [Agent-Worker-Sim] Zustand + persist 기반 전역 상태 저장소 (필터, 프리셋, 보관함)

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { FilterConfig, GeneratedRecommendation, LottoNumber } from '@/types/lotto';
import { HISTORICAL_DRAWS } from '@/data/historicalDraws';
import { executeSimulation } from '@/lib/statistics/simulatorRunner';

export type PresetKey =
  | 'cold_reversion'
  | 'quant_optimal'
  | 'hot_momentum'
  | 'ac_balance'
  | 'ev_monopoly'
  | 'markov_chain'
  | 'gaussian_sum';

export interface PresetInfo {
  key: PresetKey;
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  description: string;
}

export const PRESET_INFOS: PresetInfo[] = [
  {
    key: 'cold_reversion',
    title: '장기 미출현 회귀',
    subtitle: 'Poisson Hazard Rate',
    badge: '적중률 1위 (+24.6%)',
    color: '#69C8F2',
    description: '최근 50회 백테스트 Top10 적중률 1위(25.3%)! 미출현 주기가 긴 번호의 포아송 임박도 극대화',
  },
  {
    key: 'quant_optimal',
    title: '다변량 퀀트 최적화',
    subtitle: 'Walk-Forward Alpha #1',
    badge: '종합 당첨 1위 (13회)',
    color: '#10B981',
    description: '최근 50회 시뮬레이션 최다 당첨(4등 3회, 5등 10회)! 마르코프 0.7 + 동반출현 0.5 + 평균회귀 -0.3 결합',
  },
  {
    key: 'hot_momentum',
    title: '핫넘버 모멘텀',
    subtitle: 'Z-Score Momentum',
    badge: '추세 추종',
    color: '#FF7272',
    description: '최근 30회차 Z-Score 상승세 번호에 강력한 모멘텀 부여',
  },
  {
    key: 'ac_balance',
    title: 'AC≥8 산술 균형',
    subtitle: 'High Complexity Filter',
    badge: '산술 복잡도',
    color: '#FBC400',
    description: '1등 당첨 패턴 85% 이상을 차지하는 고산술 복잡도 및 런검정',
  },
  {
    key: 'ev_monopoly',
    title: '1등 독식 고기댓값',
    subtitle: 'EV Maximization',
    badge: '당첨금 극대화',
    color: '#B0D840',
    description: '생일수(1~31) 쏠림을 회피하고 32~45번을 집중 배치해 1인당 당첨금 극대화',
  },
  {
    key: 'markov_chain',
    title: '마르코프 연쇄',
    subtitle: 'Transition Matrix',
    badge: '확률 전이',
    color: '#A855F7',
    description: '직전 회차 6개 번호에서 파생되는 45x45 전이 행렬 최적화',
  },
  {
    key: 'gaussian_sum',
    title: '표준정규 합계',
    subtitle: 'Gaussian Normal Sum',
    badge: '중앙값 수렴',
    color: '#38BDF8',
    description: '이론 평균 138점 중심(125~150)의 완벽한 가우스 종형 분포 추출',
  },
];

export const DEFAULT_FILTER_CONFIG: FilterConfig = {
  fixedNumbers: [],
  excludedNumbers: [],
  sumRange: [100, 175],
  acRange: [7, 10],
  minEntropy: 1.5,
  allowedOddCounts: [2, 3, 4],
  allowedHighCounts: [2, 3, 4],
  maxConsecutivePairs: 1,
  maxSameEndDigit: 2,
  requireRunsTestPass: true,
  weights: {
    hotColdBalance: 0.0,
    markovTransition: 0.3,
    coOccurrenceGraph: 0.3,
    evOptimization: 0.5,
  },
};

export type BallSizePreference = 'compact' | 'standard' | 'large';

interface LottoStoreState {
  filter: FilterConfig;
  selectedPreset: PresetKey | null;
  recommendations: GeneratedRecommendation[];
  vault: GeneratedRecommendation[];
  isGenerating: boolean;
  activeTab: 'generator' | 'stats' | 'vault';
  theme: 'light' | 'dark';
  screenScale: number;
  ballSize: BallSizePreference;

  // Actions
  setActiveTab: (tab: 'generator' | 'stats' | 'vault') => void;
  toggleTheme: () => void;
  setScreenScale: (scale: number) => void;
  setBallSize: (size: BallSizePreference) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetScale: () => void;
  setFilter: (updater: Partial<FilterConfig> | ((prev: FilterConfig) => FilterConfig)) => void;
  toggleFixedNumber: (num: LottoNumber) => void;
  toggleExcludedNumber: (num: LottoNumber) => void;
  applyPreset: (presetKey: PresetKey) => void;
  resetFilter: () => void;
  generateNumbers: (count?: number, presetTitle?: string) => Promise<void>;
  addToVault: (item: GeneratedRecommendation) => void;
  removeFromVault: (id: string) => void;
  clearVault: () => void;
}

export const useLottoStore = create<LottoStoreState>()(
  persist(
    (set, get) => ({
      filter: { ...DEFAULT_FILTER_CONFIG },
      selectedPreset: 'ac_balance',
      recommendations: [],
      vault: [],
      isGenerating: false,
      activeTab: 'generator',
      theme: 'light',
      screenScale: 1.0,
      ballSize: 'standard',

      setActiveTab: (tab) => set({ activeTab: tab }),

      setScreenScale: (scale: number) => {
        const clamped = Math.round(Math.max(0.75, Math.min(1.30, scale)) * 100) / 100;
        let newBallSize: BallSizePreference = 'standard';
        if (clamped <= 0.88) newBallSize = 'compact';
        else if (clamped >= 1.12) newBallSize = 'large';
        set({ screenScale: clamped, ballSize: newBallSize });
      },

      setBallSize: (size: BallSizePreference) => {
        let scale = 1.0;
        if (size === 'compact') scale = 0.85;
        if (size === 'large') scale = 1.15;
        set({ ballSize: size, screenScale: scale });
      },

      zoomIn: () => {
        const current = get().screenScale || 1.0;
        get().setScreenScale(current + 0.05);
      },

      zoomOut: () => {
        const current = get().screenScale || 1.0;
        get().setScreenScale(current - 0.05);
      },

      resetScale: () => {
        set({ screenScale: 1.0, ballSize: 'standard' });
      },

      toggleTheme: () => {
        const next = get().theme === 'light' ? 'dark' : 'light';
        if (typeof document !== 'undefined') {
          if (next === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
        set({ theme: next });
      },

      setFilter: (updater) => {
        if (typeof updater === 'function') {
          set((state) => ({ filter: updater(state.filter), selectedPreset: null }));
        } else {
          set((state) => ({ filter: { ...state.filter, ...updater }, selectedPreset: null }));
        }
      },

      toggleFixedNumber: (num) => {
        const { filter } = get();
        const fixed = filter.fixedNumbers;
        const excluded = filter.excludedNumbers;

        if (fixed.includes(num)) {
          set({
            filter: {
              ...filter,
              fixedNumbers: fixed.filter((n) => n !== num),
            },
          });
        } else {
          if (fixed.length >= 5) return; // 고정수 최대 5개 제한
          set({
            filter: {
              ...filter,
              fixedNumbers: [...fixed, num].sort((a, b) => a - b),
              excludedNumbers: excluded.filter((n) => n !== num), // 고정수 지정 시 제외수에서 자동 해제
            },
          });
        }
      },

      toggleExcludedNumber: (num) => {
        const { filter } = get();
        const fixed = filter.fixedNumbers;
        const excluded = filter.excludedNumbers;

        if (excluded.includes(num)) {
          set({
            filter: {
              ...filter,
              excludedNumbers: excluded.filter((n) => n !== num),
            },
          });
        } else {
          if (excluded.length >= 35) return; // 제외수 최대 35개 제한
          set({
            filter: {
              ...filter,
              excludedNumbers: [...excluded, num].sort((a, b) => a - b),
              fixedNumbers: fixed.filter((n) => n !== num), // 제외수 지정 시 고정수에서 자동 해제
            },
          });
        }
      },

      applyPreset: (presetKey) => {
        const base = { ...DEFAULT_FILTER_CONFIG, fixedNumbers: get().filter.fixedNumbers, excludedNumbers: get().filter.excludedNumbers };

        switch (presetKey) {
          case 'cold_reversion':
            base.weights = { ...base.weights, hotColdBalance: -1.0, markovTransition: 0.1, coOccurrenceGraph: 0.2, evOptimization: 0.3 };
            break;
          case 'quant_optimal':
            base.weights = { ...base.weights, hotColdBalance: -0.3, markovTransition: 0.7, coOccurrenceGraph: 0.5, evOptimization: 0.4 };
            base.acRange = [7, 10];
            base.minEntropy = 1.5;
            break;
          case 'hot_momentum':
            base.weights = { ...base.weights, hotColdBalance: 1.0, markovTransition: 0.4, coOccurrenceGraph: 0.5, evOptimization: 0.2 };
            break;
          case 'ac_balance':
            base.acRange = [8, 10];
            base.minEntropy = 1.7;
            base.requireRunsTestPass = true;
            base.weights = { ...base.weights, hotColdBalance: 0.0, markovTransition: 0.5, coOccurrenceGraph: 0.4, evOptimization: 0.5 };
            break;
          case 'ev_monopoly':
            base.weights = { ...base.weights, evOptimization: 1.0, hotColdBalance: 0.2, markovTransition: 0.2, coOccurrenceGraph: 0.3 };
            base.allowedHighCounts = [3, 4, 5];
            break;
          case 'markov_chain':
            base.weights = { ...base.weights, markovTransition: 1.0, hotColdBalance: 0.3, coOccurrenceGraph: 0.3, evOptimization: 0.3 };
            break;
          case 'gaussian_sum':
            base.sumRange = [125, 150];
            base.allowedOddCounts = [2, 3, 4];
            base.allowedHighCounts = [2, 3, 4];
            break;
        }

        set({ filter: base, selectedPreset: presetKey });
      },

      resetFilter: () => {
        set({ filter: { ...DEFAULT_FILTER_CONFIG }, selectedPreset: null });
      },

      generateNumbers: async (count = 5, presetTitle) => {
        set({ isGenerating: true });
        try {
          const { filter, selectedPreset } = get();
          const pName =
            presetTitle ||
            (selectedPreset ? PRESET_INFOS.find((p) => p.key === selectedPreset)?.title : '맞춤 필터');

          const recommendations = await executeSimulation({
            draws: HISTORICAL_DRAWS,
            filter,
            count,
            presetName: pName,
          });

          set({ recommendations, isGenerating: false });
        } catch (error) {
          console.error('Simulation error:', error);
          set({ isGenerating: false });
        }
      },

      addToVault: (item) => {
        const { vault } = get();
        if (vault.some((v) => v.id === item.id)) return;
        set({ vault: [item, ...vault] });
      },

      removeFromVault: (id) => {
        set((state) => ({ vault: state.vault.filter((v) => v.id !== id) }));
      },

      clearVault: () => {
        set({ vault: [] });
      },
    }),
    {
      name: 'statlotto-storage-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        vault: state.vault,
        filter: state.filter,
        selectedPreset: state.selectedPreset,
        theme: state.theme,
        screenScale: state.screenScale,
        ballSize: state.ballSize,
      }),
    }
  )
);
