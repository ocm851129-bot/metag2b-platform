export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { CompanyClient } from "./CompanyClient";

export default async function CompanyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const q = params.q || "";

  const where = {
    isActive: true,
    ...(q ? {
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { bizNo: { contains: q } },
        { ceoName: { contains: q, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.company.findMany({
      where,
      orderBy: { viewCount: "desc" },
      take: 20,
      select: {
        id: true, bizNo: true, name: true, ceoName: true,
        region: true, industry: true, companySize: true,
        employeeCount: true, annualRevenue: true, establishDate: true, viewCount: true, bizStatus: true,
      },
    }).catch(() => []),
    prisma.company.count({ where }).catch(() => 0),
  ]);

  const serialized = items.map((c) => ({
    ...c,
    annualRevenue: c.annualRevenue?.toString() ?? null,
    establishDate: c.establishDate?.toISOString() ?? null,
  }));

  return <CompanyClient initialItems={serialized} initialTotal={total} initialQuery={q} />;
}
