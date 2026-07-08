import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BidType, BidStatus, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") as BidType | null;
  const status = searchParams.get("status") as BidStatus | null;
  const region = searchParams.get("region") || "";
  const category = searchParams.get("category") || "";
  const minBudget = searchParams.get("minBudget");
  const maxBudget = searchParams.get("maxBudget");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

  const where: Prisma.BidNoticeWhereInput = {
    AND: [
      q ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { orgName: { contains: q, mode: "insensitive" } },
          { noticeNo: { contains: q } },
        ],
      } : {},
      type ? { bidType: type } : {},
      status ? { status } : {},
      region ? { region: { contains: region } } : {},
      category ? { category: { contains: category, mode: "insensitive" } } : {},
      minBudget ? { budget: { gte: BigInt(minBudget) } } : {},
      maxBudget ? { budget: { lte: BigInt(maxBudget) } } : {},
    ],
  };

  const [total, items] = await Promise.all([
    prisma.bidNotice.count({ where }),
    prisma.bidNotice.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, noticeNo: true, title: true, orgName: true,
        bidType: true, status: true, region: true, category: true,
        budget: true, endDate: true, startDate: true, viewCount: true,
        bidMethod: true, contractMethod: true, createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    items: items.map((i) => ({ ...i, budget: i.budget?.toString() })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
}
