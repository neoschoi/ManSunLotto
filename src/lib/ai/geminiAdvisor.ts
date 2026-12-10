// src/lib/ai/geminiAdvisor.ts
// [ManSunLotto v3.0] 하이브리드 AI 추천 오케스트레이터 (Gemini 2.5 Flash + 로컬 AI 앙상블 폴백)

import {
  AIPersona,
  AIRecommendationItem,
  AIReportPackage,
  AutoTuneResult,
  FilterConfig,
  LottoCombination,
  LottoDraw,
  NumberStatProfile,
} from '@/types/lotto';
import {
  buildLocalAIExplanation,
  computeCombinationContributions,
  generateAIEnsembleCandidates,
  scoreToGrade,
} from './ensembleEngine';
import { parseNaturalLanguageQuery } from './naturalLanguageParser';
import { evaluateCombination } from '@/lib/statistics/evaluator';
import { backtestCombination } from '@/lib/backtest/bitmaskBacktester';

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export interface RunAIAdvisorParams {
  draws: LottoDraw[];
  baseFilter: FilterConfig;
  persona: AIPersona;
  userPrompt: string;
  autoTuneResult?: AutoTuneResult | null;
  geminiApiKey?: string;
  geminiModel?: string;
  count?: number;
}

interface GeminiStructuredResponse {
  marketSummary: string;
  strategyRationale: string;
  picks: {
    numbers: number[];
    strategyTag: string;
    aiSummary: string;
    riskNote: string;
    numberReasons: {
      number: number;
      badge: string;
      reason: string;
    }[];
  }[];
}

/**
 * 로컬 AI 시장 브리핑 생성 (오프라인 / API 키 미설정 시)
 */
function buildLocalMarketSummary(
  draws: LottoDraw[],
  topNumbers: NumberStatProfile[],
  autoTuneResult?: AutoTuneResult | null
): { marketSummary: string; strategyRationale: string } {
  const latest = draws[0];
  const latestSum = latest.numbers.reduce((a, b) => a + b, 0);
  const topCold = [...topNumbers].sort((a, b) => b.coldStreak - a.coldStreak)[0];
  const topHot = [...topNumbers].sort((a, b) => b.zScore - a.zScore)[0];
  const topMarkov = [...topNumbers].sort((a, b) => b.markovScore - a.markovScore)[0];

  const marketSummary =
    `직전 ${latest.drwNo}회차(${latest.drwNoDate}) 당첨번호 [${latest.numbers.join(', ')}](합계 ${latestSum}) 기준, ` +
    `현재 장기 미출현 회귀 1순위는 ${topCold?.number}번(${topCold?.coldStreak}회 미출현), ` +
    `단기 핫넘버 모멘텀 1순위는 ${topHot?.number}번(Z-Score ${topHot?.zScore >= 0 ? '+' : ''}${topHot?.zScore}), ` +
    `마르코프 전이 최강 번호는 ${topMarkov?.number}번으로 분석되었습니다.`;

  const tuneInfo = autoTuneResult
    ? `최근 ${autoTuneResult.evaluatedDraws}회 워크포워드 백테스트 자가 튜닝(Top10 적중률 ${autoTuneResult.top10HitRate}%, 무작위 대비 ${autoTuneResult.improvementPct >= 0 ? '+' : ''}${autoTuneResult.improvementPct}%) 가중치를 자동 반영했습니다.`
    : `7대 수리통계(포아송·Z-Score·마르코프·동반출현·EV·AC·정규합계) 앙상블 가중치를 통합 반영했습니다.`;

  return {
    marketSummary,
    strategyRationale: `${tuneInfo} 포트폴리오 간 중복 번호를 제어해 5게임 전체의 커버리지와 기대 수령액 효율을 극대화했습니다.`,
  };
}

/**
 * Gemini API에 전달할 간결하고 정밀한 통계 컨텍스트 프롬프트 생성
 */
function buildGeminiPrompt(params: {
  draws: LottoDraw[];
  persona: AIPersona;
  userPrompt: string;
  topProfiles: NumberStatProfile[];
  candidatePool: AIRecommendationItem[];
  targetCount: number;
  autoTuneResult?: AutoTuneResult | null;
}): string {
  const { draws, persona, userPrompt, topProfiles, candidatePool, targetCount, autoTuneResult } = params;
  const latest = draws[0];

  const personaDesc: Record<AIPersona, string> = {
    balanced: '균형 퀀트 (7대 수리통계 균형 최적화)',
    monopoly: '1등 독식 헌터 (생일수 1~31 회피, 32~45 고번호 및 고EV 집중)',
    reversion: '평균회귀 스나이퍼 (포아송 장기 미출현 회귀 극대화)',
    momentum: '모멘텀 트렌드 (최근 핫넘버 Z-Score 및 이월수·마르코프 추세 추종)',
  };

  const compactTopNumbers = topProfiles.slice(0, 15).map((p) => ({
    n: p.number,
    aiScore: p.aiScore,
    z30: p.zScore,
    coldStreak: p.coldStreak,
    markov: p.markovScore,
    coOccur: p.coOccurrenceScore,
    ev: p.evScore,
    signal: p.dominantSignal,
  }));

  const compactCandidates = candidatePool.slice(0, 12).map((c, idx) => ({
    idx: idx + 1,
    numbers: c.numbers,
    aiScore: c.aiScore,
    sum: c.metrics.sum,
    ac: c.metrics.acValue,
    odd: c.metrics.oddCount,
    high: c.metrics.highCount,
    ev: c.metrics.evScore,
    contributions: c.contributions,
  }));

  return `당신은 대한민국 로또 6/45 수리통계 퀀트 AI 어드바이저(malcha lotto AI)입니다.
아래의 실제 역대 ${draws.length}회차(최신 ${latest.drwNo}회, ${latest.drwNoDate}) 분석 통계 데이터와 사전 검증된 후보 조합 풀을 바탕으로, 사용자 요청에 가장 적합한 최종 ${targetCount}개 조합을 선정하고 한국어로 명쾌한 분석 리포트를 작성하세요.

[최신 회차]
- ${latest.drwNo}회차 (${latest.drwNoDate}): [${latest.numbers.join(', ')}] + 보너스 ${latest.bnusNo}
- 1등 당첨금: ${latest.firstWinamnt.toLocaleString()}원 (${latest.firstPrzwnerCo}명)

[사용자 성향 및 요청]
- 선택 페르소나: ${personaDesc[persona]}
- 사용자 자연어 요청: "${userPrompt || '7대 분석통계를 종합해 가장 균형 잡히고 유망한 조합 추천'}"
${
  autoTuneResult
    ? `- 워크포워드 자가 튜닝 결과: 최근 ${autoTuneResult.evaluatedDraws}회 검증 Top10 적중률 ${autoTuneResult.top10HitRate}% (무작위 대비 ${autoTuneResult.improvementPct >= 0 ? '+' : ''}${autoTuneResult.improvementPct}%)`
    : ''
}

[7대 통계 종합 상위 15개 유망 번호]
${JSON.stringify(compactTopNumbers)}

[사전 Hard-Filter 통과 후보 조합 풀 (이 중에서 중복을 최소화해 ${targetCount}개를 고르거나, 동일 통계 원칙으로 보정)]
${JSON.stringify(compactCandidates)}

[필수 출력 규칙]
1. 반드시 유효한 JSON 객체만 출력하세요.
2. picks 배열 길이는 정확히 ${targetCount}개여야 합니다.
3. 각 pick의 numbers는 1~45 사이의 서로 다른 정수 6개(오름차순)여야 합니다.
4. 각 pick마다 numberReasons 배열에 6개 번호 각각의 통계 근거(badge는 8자 이내, reason은 35자 이내)를 작성하세요.
5. 과장된 "당첨 보장" 표현은 금지하고, 객관적인 수리통계 근거로 설명하세요.

JSON 스키마:
{
  "marketSummary": "최신 회차와 7대 통계 흐름 요약 (2~3문장)",
  "strategyRationale": "이번 추천 포트폴리오의 핵심 전략 설명 (1~2문장)",
  "picks": [
    {
      "numbers": [1, 2, 3, 4, 5, 6],
      "strategyTag": "조합별 핵심 전략 태그 (예: 평균회귀 × 마르코프)",
      "aiSummary": "이 조합을 선정한 통계적 이유 (2문장)",
      "riskNote": "조합의 변동성/주의 포인트 (1문장)",
      "numberReasons": [
        { "number": 1, "badge": "포아송 회귀", "reason": "16회 연속 미출현으로 회귀 임박" }
      ]
    }
  ]
}`;
}

/**
 * Gemini REST API 호출 (클라이언트 호환 - 웹/Capacitor 모바일 모두 동작)
 */
async function callGeminiAPI(
  apiKey: string,
  model: string,
  prompt: string
): Promise<GeminiStructuredResponse> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.45,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 140)}`);
    }

    const payload = await res.json();
    const rawText: string =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) {
      throw new Error('Gemini API returned empty content');
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    return JSON.parse(cleaned) as GeminiStructuredResponse;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Gemini가 반환한 번호 배열 유효성 검증 및 정규화
 */
function sanitizeCombination(nums: unknown): LottoCombination | null {
  if (!Array.isArray(nums)) return null;
  const valid = Array.from(
    new Set(
      nums
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 45)
    )
  ).sort((a, b) => a - b);

  if (valid.length !== 6) return null;
  return valid as LottoCombination;
}

/**
 * 하이브리드 AI 추천 실행 메인 함수
 * 1) 자연어 요청 파싱
 * 2) 7대 통계 통합 AI 앙상블 프로파일링 & 후보 풀 생성
 * 3) Gemini API 키가 있으면 Gemini 2.5 Flash로 최종 선정 + 전문가 해설 생성
 * 4) API 키가 없거나 오프라인/오류 시 내장 로컬 AI 앙상블 엔진으로 안전 폴백
 */
export async function runHybridAIAdvisor(
  params: RunAIAdvisorParams
): Promise<AIReportPackage> {
  const {
    draws,
    baseFilter,
    persona,
    userPrompt,
    autoTuneResult,
    geminiApiKey,
    geminiModel = DEFAULT_GEMINI_MODEL,
  } = params;

  const parsedQuery = parseNaturalLanguageQuery(userPrompt, persona);
  const effectivePersona = parsedQuery.persona || persona;
  const targetCount = params.count || parsedQuery.count || 5;

  const { profiles, effectiveWeights, candidatePool, selectedRecommendations } =
    generateAIEnsembleCandidates({
      draws,
      baseFilter,
      persona: effectivePersona,
      parsedQuery,
      tunedWeights: autoTuneResult?.bestWeights,
      poolSize: Math.max(16, targetCount * 3),
      finalCount: targetCount,
    });

  const sortedTopProfiles = [...profiles].sort((a, b) => b.aiScore - a.aiScore);
  const profilesMap = new Map<number, NumberStatProfile>(profiles.map((p) => [p.number, p]));

  const resolvedApiKey =
    (geminiApiKey && geminiApiKey.trim()) ||
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_GEMINI_API_KEY?.trim() : '') ||
    '';

  // Gemini API 하이브리드 시도
  if (resolvedApiKey) {
    try {
      const prompt = buildGeminiPrompt({
        draws,
        persona: effectivePersona,
        userPrompt,
        topProfiles: sortedTopProfiles,
        candidatePool,
        targetCount,
        autoTuneResult,
      });

      const geminiData = await callGeminiAPI(resolvedApiKey, geminiModel, prompt);

      if (geminiData && Array.isArray(geminiData.picks) && geminiData.picks.length > 0) {
        const geminiItems: AIRecommendationItem[] = [];
        const seenKeys = new Set<string>();

        for (const pick of geminiData.picks) {
          const comb = sanitizeCombination(pick.numbers);
          if (!comb) continue;
          const key = comb.join(',');
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);

          const metrics = evaluateCombination(comb);
          const contributions = computeCombinationContributions(comb, profilesMap);
          const backtest = backtestCombination(comb, draws);
          const avgNumAI =
            comb.reduce((acc, n) => acc + (profilesMap.get(n)?.aiScore || 68), 0) / 6;
          const aiScore = Math.min(
            99,
            Math.max(
              68,
              Math.round(
                avgNumAI * 0.45 +
                  ((contributions.acBalance + contributions.gaussianSum) / 2) * 0.3 +
                  ((contributions.markovChain +
                    contributions.coOccurrence +
                    contributions.coldReversion +
                    contributions.evMonopoly) /
                    4) *
                    0.25
              )
            )
          );

          const localFallback = buildLocalAIExplanation(
            comb,
            contributions,
            profilesMap,
            effectivePersona
          );

          const reasonMap = new Map(
            (pick.numberReasons || []).map((r) => [Number(r.number), r])
          );
          const mergedReasons = comb.map((n) => {
            const gReason = reasonMap.get(n);
            const fallbackReason = localFallback.numberReasons.find((r) => r.number === n);
            return {
              number: n,
              badge: gReason?.badge?.trim() || fallbackReason?.badge || '통계 균형',
              reason: gReason?.reason?.trim() || fallbackReason?.reason || '7대 통계 종합 반영',
            };
          });

          geminiItems.push({
            id: `ai-gemini-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            createdAt: new Date().toISOString(),
            numbers: comb,
            metrics,
            backtest,
            presetName: `Gemini AI · ${pick.strategyTag || localFallback.strategyTag}`,
            aiScore,
            aiGrade: scoreToGrade(aiScore),
            strategyTag: pick.strategyTag || localFallback.strategyTag,
            contributions,
            aiSummary: pick.aiSummary || localFallback.aiSummary,
            numberReasons: mergedReasons,
            riskNote: pick.riskNote || localFallback.riskNote,
          });
        }

        // 목표 개수에 부족하면 로컬 앙상블로 보충
        for (const fallbackItem of selectedRecommendations) {
          if (geminiItems.length >= targetCount) break;
          const key = fallbackItem.numbers.join(',');
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            geminiItems.push(fallbackItem);
          }
        }

        if (geminiItems.length > 0) {
          return {
            id: `report-${Date.now()}`,
            generatedAt: new Date().toISOString(),
            latestDrwNo: draws[0]?.drwNo || 0,
            engineMode: 'gemini-hybrid',
            modelName: geminiModel,
            userPrompt,
            persona: effectivePersona,
            marketSummary:
              geminiData.marketSummary ||
              buildLocalMarketSummary(draws, sortedTopProfiles, autoTuneResult).marketSummary,
            strategyRationale:
              geminiData.strategyRationale ||
              buildLocalMarketSummary(draws, sortedTopProfiles, autoTuneResult).strategyRationale,
            parsedQuery,
            tunedWeights: effectiveWeights,
            topCandidateNumbers: sortedTopProfiles.slice(0, 12),
            recommendations: geminiItems.slice(0, targetCount),
          };
        }
      }
    } catch (error) {
      console.warn('[malcha lotto AI] Gemini API fallback to local ensemble:', error);
    }
  }

  // 로컬 AI 앙상블 엔진 폴백 (오프라인 / API 키 미설정 시 100% 동작)
  const localBrief = buildLocalMarketSummary(draws, sortedTopProfiles, autoTuneResult);

  return {
    id: `report-local-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    latestDrwNo: draws[0]?.drwNo || 0,
    engineMode: 'local-ai-ensemble',
    modelName: 'malcha lotto Quant AI v3.0',
    userPrompt,
    persona: effectivePersona,
    marketSummary: localBrief.marketSummary,
    strategyRationale: localBrief.strategyRationale,
    parsedQuery,
    tunedWeights: effectiveWeights,
    topCandidateNumbers: sortedTopProfiles.slice(0, 12),
    recommendations: selectedRecommendations,
  };
}
