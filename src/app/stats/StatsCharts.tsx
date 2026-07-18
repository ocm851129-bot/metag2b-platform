"use client";

import {
  ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAmount } from "@/lib/utils";

// 고정 카테고리 색상 — 정렬/데이터 유무와 무관하게 유형별로 항상 같은 색을 사용
const BID_TYPE_COLORS: Record<string, string> = {
  CONSTRUCTION: "#2a78d6",
  SERVICE: "#008300",
  GOODS: "#e87ba4",
  FOREIGN: "#eda100",
  RESEARCH: "#1baf7a",
  ETC: "#eb6834",
};

const CHART_INK = "#52514e";
const CHART_GRID = "#e1e0d9";
const CHART_MUTED = "#898781";

interface WinRateByType {
  bidType: string;
  label: string;
  avgWinRate: number;
  count: number;
}

interface MonthlyPoint {
  month: string;
  amount: number;
}

function WinRateTooltip({ active, payload }: { active?: boolean; payload?: { payload: WinRateByType }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm px-3 py-2 text-xs">
      <div className="font-semibold text-gray-900">{d.label}</div>
      <div className="text-gray-600 mt-0.5">평균 낙찰률 {d.avgWinRate.toFixed(1)}%</div>
      <div className="text-gray-400">{d.count.toLocaleString()}건</div>
    </div>
  );
}

function MonthlyTooltip({ active, payload }: { active?: boolean; payload?: { payload: MonthlyPoint }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm px-3 py-2 text-xs">
      <div className="font-semibold text-gray-900">{d.month}</div>
      <div className="text-gray-600 mt-0.5">{formatAmount(BigInt(Math.round(d.amount)))}</div>
    </div>
  );
}

export function StatsCharts({ winRateByType, monthly }: { winRateByType: WinRateByType[]; monthly: MonthlyPoint[] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader><CardTitle className="text-base">업종별 평균 낙찰률</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={winRateByType} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART_MUTED }} axisLine={{ stroke: CHART_GRID }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: CHART_MUTED }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<WinRateTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                <Bar dataKey="avgWinRate" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {winRateByType.map((d) => (
                    <Cell key={d.bidType} fill={BID_TYPE_COLORS[d.bidType] ?? CHART_INK} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">월별 낙찰금액 추이</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: CHART_MUTED }} axisLine={{ stroke: CHART_GRID }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: CHART_MUTED }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatAmount(BigInt(Math.round(v)))}
                  width={80}
                />
                <Tooltip content={<MonthlyTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                <Bar dataKey="amount" fill="#2a78d6" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
