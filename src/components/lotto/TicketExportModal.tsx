// src/components/lotto/TicketExportModal.tsx
// [Ticket Exporter] 추출된 로또 번호를 실물 티켓 영수증 스타일의 고해상도 PNG 이미지 및 PDF로 출력하는 모달

'use client';

import React, { useRef, useState, useEffect } from 'react';
import { GeneratedRecommendation } from '@/types/lotto';
import { useLottoStore } from '@/store/useLottoStore';
import { Download, Printer, X, Ticket, CheckCircle } from 'lucide-react';
import { RainbowIconTile } from './PresetCards';

interface TicketExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  games: GeneratedRecommendation[];
  title?: string;
}

const BALL_COLORS: Record<string, string> = {
  yellow: '#F5B700',
  blue: '#2563EB',
  red: '#DC2626',
  gray: '#475569',
  green: '#16A34A',
};

function getBallHex(num: number): string {
  if (num <= 10) return BALL_COLORS.yellow;
  if (num <= 20) return BALL_COLORS.blue;
  if (num <= 30) return BALL_COLORS.red;
  if (num <= 40) return BALL_COLORS.gray;
  return BALL_COLORS.green;
}

export const TicketExportModal: React.FC<TicketExportModalProps> = ({
  isOpen,
  onClose,
  games,
  title = 'malcha lotto 추천 조합',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const latestDraw = useLottoStore((s) => s.getEffectiveDraws())[0];
  const nextDrwNo = latestDraw ? latestDraw.drwNo + 1 : 1247;
  const issueDateStr = new Date().toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  // 1. Canvas 2D에 실물 복권 영수증 티켓 렌더링
  const drawTicketCanvas = (): HTMLCanvasElement | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // 레티나 2x 고해상도 스케일링
    const scale = 2;
    const width = 560;
    const rowHeight = 65;
    const headerHeight = 220;
    const footerHeight = 150;
    const height = headerHeight + games.length * rowHeight + footerHeight;

    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);

    // 배경: 복권 종이 질감
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // 테두리 절취선 효과 (대시 라인)
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, width - 24, height - 24);

    // 상단 타이틀
    ctx.fillStyle = '#0F101A';
    ctx.font = 'bold 22px "Nunito", -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('로또 6/45 복권 추천 티켓', width / 2, 50);

    ctx.font = 'bold 13px -apple-system, sans-serif';
    ctx.fillStyle = '#2563EB';
    ctx.fillText('malcha lotto AI 수리통계 추천', width / 2, 75);

    // 구분선
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(30, 95);
    ctx.lineTo(width - 30, 95);
    ctx.stroke();
    ctx.setLineDash([]);

    // 회차 및 발행정보
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px -apple-system, sans-serif';
    ctx.fillStyle = '#0F101A';
    ctx.fillText(`제 ${nextDrwNo} 회차`, 35, 125);

    ctx.textAlign = 'right';
    ctx.font = '12px -apple-system, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(`발행일시: ${issueDateStr}`, width - 35, 125);

    ctx.textAlign = 'left';
    ctx.fillText(`추천 전략: ${title}`, 35, 150);
    ctx.textAlign = 'right';
    ctx.fillText(`게임 수: 총 ${games.length} 게임`, width - 35, 150);

    // 테이블 헤더 구분선
    ctx.beginPath();
    ctx.moveTo(30, 170);
    ctx.lineTo(width - 30, 170);
    ctx.strokeStyle = '#0F101A';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. 게임별 번호 렌더링
    const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    let startY = 210;

    games.forEach((game, idx) => {
      const label = ROW_LABELS[idx] || `${idx + 1}`;

      // 슬롯 라벨 & 모드
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px -apple-system, sans-serif';
      ctx.fillStyle = '#0F101A';
      ctx.fillText(label, 35, startY + 5);

      ctx.font = '11px -apple-system, sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('자동', 55, startY + 4);

      // 6개 번호 볼 그리기
      const ballRadius = 18;
      const ballSpacing = 48;
      const ballStartX = 115;

      game.numbers.forEach((num, nIdx) => {
        const cx = ballStartX + nIdx * ballSpacing;
        const cy = startY;

        // 볼 원형 배경
        ctx.beginPath();
        ctx.arc(cx, cy, ballRadius, 0, Math.PI * 2);
        ctx.fillStyle = getBallHex(num);
        ctx.fill();

        // 은은한 상단 하이라이트 (가독성 유지)
        ctx.beginPath();
        ctx.ellipse(cx, cy - 8, ballRadius * 0.55, ballRadius * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();

        // 볼 번호 텍스트 (고대비)
        ctx.textAlign = 'center';
        ctx.font = 'bold 15px -apple-system, sans-serif';
        ctx.fillStyle = num <= 10 ? '#111827' : '#FFFFFF';
        ctx.fillText(String(num).padStart(2, '0'), cx, cy + 5);
      });

      // 지표 요약 (AC, 합계)
      ctx.textAlign = 'right';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText(`합:${game.metrics.sum} AC:${game.metrics.acValue}`, width - 35, startY + 4);

      // 행 구분선
      ctx.beginPath();
      ctx.moveTo(35, startY + 28);
      ctx.lineTo(width - 35, startY + 28);
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.stroke();

      startY += rowHeight;
    });

    // 3. 하단 바코드 & 주의문구
    const footerY = startY + 20;

    // 모조 바코드 라인 그리기
    const barcodeStartX = 70;
    const barcodeWidth = width - 140;
    ctx.fillStyle = '#0F101A';
    for (let x = 0; x < barcodeWidth; x += 4) {
      const barH = 32 + ((x * 17) % 15);
      if ((x % 7) !== 0) {
        ctx.fillRect(barcodeStartX + x, footerY, 2.5, barH);
      }
    }

    ctx.textAlign = 'center';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(`${nextDrwNo} - 8145060 - MALCHA-LOTTO - AI - QUANT`, width / 2, footerY + 55);

    ctx.font = '10px -apple-system, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('※ 본 추천 번호는 과거 데이터 기반 수리통계 시뮬레이션 결과이며 당첨을 보장하지 않습니다.', width / 2, footerY + 75);

    return canvas;
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => drawTicketCanvas(), 100);
    }
  }, [isOpen, games]);

  // PNG 다운로드
  const handleDownloadImage = () => {
    setIsExporting(true);
    const canvas = drawTicketCanvas();
    if (!canvas) {
      setIsExporting(false);
      return;
    }

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `malcha-lotto_${nextDrwNo}회차_추천티켓.png`;
    link.href = dataUrl;
    link.click();

    setIsExporting(false);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  // PDF 인쇄 (브라우저 print 다이얼로그 호출)
  const handlePrintPDF = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in print:p-0 print:bg-transparent">
      <div className="relative w-full max-w-xl bg-white dark:bg-[#121926] rounded-[32px] shadow-2xl border border-[#f1f3f6] dark:border-[#1F293D] overflow-hidden flex flex-col max-h-[90vh] print:border-none print:shadow-none print:max-h-none print:bg-transparent">
        {/* 모달 헤더 */}
        <div className="p-5 sm:p-6 border-b border-[#f1f3f6] dark:border-[#1F293D] flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#fff2e5] dark:bg-amber-950/40 text-[#ff8a00]">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#0f101a] dark:text-white font-rounded">
                로또 추천 티켓 출력 및 저장
              </h3>
              <p className="text-xs text-[#777885] dark:text-gray-400">
                제 {nextDrwNo}회차 추천 {games.length}게임을 이미지나 PDF로 보관하세요
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#777885] hover:text-[#0f101a] dark:hover:text-white hover:bg-[#f1f3f6] dark:hover:bg-[#1F293D] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 (티켓 프리뷰) */}
        <div className="p-6 overflow-y-auto flex flex-col items-center justify-center bg-[#fafbfe] dark:bg-[#0B0F19] print:bg-transparent print:p-0">
          <div className="print-ticket-container rounded-2xl shadow-lg border border-[#e2e8f0] dark:border-gray-800 overflow-hidden bg-white max-w-full print:shadow-none print:border-none">
            <canvas ref={canvasRef} className="w-full max-w-[480px] h-auto block" />
          </div>
        </div>

        {/* 모달 푸터 (출력 버튼) */}
        <div className="p-5 sm:p-6 border-t border-[#f1f3f6] dark:border-[#1F293D] flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121926] no-print">
          <span className="text-xs text-[#777885] dark:text-gray-400 font-medium">
            스마트폰 갤러리에 저장하거나 A4로 인쇄 가능합니다.
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrintPDF}
              className="px-5 py-3 rounded-[50px] bg-[#f1f3f6] dark:bg-[#1F293D] hover:bg-[#e9e2f6] text-xs font-extrabold text-[#0f101a] dark:text-white flex items-center gap-2 transition-all shadow-sm"
            >
              <Printer className="w-4 h-4 text-[#ff54bb]" />
              <span>PDF / 인쇄 출력</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={isExporting}
              className="btn-tangerine px-6 py-3 text-xs font-black flex items-center gap-2 shadow-md"
            >
              {downloadSuccess ? (
                <>
                  <CheckCircle className="w-4 h-4 text-white" />
                  <span>다운로드 완료!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-white" />
                  <span>이미지(PNG) 다운로드</span>
                  <RainbowIconTile className="w-4 h-4 shadow-none" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
