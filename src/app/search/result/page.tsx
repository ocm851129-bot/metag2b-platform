export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { ResultClient } from "./ResultClient";

export default async function BidResultPage() {
  const [items, total] = await Promise.all([
    prisma.bidResult.findMany({
      orderBy: { awardedDate: "desc" },
      take: 20,
      select: {
        id: true, title: true, orgName: true, bidType: true,
        awardedCompany: true, awardedAmount: true,
        winRate: true, bidCount: true, awardedDate: true,
      },
    }).catch(() => []),
    prisma.bidResult.count().catch(() => 0),
  ]);

  const serialized = items.map((r) => ({
    ...r,
    awardedAmount: r.awardedAmount?.toString() ?? null,
    awardedDate: r.awardedDate.toISOString(),
  }));

  return <ResultClient initialItems={serialized} initialTotal={total} />;
}
