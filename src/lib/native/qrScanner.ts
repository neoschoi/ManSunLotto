// src/lib/native/qrScanner.ts
// [Agent-Hybrid-Packager] 동행복권 실물 QR 코드 당첨 파서 및 자동 채점기

import { LottoCombination, LottoNumber, LottoDraw } from '@/types/lotto';
import { getDrawByNo } from '@/data/historicalDraws';

export interface ScannedGame {
  slot: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  numbers: LottoCombination;
  matchedCount: number;
  hasBonus: boolean;
  rank: 1 | 2 | 3 | 4 | 5 | null; // null: 낙첨
}

export interface QrParseResult {
  success: boolean;
  drwNo: number;
  officialDraw?: LottoDraw;
  games: ScannedGame[];
  error?: string;
}

/**
 * 실물 로또 용지의 QR 코드 URL을 파싱하여 회차 및 각 게임 번호 세트 추출
 * 예: "http://m.dhlottery.co.kr/?v=1145q021131333744q030412152634..."
 */
export function parseLottoQrCode(qrUrlOrCode: string): QrParseResult {
  try {
    let codeStr = qrUrlOrCode.trim();

    // URL 형태일 경우 ?v= 파라미터 값 추출
    if (codeStr.includes('v=')) {
      const match = codeStr.match(/[?&]v=([^&]+)/);
      if (match) {
        codeStr = match[1];
      }
    }

    if (codeStr.length < 16) {
      return { success: false, drwNo: 0, games: [], error: 'QR 코드 형식이 올바르지 않습니다.' };
    }

    // 앞 4자리는 회차 번호
    const drwNo = parseInt(codeStr.substring(0, 4), 10);
    if (isNaN(drwNo) || drwNo <= 0) {
      return { success: false, drwNo: 0, games: [], error: '유효한 회차 번호를 찾을 수 없습니다.' };
    }

    const officialDraw = getDrawByNo(drwNo);
    const gamesPayload = codeStr.substring(4);

    // 'q' 또는 구분자로 분리된 게임 블록 추출
    const rawGames = gamesPayload.split(/[a-zA-Z]/).filter((g) => g.length >= 12);
    const slotLetters = ['A', 'B', 'C', 'D', 'E'];
    const games: ScannedGame[] = [];

    for (let i = 0; i < rawGames.length; i++) {
      const gameStr = rawGames[i].substring(0, 12);
      const numbers: number[] = [];

      for (let j = 0; j < 12; j += 2) {
        const num = parseInt(gameStr.substring(j, j + 2), 10);
        if (num >= 1 && num <= 45 && !numbers.includes(num)) {
          numbers.push(num);
        }
      }

      if (numbers.length === 6) {
        numbers.sort((a, b) => a - b);
        const comb = numbers as LottoCombination;

        // 당첨 여부 채점
        let matchedCount = 0;
        let hasBonus = false;
        let rank: 1 | 2 | 3 | 4 | 5 | null = null;

        if (officialDraw) {
          matchedCount = comb.filter((n) => officialDraw.numbers.includes(n)).length;
          hasBonus = comb.includes(officialDraw.bnusNo);

          if (matchedCount === 6) rank = 1;
          else if (matchedCount === 5 && hasBonus) rank = 2;
          else if (matchedCount === 5) rank = 3;
          else if (matchedCount === 4) rank = 4;
          else if (matchedCount === 3) rank = 5;
        }

        games.push({
          slot: slotLetters[i] || `${i + 1}`,
          numbers: comb,
          matchedCount,
          hasBonus,
          rank,
        });
      }
    }

    if (games.length === 0) {
      return { success: false, drwNo, games: [], error: '게임 번호를 추출할 수 없습니다.' };
    }

    return {
      success: true,
      drwNo,
      officialDraw,
      games,
    };
  } catch (err: any) {
    return {
      success: false,
      drwNo: 0,
      games: [],
      error: err?.message || 'QR 코드 해석 중 오류가 발생했습니다.',
    };
  }
}
