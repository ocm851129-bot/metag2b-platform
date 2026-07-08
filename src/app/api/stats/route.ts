import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [
    totalBids,
    activeBids,
    totalCompanies,
    totalResults,
    recentStats,
    bidsByType,
  ] = await Promise.all([
    prisma.bidNotice.count(),
    prisma.bidNotice.count({ where: { status: "ACTIVE" } }),
    prisma.company.count({ where: { isActive: true } }),
    prisma.bidResult.count(),
    prisma.dailyStats.findMany({ orderBy: { date: "desc" }, take: 7 }),
    prisma.bidNotice.groupBy({ by: ["bidType"], _count: { id: true } }),
  ]);

  return NextResponse.json({
    totalBids,
    activeBids,
    totalCompanies,
    totalResults,
    recentStats: recentStats.map((s) => ({
      ...s,
      totalAmount: s.totalAmount.toString(),
    })),
    bidsByType,
  });
}
