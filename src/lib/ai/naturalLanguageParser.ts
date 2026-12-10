// src/lib/ai/naturalLanguageParser.ts
// [ManSunLotto v3.0] 대화형 한국어 자연어 요청 -> 로또 통계 조건 파서

import { AIPersona, LottoNumber, ParsedNaturalQuery } from '@/types/lotto';

function extractValidNumbers(segment: string): LottoNumber[] {
  const matches = segment.match(/\d+/g);
  if (!matches) return [];
  const nums: LottoNumber[] = [];
  for (const m of matches) {
    const val = parseInt(m, 10);
    if (val >= 1 && val <= 45) {
      nums.push(val);
    }
  }
  return Array.from(new Set(nums));
}

/**
 * 사용자의 한국어 자연어 프롬프트를 분석하여 필터/가중치/페르소나 조건을 추출합니다.
 * 예: "1등 독식 노리고 30번대 위주로, 7번 21번 꼭 넣고 12번은 빼줘. 5게임 추천"
 */
export function parseNaturalLanguageQuery(
  rawQuery: string,
  fallbackPersona: AIPersona = 'balanced'
): ParsedNaturalQuery {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();

  let count = 5;
  const countMatch = q.match(/(\d+)\s*(게임|조합|세트|개\s*추천|줄)/);
  if (countMatch) {
    const parsedCount = parseInt(countMatch[1], 10);
    if (parsedCount >= 1 && parsedCount <= 10) {
      count = parsedCount;
    }
  }

  const fixedSet = new Set<LottoNumber>();
  const excludedSet = new Set<LottoNumber>();
  const preferredDecades = new Set<number>();
  const excludedDecades = new Set<number>();
  const weightOverrides: ParsedNaturalQuery['weightOverrides'] = {};
  const summaryTags: string[] = [];

  let persona: AIPersona | undefined = undefined;
  let sumRange: [number, number] | undefined = undefined;
  let allowedOddCounts: number[] | undefined = undefined;
  let allowedHighCounts: number[] | undefined = undefined;
  let maxConsecutivePairs: number | undefined = undefined;

  if (!q) {
    return {
      rawQuery: q,
      count,
      persona: fallbackPersona,
      fixedNumbers: [],
      excludedNumbers: [],
      preferredDecades: [],
      excludedDecades: [],
      weightOverrides,
      summaryTags: ['기본 7대 통계 앙상블'],
    };
  }

  // 1. 고정수(포함 번호) 추출
  const fixedPatterns = [
    /고정수?\s*[:=]?\s*([\d,\s번과와및]+)/g,
    /([\d,\s]+(?:번)?(?:\s*[,과와및]\s*\d+(?:번)?)*)\s*(?:은|는|을|를)?\s*(?:꼭|반드시|무조건)?\s*(?:포함|넣어|고정|들어가)/g,
  ];
  for (const regex of fixedPatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(q)) !== null) {
      extractValidNumbers(m[1]).forEach((n) => fixedSet.add(n));
    }
  }

  // 2. 제외수 추출
  const excludedPatterns = [
    /제외수?\s*[:=]?\s*([\d,\s번과와및]+)/g,
    /([\d,\s]+(?:번)?(?:\s*[,과와및]\s*\d+(?:번)?)*)\s*(?:은|는|을|를)?\s*(?:제외|빼줘|빼고|안\s*나오|버려)/g,
  ];
  for (const regex of excludedPatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(q)) !== null) {
      extractValidNumbers(m[1]).forEach((n) => {
        if (!fixedSet.has(n)) excludedSet.add(n);
      });
    }
  }

  // 3. 번대 선호 / 제외 추출 (예: 30번대 위주, 10번대 제외)
  const decadeMap: { regex: RegExp; bucket: number; label: string }[] = [
    { regex: /(단번대|1번대|1~10)/, bucket: 1, label: '1~10번대' },
    { regex: /(10번대|11~20)/, bucket: 2, label: '11~20번대' },
    { regex: /(20번대|21~30)/, bucket: 3, label: '21~30번대' },
    { regex: /(30번대|31~40)/, bucket: 4, label: '31~40번대' },
    { regex: /(40번대|41~45)/, bucket: 5, label: '41~45번대' },
  ];

  for (const dec of decadeMap) {
    const match = q.match(new RegExp(`${dec.regex.source}[^,.!?]*`, 'g'));
    if (match) {
      for (const phrase of match) {
        if (/(제외|빼|없이|피해|안\s*나오)/.test(phrase)) {
          excludedDecades.add(dec.bucket);
          summaryTags.push(`${dec.label} 제외`);
        } else {
          preferredDecades.add(dec.bucket);
          summaryTags.push(`${dec.label} 집중`);
        }
      }
    }
  }

  // 4. 전략 키워드 및 페르소나 판별
  if (/(독식|비인기|생일수\s*회피|당첨금\s*극대|고액|고배당|ev)/i.test(lower)) {
    persona = 'monopoly';
    weightOverrides.evOptimization = 1.0;
    allowedHighCounts = [3, 4, 5];
    summaryTags.push('1등 독식 EV 극대화');
  }
  if (/(장기\s*미출현|미출현|오래\s*안\s*나온|콜드|평균\s*회귀|포아송)/.test(lower)) {
    persona = persona || 'reversion';
    weightOverrides.hotColdBalance = -1.0;
    summaryTags.push('장기 미출현 평균회귀');
  }
  if (/(핫\s*넘버|핫넘버|요즘\s*잘\s*나오는|과열|모멘텀|추세|이월)/.test(lower)) {
    persona = persona || 'momentum';
    weightOverrides.hotColdBalance = 0.9;
    summaryTags.push('핫넘버 모멘텀 추종');
  }
  if (/(마르코프|직전\s*회차|전이)/.test(lower)) {
    weightOverrides.markovTransition = 0.95;
    summaryTags.push('마르코프 전이 강화');
  }
  if (/(동반\s*출현|궁합|네트워크|같이\s*나오는)/.test(lower)) {
    weightOverrides.coOccurrenceGraph = 0.95;
    summaryTags.push('동반출현 궁합 강화');
  }
  if (/(안정|균형|정석|밸런스|무난|표준)/.test(lower)) {
    persona = persona || 'balanced';
    sumRange = [120, 156];
    summaryTags.push('황금 밸런스(합계 120~156)');
  }

  // 5. 홀짝 / 고저 / 연번 세부 조건
  if (/(홀수\s*많이|홀수\s*위주|홀수\s*중심)/.test(q)) {
    allowedOddCounts = [4, 5];
    summaryTags.push('홀수 우세 (4~5개)');
  } else if (/(짝수\s*많이|짝수\s*위주|짝수\s*중심)/.test(q)) {
    allowedOddCounts = [1, 2];
    summaryTags.push('짝수 우세 (4~5개)');
  } else if (/(홀짝\s*균형|홀짝\s*3\s*:\s*3|반반)/.test(q)) {
    allowedOddCounts = [3];
    summaryTags.push('홀짝 3:3 완벽 균형');
  }

  if (/(고번호\s*위주|높은\s*번호|큰\s*번호)/.test(q)) {
    allowedHighCounts = [4, 5];
    summaryTags.push('고번호(23~45) 중심');
  } else if (/(저번호\s*위주|낮은\s*번호|작은\s*번호)/.test(q)) {
    allowedHighCounts = [1, 2];
    summaryTags.push('저번호(1~22) 중심');
  }

  if (/(연번\s*없이|연속\s*번호\s*없이|연번\s*제외|연번\s*0)/.test(q)) {
    maxConsecutivePairs = 0;
    summaryTags.push('연번 제외');
  } else if (/(연번\s*포함|연속\s*번호)/.test(q)) {
    maxConsecutivePairs = 2;
    summaryTags.push('연번 허용(최대 2쌍)');
  }

  const fixedNumbers = Array.from(fixedSet).sort((a, b) => a - b).slice(0, 5);
  const excludedNumbers = Array.from(excludedSet).sort((a, b) => a - b).slice(0, 35);

  if (fixedNumbers.length > 0) {
    summaryTags.unshift(`고정수 [${fixedNumbers.join(', ')}]`);
  }
  if (excludedNumbers.length > 0) {
    summaryTags.push(`제외수 [${excludedNumbers.join(', ')}]`);
  }
  if (count !== 5) {
    summaryTags.push(`${count}게임 생성`);
  }

  if (summaryTags.length === 0) {
    summaryTags.push('AI 자유 해석 기반 앙상블');
  }

  return {
    rawQuery: q,
    count,
    persona: persona || fallbackPersona,
    fixedNumbers,
    excludedNumbers,
    preferredDecades: Array.from(preferredDecades),
    excludedDecades: Array.from(excludedDecades),
    sumRange,
    allowedOddCounts,
    allowedHighCounts,
    maxConsecutivePairs,
    weightOverrides,
    summaryTags: Array.from(new Set(summaryTags)),
  };
}
