// src/lib/utils.ts
// Tailwind class merger utility

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * 금액(원)을 한국어 단위(억, 만 원)로 포맷팅
 */
export function formatKoreanWon(amount: number): string {
  if (amount >= 100000000) {
    const eok = Math.floor(amount / 100000000);
    const man = Math.floor((amount % 100000000) / 10000);
    return man > 0 ? `${eok}억 ${man.toLocaleString()}만 원` : `${eok}억 원`;
  }
  if (amount >= 10000) {
    return `${Math.floor(amount / 10000).toLocaleString()}만 원`;
  }
  return `${amount.toLocaleString()}원`;
}

/**
 * 세법 기준 로또 당첨금 세후 실수령액 계산
 * - 200만 원 이하: 비과세 (0%)
 * - 200만 원 초과 ~ 3억 원 이하: 22% (소득세 20% + 주민세 2%)
 * - 3억 원 초과: 3억까지 22% + 3억 초과분 33% (소득세 30% + 주민세 3%)
 */
export function calculateNetPrize(grossAmount: number): {
  netAmount: number;
  taxAmount: number;
  effectiveTaxRate: number;
} {
  if (grossAmount <= 2000000) {
    return { netAmount: grossAmount, taxAmount: 0, effectiveTaxRate: 0 };
  }

  let tax = 0;
  if (grossAmount <= 300000000) {
    tax = grossAmount * 0.22;
  } else {
    // 3억원까지 22% (66,000,000원) + 초과분 33%
    tax = 300000000 * 0.22 + (grossAmount - 300000000) * 0.33;
  }

  const netAmount = Math.round(grossAmount - tax);
  const effectiveTaxRate = Number(((tax / grossAmount) * 100).toFixed(1));

  return { netAmount, taxAmount: Math.round(tax), effectiveTaxRate };
}
