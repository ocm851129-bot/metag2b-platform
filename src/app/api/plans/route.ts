import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BidType, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") as BidType | null;
  const region = searchParams.get("region") || "";
  const year = searchParams.get("year");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: Prisma.ProcurementPlanWhereInput = {
    AND: [
      q ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { orgName: { contains: q, mode: "insensitive" } },
        ],
      } : {},
      type ? { bidType: type } : {},
      region ? { region: { contains: region } } : {},
      year ? { planYear: parseInt(year) } : {},
    ],
  };

  const [total, items] = await Promise.all([
    prisma.procurementPlan.count({ where }),
    prisma.procurementPlan.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    items: items.map((i) => ({ ...i, budget: i.budget?.toString() })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}
