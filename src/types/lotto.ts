// src/types/lotto.ts
// [SSOT] 모든 서브에이전트가 절대적으로 준수해야 하는 공통 데이터 계약

export type LottoNumber = number; // 1 ~ 45 정수
export type LottoCombination = [number, number, number, number, number, number];

// 1. 역대 당첨 데이터 스키마 (Agent-Data-Infra)
export interface LottoDraw {
  drwNo: number;              // 회차 (예: 1245)
  drwNoDate: string;          // 추첨일 (YYYY-MM-DD)
  numbers: LottoCombination;  // 오름차순 정렬된 당첨번호 6개
  bnusNo: LottoNumber;        // 보너스 번호
  firstWinamnt: number;       // 1등 1인당 당첨금 (원)
  firstPrzwnerCo: number;     // 1등 당첨자 수
  totSellamnt?: number;       // 총 판매금액
}

// 2. 단일 조합의 다변량 통계 지표 (Agent-Quant-Core 산출)
export interface CombinationMetrics {
  sum: number;                // 6개 번호 합계 (이론 평균 138)
  acValue: number;            // 산술적 복잡도 (0 ~ 10, 권장 >= 7)
  shannonEntropy: number;     // 5개 번대 구간 분포 엔트로피 (0 ~ 2.32)
  oddCount: number;           // 홀수 개수 (0 ~ 6)
  highCount: number;          // 고번호(23~45) 개수 (0 ~ 6)
  consecutivePairs: number;   // 연번 쌍 개수 (0 ~ 5)
  sameEndDigitMax: number;    // 동일 끝수 최대 중복 개수
  primeCount: number;         // 소수(Prime) 개수
  runsTestPassed: boolean;    // 런 검정(무작위성) 통과 여부
  evScore: number;            // 비인기 번호 기반 당첨금 기댓값 점수 (0 ~ 100)
}

// 3. 사용자 필터 및 가중치 설정 (Agent-UI-DarkViz -> Agent-Worker-Sim)
export interface FilterConfig {
  fixedNumbers: LottoNumber[];     // 고정수 (최대 5개)
  excludedNumbers: LottoNumber[];  // 제외수 (최대 35개)
  sumRange: [number, number];      // 기본 [100, 175]
  acRange: [number, number];       // 기본 [7, 10]
  minEntropy: number;              // 기본 1.5
  allowedOddCounts: number[];      // 기본 [2, 3, 4]
  allowedHighCounts: number[];     // 기본 [2, 3, 4]
  maxConsecutivePairs: number;     // 기본 1
  maxSameEndDigit: number;         // 기본 2
  requireRunsTestPass: boolean;    // 기본 true
  weights: {
    hotColdBalance: number;        // -1.0(장기미출현 평균회귀) ~ +1.0(핫넘버 모멘텀)
    markovTransition: number;      // 마르코프 전이 행렬 가중치 (0.0 ~ 1.0)
    coOccurrenceGraph: number;     // 동반출현 네트워크 중심성 가중치 (0.0 ~ 1.0)
    evOptimization: number;        // 1등 독식(비인기 번호) 기댓값 가중치 (0.0 ~ 1.0)
  };
}

// 4. 백테스팅 결과 스키마 (Agent-Worker-Sim)
export interface BacktestResult {
  rank1Count: number;
  rank2Count: number;
  rank3Count: number;
  rank4Count: number;
  rank5Count: number;
  matchedDraws: { drwNo: number; rank: 1 | 2 | 3 | 4 | 5 }[];
}

// 5. 생성된 추천 조합 최종 패키지
export interface GeneratedRecommendation {
  id: string;
  createdAt: string;
  numbers: LottoCombination;
  metrics: CombinationMetrics;
  backtest: BacktestResult;
  presetName?: string;
}
