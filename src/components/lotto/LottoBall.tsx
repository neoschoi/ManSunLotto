// src/components/lotto/LottoBall.tsx
// [Rainbow Style] 3D 캔디 글로시 볼 컴포넌트

'use client';

import React from 'react';
import { LottoNumber } from '@/types/lotto';
import { cn } from '@/lib/utils';

interface LottoBallProps {
  number: LottoNumber;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'default' | 'fixed' | 'excluded';
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
  showBonusBadge?: boolean;
}

export function getBallColorInfo(num: LottoNumber) {
  if (num <= 10) {
    return {
      bg: 'bg-[#F5B700]',
      shadow: 'shadow-sm',
      text: 'text-[#111827] font-extrabold',
      border: 'border-amber-400/50',
      hex: '#F5B700',
    };
  }
  if (num <= 20) {
    return {
      bg: 'bg-[#2563EB]',
      shadow: 'shadow-sm',
      text: 'text-white font-extrabold',
      border: 'border-blue-500/50',
      hex: '#2563EB',
    };
  }
  if (num <= 30) {
    return {
      bg: 'bg-[#DC2626]',
      shadow: 'shadow-sm',
      text: 'text-white font-extrabold',
      border: 'border-red-500/50',
      hex: '#DC2626',
    };
  }
  if (num <= 40) {
    return {
      bg: 'bg-[#475569]',
      shadow: 'shadow-sm',
      text: 'text-white font-extrabold',
      border: 'border-slate-500/50',
      hex: '#475569',
    };
  }
  return {
    bg: 'bg-[#16A34A]',
    shadow: 'shadow-sm',
    text: 'text-white font-extrabold',
    border: 'border-green-500/50',
    hex: '#16A34A',
  };
}

export const LottoBall: React.FC<LottoBallProps> = ({
  number,
  size = 'md',
  status = 'default',
  interactive = false,
  onClick,
  className,
  showBonusBadge = false,
}) => {
  const color = getBallColorInfo(number);

  const sizeStyles = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-7 h-7 sm:w-8 sm:h-8 text-[11px] sm:text-xs',
    md: 'w-[32px] h-[32px] sm:w-10 sm:h-10 text-[11px] sm:text-sm',
    lg: 'w-9 h-9 sm:w-12 sm:h-12 text-xs sm:text-base',
    xl: 'w-11 h-11 sm:w-14 sm:h-14 text-sm sm:text-lg',
  };

  const isExcluded = status === 'excluded';
  const isFixed = status === 'fixed';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <button
        type="button"
        disabled={!interactive}
        onClick={onClick}
        aria-label={`Lotto Ball ${number}`}
        className={cn(
          'rounded-full flex items-center justify-center select-none font-black transition-all duration-200 relative overflow-hidden shrink-0',
          sizeStyles[size],
          !isExcluded && color.bg,
          !isExcluded && color.text,
          !isExcluded && color.shadow,
          isExcluded && 'bg-[#f1f3f6] text-[#777885] line-through opacity-45 border border-[#c7c7c7]',
          isFixed && 'ring-3 ring-[#34C759] ring-offset-2 ring-offset-white scale-105',
          interactive && 'hover:scale-110 active:scale-95 cursor-pointer',
          className
        )}
      >
        {/* 은은한 상단 음영 (숫자 가독성 방해 최소화) */}
        {!isExcluded && (
          <span className="absolute top-0 inset-x-0 h-[32%] bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />
        )}
        <span className="relative z-10 tracking-tight">
          {number}
        </span>
      </button>

      {/* 고정수 배지 */}
      {isFixed && (
        <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-[#34C759] text-white text-[9px] font-black rounded-full leading-tight shadow-sm">
          고정
        </span>
      )}

      {/* 보너스 배지 */}
      {showBonusBadge && (
        <span className="absolute -bottom-2 px-1.5 py-0.2 bg-[#ff54bb] text-white text-[9px] font-extrabold rounded-full shadow-sm">
          +보너스
        </span>
      )}
    </div>
  );
};
