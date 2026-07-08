export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { CompanyClient } from "./CompanyClient";

export default async function CompanyPage() {
  const [items, total] = await Promise.all([
    prisma.company.findMany({
      where: { isActive: true },
      orderBy: { viewCount: "desc" },
      take: 20,
      select: {
        id: true, bizNo: true, name: true, ceoName: true,
        region: true, industry: true, companySize: true,
        employeeCount: true, annualRevenue: true, establishDate: true, viewCount: true,
      },
    }).catch(() => []),
    prisma.company.count({ where: { isActive: true } }).catch(() => 0),
  ]);

  const serialized = items.map((c) => ({
    ...c,
    annualRevenue: c.annualRevenue?.toString() ?? null,
    establishDate: c.establishDate?.toISOString() ?? null,
  }));

  return <CompanyClient initialItems={serialized} initialTotal={total} />;
}
