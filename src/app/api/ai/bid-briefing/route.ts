import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { estimateBidPrice } from "@/lib/bid-price-estimate";
import { generateBidBriefing } from "@/lib/ai/bid-briefing";
import { computeCompanyScore } from "@/lib/scoring";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const bidNoticeId = typeof body.bidNoticeId === "string" ? body.bidNoticeId : "";
  if (!bidNoticeId) return NextResponse.json({ error: "bidNoticeId가 필요합니다." }, { status: 400 });

  const bid = await prisma.bidNotice.findUnique({ where: { id: bidNoticeId } });
  if (!bid) return NextResponse.json({ error: "공고를 찾을 수 없습니다." }, { status: 404 });

  const basePrice = bid.estimatedPrice ?? bid.budget;
  const priceEstimate = basePrice ? await estimateBidPrice(bid.bidType, bid.orgName, basePrice) : null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      myCompany: {
        include: {
          financials: { orderBy: { year: "desc" } },
          bidHistory: { orderBy: { bidDate: "desc" } },
        },
      },
    },
  });

  const myCompanyContext = user?.myCompany
    ? (() => {
        const score = computeCompanyScore(user.myCompany!, user.myCompany!.financials, user.myCompany!.bidHistory);
        const awardedCount = user.myCompany!.bidHistory.filter((b) => b.isAwarded).length;
        const winRate = user.myCompany!.bidHistory.length > 0
          ? Math.round((awardedCount / user.myCompany!.bidHistory.length) * 100)
          : 0;
        return {
          name: user.myCompany!.name,
          overallScore: score.overall,
          winRate,
          bidHistoryCount: user.myCompany!.bidHistory.length,
          industry: user.myCompany!.industry,
          region: user.myCompany!.region,
        };
      })()
    : null;

  try {
    const result = await generateBidBriefing(bid, priceEstimate, myCompanyContext);
    if (!result) {
      return NextResponse.json(
        { error: "AI 브리핑을 사용하려면 관리자가 ANTHROPIC_API_KEY를 설정해야 합니다." },
        { status: 503 }
      );
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI 브리핑 생성 실패" },
      { status: 500 }
    );
  }
}
