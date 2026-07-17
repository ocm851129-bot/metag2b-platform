import { Company, CompanyFinancial, CompanyBidHistory } from "@prisma/client";

const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));

const SCALE_SCORE: Record<string, number> = {
  STARTUP: 20,
  MICRO: 40,
  SMALL: 60,
  MIDDLE: 80,
  LARGE: 100,
};

export interface CompanyScore {
  quantitative: number;
  qualitative: number;
  overall: number;
  breakdown: {
    financialHealth: number;
    profitability: number;
    bidCapability: number;
    scale: number;
    longevity: number;
    diversification: number;
    recency: number;
  };
}

export function computeCompanyScore(
  company: Pick<Company, "companySize" | "establishDate">,
  financials: Pick<CompanyFinancial, "year" | "revenue" | "netProfit" | "debtRatio">[],
  bidHistory: Pick<CompanyBidHistory, "bidType" | "isAwarded" | "bidDate">[]
): CompanyScore {
  const latest = [...financials].sort((a, b) => b.year - a.year)[0];

  const financialHealth = clamp(100 - (latest?.debtRatio ?? 70));

  const revenue = latest?.revenue ? Number(latest.revenue) : 0;
  const netProfit = latest?.netProfit ? Number(latest.netProfit) : 0;
  const profitability = revenue > 0 ? clamp((netProfit / revenue) * 100 * 5) : 50;

  const awardedCount = bidHistory.filter((b) => b.isAwarded).length;
  const bidCapability = bidHistory.length > 0 ? clamp((awardedCount / bidHistory.length) * 100) : 0;

  const scale = (company.companySize && SCALE_SCORE[company.companySize]) ?? 50;

  const quantitative = Math.round(
    financialHealth * 0.3 + profitability * 0.2 + bidCapability * 0.3 + scale * 0.2
  );

  const yearsSince = company.establishDate
    ? (Date.now() - company.establishDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    : null;
  const longevity = yearsSince !== null ? clamp((yearsSince / 20) * 100) : 50;

  const distinctTypes = new Set(bidHistory.map((b) => b.bidType)).size;
  const diversification = clamp((distinctTypes / 6) * 100);

  const lastBidDate = bidHistory.length
    ? new Date(Math.max(...bidHistory.map((b) => b.bidDate.getTime())))
    : null;
  let recency = 0;
  if (lastBidDate) {
    const daysSince = (Date.now() - lastBidDate.getTime()) / (24 * 60 * 60 * 1000);
    recency = daysSince <= 90 ? 100 : daysSince <= 180 ? 70 : daysSince <= 365 ? 40 : 10;
  }

  const qualitative = Math.round(longevity * 0.4 + diversification * 0.3 + recency * 0.3);

  const overall = Math.round(quantitative * 0.6 + qualitative * 0.4);

  return {
    quantitative,
    qualitative,
    overall,
    breakdown: { financialHealth, profitability, bidCapability, scale, longevity, diversification, recency },
  };
}

export interface CompetitorCandidate {
  company: Company;
  financials: Pick<CompanyFinancial, "year" | "revenue" | "netProfit" | "debtRatio">[];
  bidHistory: Pick<CompanyBidHistory, "bidType" | "isAwarded" | "bidDate">[];
}

export interface CompetitorResult extends CompetitorCandidate {
  score: CompanyScore;
  matchScore: number;
}

export function findCompetitors(
  target: Pick<Company, "id" | "industry" | "region">,
  candidates: CompetitorCandidate[],
  limit = 5
): CompetitorResult[] {
  const ranked = candidates
    .filter((c) => c.company.id !== target.id)
    .map((c) => {
      const score = computeCompanyScore(c.company, c.financials, c.bidHistory);
      const industryMatch = target.industry && c.company.industry === target.industry ? 2 : 0;
      const regionMatch = target.region && c.company.region === target.region ? 1 : 0;
      const matchScore = industryMatch + regionMatch + score.breakdown.bidCapability / 100;
      return { ...c, score, matchScore };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return ranked.slice(0, limit);
}
