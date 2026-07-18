import { BidType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface WinRateSample {
  title: string;
  orgName: string;
  awardedCompany: string;
  winRate: number;
  awardedDate: Date;
}

export interface PriceEstimate {
  scope: "org" | "bidType";
  sampleSize: number;
  avg: number;
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
  suggestedMin: number | null;
  suggestedMax: number | null;
  recentSamples: WinRateSample[];
}

const MIN_SAMPLES = 5;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

// 같은 발주기관 + 입찰유형의 과거 낙찰률 분포로 투찰가 구간을 추정한다.
// 표본이 부족하면(< 5건) 발주기관 조건을 풀고 입찰유형만으로 재조회.
export async function estimateBidPrice(
  bidType: BidType,
  orgName: string,
  basePrice: bigint | null
): Promise<PriceEstimate | null> {
  const selectFields = {
    title: true, orgName: true, awardedCompany: true, winRate: true, awardedDate: true,
  } as const;

  let results = await prisma.bidResult.findMany({
    where: { bidType, orgName, winRate: { not: null } },
    select: selectFields,
    orderBy: { awardedDate: "desc" },
    take: 100,
  });
  let scope: "org" | "bidType" = "org";

  if (results.length < MIN_SAMPLES) {
    results = await prisma.bidResult.findMany({
      where: { bidType, winRate: { not: null } },
      select: selectFields,
      orderBy: { awardedDate: "desc" },
      take: 200,
    });
    scope = "bidType";
  }

  if (results.length === 0) return null;

  const rates = results.map((r) => r.winRate!).sort((a, b) => a - b);
  const avg = rates.reduce((s, r) => s + r, 0) / rates.length;
  const median = percentile(rates, 50);
  const p25 = percentile(rates, 25);
  const p75 = percentile(rates, 75);
  const min = rates[0];
  const max = rates[rates.length - 1];

  const base = basePrice != null ? Number(basePrice) : null;

  return {
    scope,
    sampleSize: rates.length,
    avg, median, p25, p75, min, max,
    suggestedMin: base ? Math.round(base * (p25 / 100)) : null,
    suggestedMax: base ? Math.round(base * (p75 / 100)) : null,
    recentSamples: results.slice(0, 5).map((r) => ({ ...r, winRate: r.winRate! })),
  };
}
