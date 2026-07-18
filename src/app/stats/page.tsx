export const dynamic = "force-dynamic";

import { BarChart3, Award, Building2, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatAmount, BID_TYPE_LABELS } from "@/lib/utils";
import { StatsCharts } from "./StatsCharts";

export default async function StatsPage() {
  const [totalResults, totalAmountAgg, avgWinRateAgg, byType, topOrgs, topCompanies] = await Promise.all([
    prisma.bidResult.count(),
    prisma.bidResult.aggregate({ _sum: { awardedAmount: true } }),
    prisma.bidResult.aggregate({ _avg: { winRate: true } }),
    prisma.bidResult.groupBy({
      by: ["bidType"],
      where: { winRate: { not: null } },
      _avg: { winRate: true },
      _count: { id: true },
    }),
    prisma.bidResult.groupBy({
      by: ["orgName"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    prisma.bidResult.groupBy({
      by: ["awardedCompany"],
      _count: { id: true },
      _sum: { awardedAmount: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
  ]);

  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
  const monthlyRaw = await prisma.bidResult.findMany({
    where: { awardedDate: { gte: twelveMonthsAgo }, awardedAmount: { not: null } },
    select: { awardedDate: true, awardedAmount: true },
  });
  const monthlyMap = new Map<string, bigint>();
  for (const r of monthlyRaw) {
    const key = `${r.awardedDate.getFullYear()}-${String(r.awardedDate.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, (monthlyMap.get(key) ?? BigInt(0)) + (r.awardedAmount ?? BigInt(0)));
  }
  const monthly = [...monthlyMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({ month, amount: Number(amount) }));

  const winRateByType = byType
    .filter((t) => t._avg.winRate != null)
    .map((t) => ({
      bidType: t.bidType,
      label: BID_TYPE_LABELS[t.bidType],
      avgWinRate: Math.round((t._avg.winRate ?? 0) * 10) / 10,
      count: t._count.id,
    }));

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" /> 낙찰 통계
          </h1>
          <p className="text-sm text-gray-500 mt-1">실제 낙찰결과 데이터를 기반으로 한 업종별·기관별·기업별 통계입니다.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "총 낙찰건수", value: `${totalResults.toLocaleString()}건`, icon: Award, color: "text-blue-600 bg-blue-50" },
            { label: "총 낙찰금액", value: formatAmount(totalAmountAgg._sum.awardedAmount ?? BigInt(0)), icon: TrendingUp, color: "text-green-600 bg-green-50" },
            { label: "평균 낙찰률", value: `${(avgWinRateAgg._avg.winRate ?? 0).toFixed(1)}%`, icon: BarChart3, color: "text-purple-600 bg-purple-50" },
            { label: "발주기관 수", value: `${topOrgs.length > 0 ? "10+" : "0"}`, icon: Building2, color: "text-orange-600 bg-orange-50" },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-lg font-bold text-gray-900">{s.value}</div>
                  <div className="text-xs text-gray-500">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <StatsCharts winRateByType={winRateByType} monthly={monthly} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">발주기관 TOP 10 (낙찰건수)</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topOrgs.map((o, i) => (
                  <div key={o.orgName} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-50 last:border-0">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs flex items-center justify-center shrink-0">{i + 1}</span>
                      <span className="text-gray-800 truncate">{o.orgName}</span>
                    </span>
                    <span className="font-semibold text-gray-900 shrink-0 ml-2">{o._count.id.toLocaleString()}건</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">수주기업 TOP 10 (낙찰건수)</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topCompanies.map((c, i) => (
                  <div key={c.awardedCompany} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-50 last:border-0">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs flex items-center justify-center shrink-0">{i + 1}</span>
                      <span className="text-gray-800 truncate">{c.awardedCompany}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-xs text-gray-400">{formatAmount(c._sum.awardedAmount ?? BigInt(0))}</span>
                      <span className="font-semibold text-gray-900">{c._count.id.toLocaleString()}건</span>
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
