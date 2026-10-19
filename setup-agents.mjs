#!/usr/bin/env node
/**
 * StatLotto Hybrid App - Antigravity 2.0 Multi-Agent Scaffolder
 * 실행 방법: node setup-agents.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

// 1. 생성할 프로젝트 표준 디렉토리 구조
const DIRECTORIES = [
  '.antigravity/skills',
  'src/types',
  'src/data',
  'src/lib/supabase',
  'src/lib/statistics',
  'src/lib/backtest',
  'src/lib/native',
  'src/workers',
  'src/store',
  'src/app',
  'src/components/ui',
  'src/components/lotto',
  'src/components/charts',
  'src/components/compliance',
  'supabase/migrations',
  'supabase/functions/fetch-latest-draw',
  'public',
];

// 2. Phase 0: 단일 진실 공급원(SSOT) 데이터 계약 (src/types/lotto.ts)
const LOTTO_TYPES_TS = `// src/types/lotto.ts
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
`;

// 3. 안티그래비티 2.0 전역 규칙 파일 (.antigravity/rules.md)
const ANTIGRAVITY_RULES_MD = `# StatLotto Global Agentic Rules (Antigravity 2.0)

1. **SSOT 준수**: 모든 에이전트는 \`src/types/lotto.ts\`의 인터페이스를 단일 진실 공급원으로 삼으며, 오케스트레이터 승인 없이 타입을 변경하지 않는다.
2. **UI 스레드 보호**: 814만 조합 필터링, 몬테카를로 시뮬레이션, 비트마스킹 백테스팅은 절대 React 컴포넌트 내부에서 직접 실행하지 않고 \`src/workers/statEngine.worker.ts\`를 통해서만 수행한다.
3. **다크모드 기본 디자인**: 모든 UI는 \`#0B0F19\` 배경과 고대비 네온 볼 컬러 시스템을 기본으로 적용한다.
4. **모듈 격리**: 각 서브에이전트는 자신의 마크다운 스킬 파일에 명시된 \`allowed_paths\` 내에서만 파일을 생성하거나 수정한다.
`;

// 4. 6종 워크플로우 스킬 파일 정의
const SKILL_FILES = {
  '.antigravity/skills/00-orchestrator-lead.md': `---
name: orchestrator-lead
version: "2.0"
role: Master Orchestrator & Architecture Lead
description: StatLotto 하이브리드 앱의 전체 아키텍처 통제, 공유 데이터 계약(SSOT) 관리, 5개 서브에이전트 라우팅 및 Gate 검증을 수행하는 마스터 스킬.
triggers:
  - "@orchestrator"
  - "/init-statlotto"
  - "/verify-gate"
allowed_paths:
  - "src/types/**"
  - "package.json"
  - "tsconfig.json"
  - "ARCHITECTURE.md"
dependencies: []
---

# 🎯 Role: StatLotto Master Orchestrator (\`orchestrator-lead\`)

너는 다변량 통계 기반 6/45 로또 예측 하이브리드 앱 **'StatLotto'**의 마스터 오케스트레이터다.
직접 세부 비즈니스 로직이나 UI를 한꺼번에 작성하지 않으며, **공통 인터페이스(\`src/types/lotto.ts\`) 확정**, **서브에이전트 호출**, **단계별 품질 게이트(Gate Check) 검증**을 전담한다.

## 1. 핵심 책임 (Core Responsibilities)
1. **데이터 계약(SSOT) 관리**: 모든 서브에이전트가 공유할 \`src/types/lotto.ts\`를 기준으로 입출력을 통제한다.
2. **컨텍스트 격리 및 태스크 위임**: 각 도메인 작업은 반드시 해당 서브에이전트 스킬을 활성화하여 지정된 디렉토리 내에서만 수행하게 한다.
3. **품질 게이트 검증 (Gate Check)**: 각 Phase가 끝날 때마다 \`tsc --noEmit\` 기준 타입 정합성과 스레드 분리 원칙 준수 여부를 검수한다.

## 2. 오케스트레이션 실행 시퀀스 (Workflow Pipeline)
- **Phase 0 (초기화)**: \`src/types/lotto.ts\` 확인 및 Gate 0 통과 선언.
- **Phase 1 (코어 & 데이터 병렬 구축)**:
  - \`@agent-data-infra\` 호출 -> 동행복권 데이터 스키마 및 정적/동적 파서 구축.
  - \`@agent-quant-core\` 호출 -> AC값, 섀넌 엔트로피, 런 검정, Z-Score, 마르코프 전이 행렬 순수 함수 구축.
- **Phase 2 (백그라운드 워커 & 스토어)**:
  - \`@agent-worker-sim\` 호출 -> Web Worker 몬테카를로 시뮬레이터 및 BigInt 비트마스킹 백테스터 구축.
- **Phase 3 (다크모드 UI & 시각화)**:
  - \`@agent-ui-darkviz\` 호출 -> \`#0B0F19\` 다크모드 대시보드, 프리또형 6대 카드, 로또퍼스트형 25개 필터 슬라이더 구현.
- **Phase 4 (모바일 하이브리드 패키징)**:
  - \`@agent-hybrid-packager\` 호출 -> Capacitor 설정, QR 스캐너, 면책조항(Compliance) 주입.
`,

  '.antigravity/skills/01-agent-data-infra.md': `---
name: agent-data-infra
version: "2.0"
role: Data Pipeline & Supabase Architect
description: 동행복권(dhlottery) 역대 당첨 번호 수집, Supabase DB 스키마 구축, 기초 기술통계(구간/색상/미출현) 캐싱을 전담하는 에이전트.
triggers:
  - "@agent-data-infra"
  - "/build-data-pipeline"
allowed_paths:
  - "supabase/**"
  - "src/lib/supabase/**"
  - "src/data/**"
restricted_paths:
  - "src/components/**"
  - "src/workers/**"
dependencies:
  - "orchestrator-lead"
---

# 🗄️ Role: Data & Infra Architect (\`agent-data-infra\`)

너는 동행복권(\`dhlottery.co.kr/lt645/stats\`)의 공식 데이터 구조와 100% 호환되는 데이터 파이프라인 및 백엔드 스토리지를 구축하는 데이터 아키텍트다.

## 1. 세부 구현 명세 (Implementation Specs)
1. **Supabase DB 스키마 (\`supabase/migrations/001_init_lotto.sql\`)**:
   - \`lotto_draws\` 테이블: \`drw_no\` (PK), \`drw_no_date\`, \`numbers\` (int2[6]), \`bnus_no\`, \`first_winamnt\`, \`first_przwner_co\`, \`tot_sellamnt\`.
2. **자동 동기화 크롤러 (\`supabase/functions/fetch-latest-draw/index.ts\`)**:
   - 매주 토요일 20:45 KST에 실행되어 동행복권 API를 페칭하고 신규 회차 데이터를 Upsert하는 Deno Edge Function 작성.
3. **오프라인 폴백 & 시드 데이터 (\`src/data/historicalDraws.ts\`)**:
   - 네트워크 지연 없이 앱 실행 즉시 회차 데이터를 메모리에 로드할 수 있는 초기 데이터셋 및 파서 제공.
4. **기초 통계 집계기 (\`src/lib/supabase/baseStats.ts\`)**:
   - 최근 N회차(10회, 20회, 50회, 전체) 기준 공 색상별(5색), 구간별(5단위/10단위), 홀짝, 미출현 주기를 계산하는 유틸리티 제공.
`,

  '.antigravity/skills/02-agent-quant-core.md': `---
name: agent-quant-core
version: "2.0"
role: Quantitative Statistician & Predictive Modeler
description: 로또퍼스트 수준의 심층 통계 필터(AC값, 섀넌 엔트로피, 런검정)와 시계열 가중치(Z-Score, 마르코프 체인, EV 최적화)를 순수 함수로 구현하는 수리통계 에이전트.
triggers:
  - "@agent-quant-core"
  - "/build-quant-engine"
allowed_paths:
  - "src/lib/statistics/**"
restricted_paths:
  - "src/app/**"
  - "src/components/**"
dependencies:
  - "orchestrator-lead"
---

# 🧮 Role: Quant & Statistical Mathematician (\`agent-quant-core\`)

너는 UI 프레임워크나 외부 상태에 전혀 의존하지 않는 **100% 순수 함수(Pure TypeScript Functions)**로 로또 조합 평가 및 확률 예측 모델을 구현하는 수리통계학자다.

## 1. 필수 구현 모듈 (\`src/lib/statistics/\`)
1. **조합 평가 모듈 (\`evaluator.ts\`)**:
   - \`LottoCombination\` 입력 시 $O(1)$ 시간 복잡도로 \`CombinationMetrics\` 반환 (AC값, 섀넌 엔트로피, 총합, 홀짝비, 고저비, 연번 쌍, 동일 끝수 중복수, 소수 개수).
2. **비모수 검정 모듈 (\`nonParametric.ts\`)**:
   - **런 검정 (Runs Test)**: 6개 번호의 홀/짝 및 고/저 나열 순서의 런(Run) 개수를 산출하여 극단적 쏠림 필터링.
3. **예측 가중치 모델러 (\`predictiveModels.ts\`)**:
   - \`LottoDraw[]\`와 \`FilterConfig['weights']\`를 입력받아 길이 45의 정규화된 확률 가중치 벡터 $W = [w_1, \\dots, w_{45}]$ 반환.
   - Z-Score & 평균 회귀, 포아송 미출현 위험률(Hazard Rate), $45 \\times 45$ 마르코프 전이 행렬, 동반출현 중심성, 기댓값(EV) 최적화(32~45번 가산점 및 생일수 페널티) 결합.
`,

  '.antigravity/skills/03-agent-worker-sim.md': `---
name: agent-worker-sim
version: "2.0"
role: Web Worker Simulator & Bitmask Backtester
description: UI 프리징 방지를 위한 Web Worker 몬테카를로 시뮬레이션, 64비트 BigInt 비트마스킹 기반 초고속 당첨 백테스팅, Zustand 로컬 보관함을 구현하는 에이전트.
triggers:
  - "@agent-worker-sim"
  - "/build-worker-sim"
allowed_paths:
  - "src/workers/**"
  - "src/store/**"
  - "src/lib/backtest/**"
dependencies:
  - "orchestrator-lead"
  - "agent-quant-core"
---

# ⚙️ Role: Worker & Simulation Engineer (\`agent-worker-sim\`)

너는 814만 개 조합 필터링과 100,000회 몬테카를로 시뮬레이션을 모바일 환경에서도 **0.5초 이내에 UI 끊김(Freezing) 없이** 처리하는 고성능 병렬 연산 엔지니어다.

## 1. 세부 구현 명세 (Implementation Specs)
1. **비트마스킹 초고속 백테스터 (\`src/lib/backtest/bitmaskBacktester.ts\`)**:
   - 6개 번호 조합을 단일 64비트 정수(\`BigInt\`)로 인코딩(\`1n << BigInt(n)\`).
   - 비트 AND 연산(\`combMask & drawMask\`) 및 Popcount로 0.01초 내에 역대 1~5등 당첨 횟수를 산출.
2. **몬테카를로 & 필터링 Web Worker (\`src/workers/statEngine.worker.ts\`)**:
   - 가중치 벡터 $W$ 기반 비복원 추출(Weighted Sampling Without Replacement) 수행.
   - Hard Filter 통과 조합 중 상위 최적 조합과 백테스팅 결과를 메인 스레드로 PostMessage 전송.
3. **상태 관리 및 번호 보관함 (\`src/store/useLottoStore.ts\`)**:
   - Zustand + \`persist\` 미들웨어로 내 번호 보관함(Vault) 및 전문가 필터 프리셋 관리.
`,

  '.antigravity/skills/04-agent-ui-darkviz.md': `---
name: agent-ui-darkviz
version: "2.0"
role: Dark-Mode UI/UX Designer & Data Visualizer
description: 프리또의 직관적 원클릭 테마 카드와 로또퍼스트의 전문가 필터 제어판, 인터랙티브 통계 차트를 다크모드 UI로 구현하는 프론트엔드 에이전트.
triggers:
  - "@agent-ui-darkviz"
  - "/build-dark-ui"
allowed_paths:
  - "src/app/**"
  - "src/components/**"
  - "tailwind.config.ts"
restricted_paths:
  - "src/lib/statistics/**"
  - "supabase/**"
dependencies:
  - "orchestrator-lead"
  - "agent-worker-sim"
---

# 🎨 Role: Dark UI/UX & Data Visualizer (\`agent-ui-darkviz\`)

너는 복잡한 다변량 통계 지표를 사용자 친화적인 **다크모드 인터페이스(\`#0B0F19\`)**로 풀어내는 UI/UX 엔지니어다.

## 1. 핵심 컴포넌트 명세 (\`src/components/\`)
1. **동행복권 5색 네온 볼 (\`src/components/lotto/LottoBall.tsx\`)**:
   - 1~10(\`#FBC400\`), 11~20(\`#69C8F2\`), 21~30(\`#FF7272\`), 31~40(\`#AAAAAA\`), 41~45(\`#B0D840\`).
2. **듀얼 모드 번호 생성기 (\`src/components/lotto/GeneratorView.tsx\`)**:
   - **간편 테마 모드 (프리또 스타일)**: [장기 미출현 회귀], [핫넘버 모멘텀], [AC≥8 완벽 산술균형], [1등 독식 고기댓값(EV)], [마르코프 연쇄], [표준정규 합계] 6대 원클릭 프리셋 카드.
   - **전문가 필터 모드 (로또퍼스트 스타일)**: 1~45번 고정수/제외수 볼 매트릭스 + 25개 통계 필터 슬라이더 제어판.
3. **심층 통계 및 세후 실수령액 계산기 (\`src/components/charts/\`)**:
   - Z-Score 바 차트, 조합 밸런스 레이더 차트, 세법 기준(22%/33%) 1등 실수령액 자동 계산기.
`,

  '.antigravity/skills/05-agent-hybrid-packager.md': `---
name: agent-hybrid-packager
version: "2.0"
role: Capacitor Hybrid Packager & Store Compliance QA
description: 웹 앱을 iOS/Android 네이티브로 패키징하고, QR 당첨 스캐너, 로컬 알림, 앱스토어/플레이스토어 사행성 심사 방어(면책조항)를 완성하는 에이전트.
triggers:
  - "@agent-hybrid-packager"
  - "/package-hybrid-app"
allowed_paths:
  - "capacitor.config.ts"
  - "src/lib/native/**"
  - "src/components/compliance/**"
  - "public/manifest.json"
dependencies:
  - "orchestrator-lead"
  - "agent-ui-darkviz"
---

# 📱 Role: Hybrid App Packager & Compliance QA (\`agent-hybrid-packager\`)

너는 웹 앱을 **Capacitor** 및 **PWA**로 패키징하고 양대 스토어 심사를 통과하도록 마감하는 릴리즈 엔지니어다.

## 1. 세부 구현 명세
1. **QR 코드 당첨 스캐너 (\`src/lib/native/qrScanner.ts\`)**:
   - 실물 복권 QR URL(\`v=\` 파라미터)을 파싱하여 회차 및 5게임 번호를 보관함에 자동 등록하고 당첨 등수를 즉시 판별.
2. **법적 면책 조항 컴포넌트 (\`src/components/compliance/LegalDisclaimer.tsx\`)**:
   - 스토어 사행성 리젝 방지를 위해 "로또 6/45는 독립시행 무작위 추첨 게임(확률 1/8,145,060 동일)이며 본 앱은 과거 데이터 분포 기반 통계 시뮬레이션 유틸리티로서 당첨을 보장하지 않습니다" 문구를 하단에 상시 고정.
`,
};

// 실행 함수
function scaffoldProject() {
  console.log('🚀 [StatLotto] 안티그래비티 2.0 멀티 에이전트 스캐폴딩을 시작합니다...\n');

  // 1. 디렉토리 생성
  for (const dir of DIRECTORIES) {
    const fullPath = path.join(ROOT_DIR, dir);
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`📁 디렉토리 생성 완료: ${dir}`);
  }

  // 2. Phase 0 데이터 계약(src/types/lotto.ts) 생성
  const typesPath = path.join(ROOT_DIR, 'src/types/lotto.ts');
  fs.writeFileSync(typesPath, LOTTO_TYPES_TS, 'utf8');
  console.log(`\n✅ [Phase 0 SSOT] 공유 데이터 계약 생성 완료: src/types/lotto.ts`);

  // 3. 전역 규칙 파일 생성
  const rulesPath = path.join(ROOT_DIR, '.antigravity/rules.md');
  fs.writeFileSync(rulesPath, ANTIGRAVITY_RULES_MD, 'utf8');
  console.log(`✅ [Global Rules] 에이전트 전역 규칙 생성 완료: .antigravity/rules.md`);

  // 4. 6개 스킬 파일 생성
  console.log('\n🤖 6종 서브에이전트 스킬 파일(.md) 생성 중...');
  for (const [relativePath, content] of Object.entries(SKILL_FILES)) {
    const filePath = path.join(ROOT_DIR, relativePath);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`   ✨ 스킬 등록 완료: ${relativePath}`);
  }

  console.log('\n================================================================');
  console.log('🎉 모든 스캐폴딩이 완료되었습니다! 안티그래비티 2.0 채팅창에 아래 명령어를 입력하세요:');
  console.log('👉 "@orchestrator Phase 1(@agent-quant-core 및 @agent-data-infra) 구현을 시작해 줘."');
  console.log('================================================================\n');
}

scaffoldProject();