import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bid = await prisma.bidNotice.findUnique({
    where: { id },
    include: { bidResults: { take: 3, orderBy: { awardedDate: "desc" } } },
  });
  if (!bid) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.bidNotice.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  return NextResponse.json({
    ...bid,
    budget: bid.budget?.toString(),
    estimatedPrice: bid.estimatedPrice?.toString(),
  });
}
