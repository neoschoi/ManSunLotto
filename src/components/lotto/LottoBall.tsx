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
      bg: 'bg-gradient-to-b from-[#FFE57F] via-[#FFCC00] to-[#F5A623]',
      shadow: 'shadow-[0_4px_12px_rgba(255,204,0,0.35)]',
      text: 'text-[#0f101a] font-extrabold',
      border: 'border-yellow-200/60',
      hex: '#FFCC00',
    };
  }
  if (num <= 20) {
    return {
      bg: 'bg-gradient-to-b from-[#B3E5FC] via-[#5AC8FA] to-[#0288D1]',
      shadow: 'shadow-[0_4px_12px_rgba(90,200,250,0.35)]',
      text: 'text-white font-extrabold',
      border: 'border-blue-200/60',
      hex: '#5AC8FA',
    };
  }
  if (num <= 30) {
    return {
      bg: 'bg-gradient-to-b from-[#FF80AB] via-[#FF4981] to-[#E91E63]',
      shadow: 'shadow-[0_4px_12px_rgba(255,73,129,0.35)]',
      text: 'text-white font-extrabold',
      border: 'border-pink-200/60',
      hex: '#FF4981',
    };
  }
  if (num <= 40) {
    return {
      bg: 'bg-gradient-to-b from-[#CFD8DC] via-[#9EA7B8] to-[#607D8B]',
      shadow: 'shadow-[0_4px_12px_rgba(158,167,184,0.35)]',
      text: 'text-white font-extrabold',
      border: 'border-gray-200/60',
      hex: '#9EA7B8',
    };
  }
  return {
    bg: 'bg-gradient-to-b from-[#B9F6CA] via-[#34C759] to-[#2E7D32]',
    shadow: 'shadow-[0_4px_12px_rgba(52,199,89,0.35)]',
    text: 'text-white font-extrabold',
    border: 'border-emerald-200/60',
    hex: '#34C759',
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
        {/* 상단 3D 캔디 스펙큘러 하이라이트 */}
        {!isExcluded && (
          <span className="absolute top-0.5 inset-x-1.5 h-[35%] rounded-full bg-gradient-to-b from-white/70 to-white/10 pointer-events-none" />
        )}
        <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)] font-rounded">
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
