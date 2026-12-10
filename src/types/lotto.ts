// src/types/lotto.ts
// [SSOT] 모든 서브에이전트가 절대적으로 준수해야 하는 공통 데이터 계약

export type LottoNumber = number; // 1 ~ 45 정수
export type LottoCombination = [number, number, number, number, number, number];

// 1. 역대 당첨 데이터 스키마 (Agent-Data-Infra)
export interface LottoDraw {
  drwNo: number;              // 회차 (예: 1253)
  drwNoDate: string;          // 추첨일 (YYYY-MM-DD)
  numbers: LottoCombination;  // 오름차순 정렬된 당첨번호 6개
  bnusNo: LottoNumber;        // 보너스 번호
  firstWinamnt: number;       // 1등 1인당 당첨금 (원)
  firstPrzwnerCo: number;     // 1등 당첨자 수
  totSellamnt?: number;       // 총 판매금액
  secondWinamnt?: number;     // 2등 1인당 당첨금 (원)
  secondPrzwnerCo?: number;   // 2등 당첨자 수
  firstAutoCount?: number;    // 1등 자동 당첨 수
  firstManualCount?: number;  // 1등 수동 당첨 수
  firstSemiAutoCount?: number;// 1등 반자동 당첨 수
}

// 1-B. 회차별 1등/2등 당첨 배출 판매점 정보
export interface WinningStore {
  draw: number;               // 회차
  rank: 1 | 2;                // 등수 (1등 또는 2등)
  storeName: string;          // 판매점 상호명
  address: string;            // 소재지 주소
  region: string;             // 광역 지역명 (서울, 경기 등)
  purchaseType: string;       // 자동 / 수동 / 반자동
  phone?: string | null;      // 전화번호
  lat?: number | null;        // 위도
  lng?: number | null;        // 경도
  storeId?: string;           // 판매점 고유 ID
}

// 1-C. 역대 전체 누적 1·2등 당첨 판매점 집계 레코드
export interface AllTimeStoreRecord {
  id: string;
  name: string;
  address: string;
  region: string;
  phone?: string | null;
  lat?: number | null;
  lng?: number | null;
  total: number;
  rank1: number;
  rank2: number;
  auto: number;
  manual: number;
  semiAuto: number;
  latestDraw: number;
}

export interface AllTimeStoresDataset {
  generatedAt: string;
  fromDraw: number;
  asOfDraw: number;
  totalRecords: number;
  totalUniqueStores: number;
  stores: AllTimeStoreRecord[];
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

// 6. 번호(1~45)별 7대 통계 다차원 프로파일 (AI 앙상블 입력)
export interface NumberStatProfile {
  number: LottoNumber;
  aiScore: number;               // 종합 AI 유망도 점수 (0 ~ 100)
  zScore: number;                // 최근 30회 Z-Score
  shortZScore: number;           // 최근 10회 단기 Z-Score
  coldStreak: number;            // 연속 미출현 회차 수
  poissonHazard: number;         // 포아송 미출현 임박도 (0 ~ 1)
  markovScore: number;           // 직전 회차 기반 마르코프 전이 정규화 점수 (0 ~ 1)
  coOccurrenceScore: number;     // 최근 10회 동반출현 중심성 점수 (0 ~ 1)
  evScore: number;               // Anti-Birthday 독식 기댓값 점수 (0 ~ 1)
  isCarryOver: boolean;          // 직전 회차 이월수 여부
  recentHits30: number;          // 최근 30회 출현 횟수
  dominantSignal: string;        // 가장 강한 통계 시그널 라벨
  signalReason: string;          // 한 줄 통계 근거
}

// 7. 조합별 7대 분석 통계 기여도 (0 ~ 100)
export interface AIStrategyContributions {
  coldReversion: number;         // 장기 미출현 회귀
  hotMomentum: number;           // 핫넘버 모멘텀
  markovChain: number;           // 마르코프 연쇄
  coOccurrence: number;          // 동반출현 네트워크
  evMonopoly: number;            // 1등 독식 EV
  acBalance: number;             // AC 산술 균형
  gaussianSum: number;           // 표준정규 합계
}

// 8. AI 추천 페르소나
export type AIPersona = 'balanced' | 'monopoly' | 'reversion' | 'momentum';

// 9. 자연어 요청 파싱 결과
export interface ParsedNaturalQuery {
  rawQuery: string;
  count: number;
  persona?: AIPersona;
  fixedNumbers: LottoNumber[];
  excludedNumbers: LottoNumber[];
  preferredDecades: number[];    // 1(1~10), 2(11~20), 3(21~30), 4(31~40), 5(41~45)
  excludedDecades: number[];
  sumRange?: [number, number];
  allowedOddCounts?: number[];
  allowedHighCounts?: number[];
  maxConsecutivePairs?: number;
  weightOverrides: Partial<FilterConfig['weights']>;
  summaryTags: string[];         // UI에 표시할 해석된 조건 태그들
}

// 10. 워크포워드 백테스트 기반 AI 자동 가중치 최적화 결과
export interface AutoTuneResult {
  tunedAt: string;
  evaluatedDraws: number;
  latestDrwNo: number;
  bestWeights: FilterConfig['weights'];
  top10HitRate: number;          // 상위 10개 예측 번호의 실제 당첨 적중률 (%)
  baselineHitRate: number;       // 무작위 기대 적중률 (13.33%)
  improvementPct: number;        // 기준 대비 개선율 (%)
  factorPerformance: {
    coldReversion: number;       // 최근 구간 포아송 회귀 적중력 (0 ~ 100)
    hotMomentum: number;         // 최근 구간 Z-Score 모멘텀 적중력 (0 ~ 100)
    markovChain: number;         // 최근 구간 마르코프 전이 적중력 (0 ~ 100)
    coOccurrence: number;        // 최근 구간 동반출현 적중력 (0 ~ 100)
  };
  executionTimeMs: number;
}

// 11. AI 추천 개별 조합 카드
export interface AIRecommendationItem extends GeneratedRecommendation {
  aiScore: number;               // 종합 AI 적합도 점수 (0 ~ 100)
  aiGrade: 'S+' | 'S' | 'A+' | 'A' | 'B+';
  strategyTag: string;
  contributions: AIStrategyContributions;
  aiSummary: string;
  numberReasons: {
    number: LottoNumber;
    badge: string;
    reason: string;
  }[];
  riskNote: string;
}

// 12. AI 추천 최종 리포트 패키지
export interface AIReportPackage {
  id: string;
  generatedAt: string;
  latestDrwNo: number;
  engineMode: 'gemini-hybrid' | 'local-ai-ensemble';
  modelName: string;
  userPrompt: string;
  persona: AIPersona;
  marketSummary: string;
  strategyRationale: string;
  parsedQuery: ParsedNaturalQuery;
  tunedWeights: FilterConfig['weights'];
  topCandidateNumbers: NumberStatProfile[];
  recommendations: AIRecommendationItem[];
}

// 13. 최신 회차 동기화 상태
export interface DrawSyncStatus {
  lastSyncedAt: string | null;
  latestDrwNo: number;
  syncedCount: number;
  source: 'bundled' | 'live-api' | 'manual';
  lastError: string | null;
}
