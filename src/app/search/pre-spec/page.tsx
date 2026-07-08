export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { PreSpecClient } from "./PreSpecClient";

export default async function PreSpecPage() {
  const [items, total] = await Promise.all([
    prisma.preSpec.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, specNo: true, title: true, orgName: true,
        bidType: true, category: true, budget: true,
        startDate: true, endDate: true, status: true, viewCount: true,
      },
    }).catch(() => []),
    prisma.preSpec.count().catch(() => 0),
  ]);

  const serialized = items.map((s) => ({
    ...s,
    budget: s.budget?.toString() ?? null,
    startDate: s.startDate.toISOString(),
    endDate: s.endDate.toISOString(),
  }));

  return <PreSpecClient initialItems={serialized} initialTotal={total} />;
}
