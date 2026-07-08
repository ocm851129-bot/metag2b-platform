import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      financials: { orderBy: { year: "desc" } },
      bidHistory: { orderBy: { bidDate: "desc" }, take: 20 },
    },
  });
  if (!company) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.company.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  return NextResponse.json({
    ...company,
    capital: company.capital?.toString(),
    annualRevenue: company.annualRevenue?.toString(),
    financials: company.financials.map((f) => ({
      ...f,
      revenue: f.revenue?.toString(),
      operatingProfit: f.operatingProfit?.toString(),
      netProfit: f.netProfit?.toString(),
      totalAssets: f.totalAssets?.toString(),
      totalDebt: f.totalDebt?.toString(),
      equity: f.equity?.toString(),
    })),
    bidHistory: company.bidHistory.map((b) => ({
      ...b,
      bidAmount: b.bidAmount?.toString(),
    })),
  });
}
