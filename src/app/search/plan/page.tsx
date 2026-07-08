export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { PlanClient } from "./PlanClient";

export default async function PlanPage() {
  const [items, total] = await Promise.all([
    prisma.procurementPlan.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, planNo: true, title: true, orgName: true,
        bidType: true, region: true, budget: true,
        planYear: true, planQuarter: true, planMonth: true, status: true,
      },
    }).catch(() => []),
    prisma.procurementPlan.count().catch(() => 0),
  ]);

  const serialized = items.map((p) => ({
    ...p,
    budget: p.budget?.toString() ?? null,
  }));

  return <PlanClient initialItems={serialized} initialTotal={total} />;
}
