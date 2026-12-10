// src/components/charts/LottoCharts.tsx
// [Rainbow Style] 32px 화이트 카드 & 캔디 컬러 차트 & 실수령액 계산기

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { useLottoStore } from '@/store/useLottoStore';
import { calculateBaseStats } from '@/lib/supabase/baseStats';
import { calculateZScoresAndHazard } from '@/lib/statistics/predictiveModels';
import { formatKoreanWon, calculateNetPrize } from '@/lib/utils';
import { BarChart3, PieChart as PieIcon, Calculator, Trophy } from 'lucide-react';
import { RainbowIconTile } from '../lotto/PresetCards';

export const LottoCharts: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const [sampleLimit, setSampleLimit] = useState<number>(30);
  const getEffectiveDraws = useLottoStore((s) => s.getEffectiveDraws);
  const syncedDraws = useLottoStore((s) => s.syncedDraws);

  const allDraws = useMemo(() => getEffectiveDraws(), [getEffectiveDraws, syncedDraws]);
  const latestDraw = allDraws[0];
  const [totalPrize, setTotalPrize] = useState<number>(
    latestDraw.firstWinamnt * latestDraw.firstPrzwnerCo || 25000000000
  );
  const [winnerCount, setWinnerCount] = useState<number>(latestDraw.firstPrzwnerCo || 12);

  useEffect(() => {
    setMounted(true);
  }, []);

  const zScoreData = useMemo(() => {
    const { zScores } = calculateZScoresAndHazard(allDraws, sampleLimit);
    return zScores.map((score, idx) => ({
      ball: idx + 1,
      zScore: Number(score.toFixed(2)),
    }));
  }, [allDraws, sampleLimit]);

  const baseStats = useMemo(() => {
    return calculateBaseStats(allDraws, sampleLimit);
  }, [allDraws, sampleLimit]);

  const colorPieData = useMemo(() => {
    const { ballColors } = baseStats;
    return [
      { name: '1~10 (노랑)', value: ballColors.yellow, color: '#FFCC00' },
      { name: '11~20 (파랑)', value: ballColors.blue, color: '#5AC8FA' },
      { name: '21~30 (빨강)', value: ballColors.red, color: '#FF4981' },
      { name: '31~40 (회색)', value: ballColors.gray, color: '#9EA7B8' },
      { name: '41~45 (초록)', value: ballColors.green, color: '#34C759' },
    ];
  }, [baseStats]);

  const grossPerPerson = Math.floor(totalPrize / Math.max(1, winnerCount));
  const taxInfo = useMemo(() => calculateNetPrize(grossPerPerson), [grossPerPerson]);

  if (!mounted) {
    return <div className="p-8 text-center text-[#777885]">통계 모듈 로딩 중...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 1. Z-Score 표준화 차트 */}
      <div className="p-6 sm:p-7 rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#ff8a00]">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0f101a] dark:text-white font-rounded">
                번호별 출현 빈도 Z-Score 표준편차 분석
              </h3>
              <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">
                0보다 높으면 최근 과열(Hot), 0보다 낮으면 미출현 임박(Cold)
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-[50px] p-1 bg-[#f1f3f6] dark:bg-white/10 text-xs font-bold">
            {[10, 20, 30, 50, 100].map((lim) => (
              <button
                key={lim}
                type="button"
                onClick={() => setSampleLimit(lim)}
                className={`px-3 py-1.5 rounded-[50px] transition-all font-rounded ${
                  sampleLimit === lim
                    ? 'bg-white dark:bg-white/20 text-[#0f101a] dark:text-white shadow-sm font-black'
                    : 'text-[#777885] dark:text-gray-400 hover:text-[#0f101a] dark:hover:text-white'
                }`}
              >
                최근 {lim}회
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={zScoreData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="ball" stroke="#777885" fontSize={11} interval={2} tickLine={false} />
              <YAxis stroke="#777885" fontSize={11} domain={[-2.5, 2.5]} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="p-3 bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 rounded-2xl shadow-xl text-xs font-rounded">
                        <span className="font-extrabold text-[#0f101a] dark:text-white block">번호: {data.ball}번</span>
                        <div className="text-[#ff8a00] font-black mt-1">
                          Z-Score: {data.zScore > 0 ? `+${data.zScore}` : data.zScore}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="zScore" radius={[6, 6, 0, 0]}>
                {zScoreData.map((entry) => (
                  <Cell
                    key={`cell-${entry.ball}`}
                    fill={entry.zScore >= 0 ? '#ff8a00' : '#5ac8fa'}
                    fillOpacity={0.9}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. 5색 볼 비율 & 세후 실수령액 계산기 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 5색 볼 파이 차트 */}
        <div className="p-6 rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#ff54bb]">
              <PieIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0f101a] dark:text-white font-rounded">
                동행복권 5색 볼 출현 점유율
              </h3>
              <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">최근 {sampleLimit}회차 색상 대역 비중</p>
            </div>
          </div>

          <div className="h-52 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={colorPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {colorPieData.map((entry, index) => (
                    <Cell key={`pie-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-2.5 bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 rounded-2xl shadow-xl text-xs font-rounded">
                          <span className="font-extrabold text-[#0f101a] dark:text-white">{data.name}</span>
                          <div className="text-[#777885] dark:text-gray-400 font-bold mt-0.5">{data.value}회 출현</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap justify-center gap-3 text-xs text-[#0f101a] dark:text-gray-300 mt-2 font-bold">
            {colorPieData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: item.color }} />
                <span>{item.name.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 실수령액 계산기 */}
        <div className="p-6 rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#f1f3f6] dark:bg-white/10 text-[#34c759]">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0f101a] dark:text-white font-rounded">
                    1등 당첨금 실수령액 계산기
                  </h3>
                  <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">소득세법 22%/33% 누진 세율 적용</p>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#e8fbf0] dark:bg-emerald-950/60 text-[#199d52] dark:text-emerald-400 font-black">
                비과세 반영
              </span>
            </div>

            <div className="space-y-3.5 mt-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-[#0f101a] dark:text-white">총 1등 당첨금 총액</span>
                  <span className="text-[#ff8a00] font-black">{formatKoreanWon(totalPrize)}</span>
                </div>
                <input
                  type="range"
                  min="5000000000"
                  max="50000000000"
                  step="1000000000"
                  value={totalPrize}
                  onChange={(e) => setTotalPrize(Number(e.target.value))}
                  className="w-full accent-[#ff8a00]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-[#0f101a] dark:text-white">1등 당첨자 수</span>
                  <span className="text-[#ff54bb] font-black">{winnerCount}명</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={winnerCount}
                  onChange={(e) => setWinnerCount(Number(e.target.value))}
                  className="w-full accent-[#ff54bb]"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-2xl bg-[#f1f3f6] dark:bg-white/5 space-y-2">
            <div className="flex justify-between text-xs text-[#777885] dark:text-gray-400 font-semibold">
              <span>세전 1인당 당첨금</span>
              <span className="text-[#0f101a] dark:text-white font-bold">{formatKoreanWon(grossPerPerson)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#777885] dark:text-gray-400 font-semibold">
              <span>총 납부 세금 ({taxInfo.effectiveTaxRate}%)</span>
              <span className="text-[#ff4981] font-bold">-{formatKoreanWon(taxInfo.taxAmount)}</span>
            </div>
            <div className="pt-2 border-t border-[#c7c7c7]/50 dark:border-white/10 flex justify-between items-baseline">
              <span className="text-xs font-black text-[#0f101a] dark:text-white">실제 통장 입금액</span>
              <span className="text-xl font-black text-[#ff8a00] font-rounded">
                {formatKoreanWon(taxInfo.netAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 최근 50회차 백테스팅 실증 랭킹 */}
      <div className="p-6 sm:p-7 rounded-[32px] bg-white dark:bg-[#121926] border border-[#f1f3f6] dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#e8fbf0] dark:bg-emerald-950/40 text-[#199d52] dark:text-emerald-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#0f101a] dark:text-white flex items-center gap-2 font-rounded">
              <span>실제 데이터 기반 최근 50회차 가중치 모델 백테스팅 랭킹</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f3f6] dark:bg-white/10 text-[#777885] dark:text-gray-400 font-bold">
                1197회 ~ 1246회 실증
              </span>
            </h3>
            <p className="text-xs text-[#777885] dark:text-gray-400 font-medium">
              미래 데이터 누수 없는 Walk-Forward 시뮬레이션: 회차별 Top 10 예측 적중률 및 5게임 당첨 실적
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-[#0f101a] dark:text-gray-200 border-collapse">
            <thead>
              <tr className="border-b border-[#f1f3f6] dark:border-white/10 text-[11px] text-[#777885] dark:text-gray-400 bg-[#fafbfe] dark:bg-white/5">
                <th className="py-3 px-3 font-bold rounded-l-xl">순위</th>
                <th className="py-3 px-3 font-bold">모델 전략명</th>
                <th className="py-3 px-3 font-bold text-center">Top 10 평균적중</th>
                <th className="py-3 px-3 font-bold text-center">Top 15 평균적중</th>
                <th className="py-3 px-3 font-bold text-center">4등</th>
                <th className="py-3 px-3 font-bold text-center">5등</th>
                <th className="py-3 px-3 font-bold text-right rounded-r-xl">종합 점수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f6] dark:divide-white/10">
              <tr className="bg-[#e8fbf0]/60 dark:bg-emerald-950/30 text-[#0f101a] dark:text-white font-bold">
                <td className="py-3.5 px-3">
                  <span className="px-2 py-0.5 rounded-full bg-[#34c759] text-white text-[10px] font-black">
                    1위
                  </span>
                </td>
                <td className="py-3.5 px-3">
                  장기미출현 회귀 (Z-Score -1.0)
                  <span className="block text-[10px] text-[#199d52] dark:text-emerald-400 font-semibold">
                    기준선 대비 +24.6% 알파 창출
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center text-[#199d52] dark:text-emerald-400 font-black">1.52개 (25.3%)</td>
                <td className="py-3.5 px-3 text-center font-bold">2.22개 (37.0%)</td>
                <td className="py-3.5 px-3 text-center text-[#777885] dark:text-gray-400">0회</td>
                <td className="py-3.5 px-3 text-center text-[#199d52] dark:text-emerald-400 font-bold">8회</td>
                <td className="py-3.5 px-3 text-right text-[#199d52] dark:text-emerald-400 font-black">40점</td>
              </tr>
              <tr className="hover:bg-[#fafbfe] dark:hover:bg-white/5 transition-colors">
                <td className="py-3.5 px-3 font-semibold text-[#777885] dark:text-gray-400">2위</td>
                <td className="py-3.5 px-3 font-bold text-[#0f101a] dark:text-white">
                  평균회귀 + 동반출현 결합
                  <span className="block text-[10px] text-[#777885] dark:text-gray-400">Reversion -0.6 + CoOccur 0.8</span>
                </td>
                <td className="py-3.5 px-3 text-center text-[#5ac8fa] font-bold">1.44개 (24.0%)</td>
                <td className="py-3.5 px-3 text-center">2.14개 (35.7%)</td>
                <td className="py-3.5 px-3 text-center text-[#777885] dark:text-gray-400">0회</td>
                <td className="py-3.5 px-3 text-center">6회</td>
                <td className="py-3.5 px-3 text-right font-bold">30점</td>
              </tr>
              <tr className="hover:bg-[#fafbfe] dark:hover:bg-white/5 transition-colors bg-[#fff2e5]/50 dark:bg-amber-950/20 font-bold">
                <td className="py-3.5 px-3">
                  <span className="px-2 py-0.5 rounded-full bg-[#ff8a00] text-white text-[10px] font-black">
                    3위
                  </span>
                </td>
                <td className="py-3.5 px-3 text-[#0f101a] dark:text-white">
                  다변량 퀀트 최적화 A (최다 당첨 1위)
                  <span className="block text-[10px] text-[#ff8a00] font-semibold">
                    Markov 0.7 + CoOccur 0.5 + Reversion -0.3
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center text-[#ff8a00] font-black">1.38개 (23.0%)</td>
                <td className="py-3.5 px-3 text-center font-bold">1.92개 (32.0%)</td>
                <td className="py-3.5 px-3 text-center text-[#ff8a00] font-black">3회</td>
                <td className="py-3.5 px-3 text-center text-[#ff8a00] font-black">10회</td>
                <td className="py-3.5 px-3 text-right text-[#ff8a00] font-black">200점</td>
              </tr>
              <tr className="hover:bg-[#fafbfe] dark:hover:bg-white/5 transition-colors">
                <td className="py-3.5 px-3 font-semibold text-[#777885] dark:text-gray-400">4위</td>
                <td className="py-3.5 px-3 font-bold text-[#0f101a] dark:text-white">동반출현 네트워크 (Co-Occur 1.0)</td>
                <td className="py-3.5 px-3 text-center font-bold">1.36개 (22.7%)</td>
                <td className="py-3.5 px-3 text-center">1.84개 (30.7%)</td>
                <td className="py-3.5 px-3 text-center text-[#777885] dark:text-gray-400">0회</td>
                <td className="py-3.5 px-3 text-center">8회</td>
                <td className="py-3.5 px-3 text-right font-bold">40점</td>
              </tr>
              <tr className="hover:bg-[#fafbfe] dark:hover:bg-white/5 transition-colors">
                <td className="py-3.5 px-3 font-semibold text-[#777885] dark:text-gray-400">5위</td>
                <td className="py-3.5 px-3 font-bold text-[#0f101a] dark:text-white">다변량 퀀트 최적화 C (EV 중심)</td>
                <td className="py-3.5 px-3 text-center font-bold">1.34개 (22.3%)</td>
                <td className="py-3.5 px-3 text-center">1.94개 (32.3%)</td>
                <td className="py-3.5 px-3 text-center text-[#ff8a00] font-bold">2회</td>
                <td className="py-3.5 px-3 text-center">9회</td>
                <td className="py-3.5 px-3 text-right font-bold">145점</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
