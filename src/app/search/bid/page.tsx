export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { BidSearchClient } from "./BidSearchClient";

export default async function BidSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const type = params.type || "";

  const where = {
    ...(q ? {
      OR: [
        { title: { contains: q, mode: "insensitive" as const } },
        { orgName: { contains: q, mode: "insensitive" as const } },
        { noticeNo: { contains: q } },
      ],
    } : {}),
    ...(type && type !== "all" ? { bidType: type as never } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.bidNotice.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, noticeNo: true, title: true, orgName: true,
        bidType: true, status: true, region: true, category: true,
        budget: true, endDate: true, startDate: true,
        viewCount: true, bidMethod: true, contractMethod: true, createdAt: true,
      },
    }).catch(() => []),
    prisma.bidNotice.count({ where }).catch(() => 0),
  ]);

  const serialized = items.map((b) => ({
    ...b,
    budget: b.budget?.toString() ?? null,
    endDate: b.endDate.toISOString(),
    startDate: b.startDate.toISOString(),
    createdAt: b.createdAt.toISOString(),
  }));

  return (
    <BidSearchClient
      initialItems={serialized}
      initialTotal={total}
      initialQuery={q}
      initialType={type}
    />
  );
}
