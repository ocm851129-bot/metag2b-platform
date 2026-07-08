import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BidType, SpecStatus, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") as BidType | null;
  const status = searchParams.get("status") as SpecStatus | null;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: Prisma.PreSpecWhereInput = {
    AND: [
      q ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { orgName: { contains: q, mode: "insensitive" } },
        ],
      } : {},
      type ? { bidType: type } : {},
      status ? { status } : {},
    ],
  };

  const [total, items] = await Promise.all([
    prisma.preSpec.count({ where }),
    prisma.preSpec.findMany({
      where,
      orderBy: { startDate: "desc" },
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
