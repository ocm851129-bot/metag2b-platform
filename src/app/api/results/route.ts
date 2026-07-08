import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BidType, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") as BidType | null;
  const region = searchParams.get("region") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: Prisma.BidResultWhereInput = {
    AND: [
      q ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { orgName: { contains: q, mode: "insensitive" } },
          { awardedCompany: { contains: q, mode: "insensitive" } },
        ],
      } : {},
      type ? { bidType: type } : {},
    ],
  };

  const [total, items] = await Promise.all([
    prisma.bidResult.count({ where }),
    prisma.bidResult.findMany({
      where,
      orderBy: { awardedDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { bidders: { where: { isAwarded: true }, take: 1 } },
    }),
  ]);

  return NextResponse.json({
    items: items.map((i) => ({
      ...i,
      awardedAmount: i.awardedAmount?.toString(),
      bidders: i.bidders.map((b) => ({ ...b, bidAmount: b.bidAmount?.toString() })),
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}
