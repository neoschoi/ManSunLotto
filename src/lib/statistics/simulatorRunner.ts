// src/lib/statistics/simulatorRunner.ts
// [Agent-Worker-Sim] Web Worker 안전 실행 및 메인 스레드 폴백 통합 러너

import { LottoDraw, FilterConfig, GeneratedRecommendation } from '@/types/lotto';
import { runMonteCarloSimulation } from '@/workers/statEngine.worker';

export interface SimulationOptions {
  draws: LottoDraw[];
  filter: FilterConfig;
  count?: number;
  presetName?: string;
}

/**
 * 몬테카를로 시뮬레이션 실행기 (Worker 우선 -> 메인스레드 폴백)
 */
export async function executeSimulation({
  draws,
  filter,
  count = 5,
  presetName,
}: SimulationOptions): Promise<GeneratedRecommendation[]> {
  // 브라우저 Web Worker 환경 테스트
  if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
    try {
      return await new Promise<GeneratedRecommendation[]>((resolve, reject) => {
        const worker = new Worker(
          new URL('../../workers/statEngine.worker.ts', import.meta.url),
          { type: 'module' }
        );

        const timer = setTimeout(() => {
          worker.terminate();
          // 타임아웃 시 메인 스레드 계산으로 전환
          resolve(runMonteCarloSimulation(draws, filter, count, presetName));
        }, 5000);

        worker.onmessage = (e) => {
          clearTimeout(timer);
          worker.terminate();
          if (e.data.success) {
            resolve(e.data.recommendations);
          } else {
            resolve(runMonteCarloSimulation(draws, filter, count, presetName));
          }
        };

        worker.onerror = () => {
          clearTimeout(timer);
          worker.terminate();
          resolve(runMonteCarloSimulation(draws, filter, count, presetName));
        };

        worker.postMessage({ draws, filter, count, presetName });
      });
    } catch {
      // Worker 생성 불가 시 동기 폴백
      return runMonteCarloSimulation(draws, filter, count, presetName);
    }
  }

  // SSR 또는 Worker 미지원 환경
  return runMonteCarloSimulation(draws, filter, count, presetName);
}
