import { prisma } from "@/lib/prisma";
import { BID_TYPE_LABELS } from "@/lib/utils";

export interface RecommendedBid {
  id: string;
  noticeNo: string;
  title: string;
  orgName: string;
  bidType: string;
  status: string;
  region: string;
  category: string;
  budget: string | null;
  endDate: string;
  viewCount: number;
  score: number;
  reasons: string[];
}

const BID_SELECT = {
  id: true, noticeNo: true, title: true, orgName: true,
  bidType: true, status: true, region: true, category: true,
  budget: true, endDate: true, viewCount: true,
} as const;

export async function getRecommendedBids(userId: string, limit = 8): Promise<RecommendedBid[]> {
  const [bookmarkedBids, alerts, searchHistory] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId, type: "BID" },
      include: { bidNotice: { select: { bidType: true, region: true, category: true } } },
    }),
    prisma.alert.findMany({ where: { userId, isActive: true } }),
    prisma.searchHistory.findMany({
      where: { userId, type: "BID" },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const excludeIds = bookmarkedBids.map((b) => b.bidNoticeId).filter((id): id is string => !!id);

  const bidTypeCounts = new Map<string, number>();
  const regionCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const keywords = new Set<string>();

  for (const bm of bookmarkedBids) {
    if (!bm.bidNotice) continue;
    bidTypeCounts.set(bm.bidNotice.bidType, (bidTypeCounts.get(bm.bidNotice.bidType) || 0) + 1);
    regionCounts.set(bm.bidNotice.region, (regionCounts.get(bm.bidNotice.region) || 0) + 1);
    categoryCounts.set(bm.bidNotice.category, (categoryCounts.get(bm.bidNotice.category) || 0) + 1);
  }
  for (const alert of alerts) {
    for (const t of alert.bidTypes) bidTypeCounts.set(t, (bidTypeCounts.get(t) || 0) + 1);
    for (const r of alert.regions) regionCounts.set(r, (regionCounts.get(r) || 0) + 1);
    for (const c of alert.categories) categoryCounts.set(c, (categoryCounts.get(c) || 0) + 1);
    for (const k of alert.keywords) keywords.add(k.toLowerCase());
  }
  for (const sh of searchHistory) keywords.add(sh.keyword.toLowerCase());

  const hasSignal = bidTypeCounts.size > 0 || regionCounts.size > 0 || categoryCounts.size > 0 || keywords.size > 0;

  const candidates = await prisma.bidNotice.findMany({
    where: { status: { in: ["ACTIVE", "UPCOMING"] }, id: { notIn: excludeIds } },
    select: BID_SELECT,
    orderBy: { viewCount: "desc" },
    take: 300,
  });

  const serialize = (bid: (typeof candidates)[number], score: number, reasons: string[]): RecommendedBid => ({
    ...bid,
    budget: bid.budget?.toString() ?? null,
    endDate: bid.endDate.toISOString(),
    score,
    reasons,
  });

  if (!hasSignal) {
    return candidates.slice(0, limit).map((bid) => serialize(bid, 0, []));
  }

  const scored = candidates
    .map((bid) => {
      let score = 0;
      const reasons: string[] = [];

      if (bidTypeCounts.has(bid.bidType)) {
        score += 3;
        reasons.push(`관심 유형: ${BID_TYPE_LABELS[bid.bidType] || bid.bidType}`);
      }
      if (regionCounts.has(bid.region)) {
        score += 2;
        reasons.push(`관심 지역: ${bid.region}`);
      }
      if (categoryCounts.has(bid.category)) {
        score += 2;
        reasons.push(`관심 분야: ${bid.category}`);
      }
      for (const kw of keywords) {
        if (bid.title.toLowerCase().includes(kw)) {
          score += 1;
          reasons.push(`키워드: ${kw}`);
          break;
        }
      }

      return { bid, score, reasons };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.bid.endDate.getTime() - b.bid.endDate.getTime());

  const result = scored.slice(0, limit).map(({ bid, score, reasons }) => serialize(bid, score, reasons));

  if (result.length < limit) {
    const usedIds = new Set(result.map((r) => r.id));
    const fillers = candidates
      .filter((bid) => !usedIds.has(bid.id))
      .slice(0, limit - result.length)
      .map((bid) => serialize(bid, 0, []));
    result.push(...fillers);
  }

  return result;
}
