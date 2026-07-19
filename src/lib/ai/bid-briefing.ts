import Anthropic from "@anthropic-ai/sdk";
import { BidNotice } from "@prisma/client";
import { PriceEstimate } from "@/lib/bid-price-estimate";
import { BID_TYPE_LABELS, formatAmount, formatDate } from "@/lib/utils";

export interface MyCompanyContext {
  name: string;
  overallScore: number;
  winRate: number;
  bidHistoryCount: number;
  industry: string | null;
  region: string | null;
}

export interface BidBriefingResult {
  briefing: string;
}

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) client = new Anthropic();
  return client;
}

type BidForBriefing = Pick<
  BidNotice,
  "title" | "orgName" | "bidType" | "category" | "region" | "budget" | "estimatedPrice" | "endDate" | "content"
>;

// 공고+낙찰률통계+(연결시)내 회사 이력을 종합해 AI 입찰 전략 브리핑 생성. 키 미설정 시 null 반환.
export async function generateBidBriefing(
  bid: BidForBriefing,
  priceEstimate: PriceEstimate | null,
  myCompany: MyCompanyContext | null
): Promise<BidBriefingResult | null> {
  const anthropic = getClient();
  if (!anthropic) return null;

  const facts = [
    `공고명: ${bid.title}`,
    `발주기관: ${bid.orgName}`,
    `입찰유형: ${BID_TYPE_LABELS[bid.bidType]}`,
    `업종/지역: ${bid.category || "-"} / ${bid.region || "-"}`,
    `예산: ${bid.budget ? formatAmount(BigInt(bid.budget.toString())) : "-"}`,
    `추정가격: ${bid.estimatedPrice ? formatAmount(BigInt(bid.estimatedPrice.toString())) : "-"}`,
    `마감일: ${formatDate(bid.endDate)}`,
  ];

  if (priceEstimate) {
    facts.push(
      `과거 유사낙찰(${priceEstimate.scope === "org" ? "동일 발주기관" : "동일 입찰유형 전체"} ${priceEstimate.sampleSize}건) ` +
        `낙찰률: 평균 ${priceEstimate.avg.toFixed(1)}%, 25~75백분위 ${priceEstimate.p25.toFixed(1)}~${priceEstimate.p75.toFixed(1)}%`
    );
  }

  if (myCompany) {
    facts.push(
      `우리 회사(${myCompany.name}) 정보: 종합평가점수 ${myCompany.overallScore}점, 낙찰률 ${myCompany.winRate}%, ` +
        `낙찰이력 ${myCompany.bidHistoryCount}건, 업종 ${myCompany.industry || "미상"}, 지역 ${myCompany.region || "미상"}`
    );
  }

  if (bid.content) {
    facts.push(`공고 원문 발췌:\n${bid.content.slice(0, 3000)}`);
  }

  const prompt = `당신은 한국 공공조달(나라장터) 입찰 전문 컨설턴트입니다. 아래 입찰공고 정보를 바탕으로 입찰 참여를 고려 중인 기업에게 간결한 전략 브리핑을 작성하세요.

${facts.join("\n")}

다음 형식으로 한국어 마크다운으로 작성하세요 (각 섹션 2~4문장, 과장 없이 제공된 사실에 근거해서):
## 참여 추천도
## 핵심 근거
## 리스크 요인
## 추천 투찰 전략
${myCompany ? "우리 회사 데이터가 있으니 회사의 강점/약점과 연결해서 조언하세요." : "회사 정보가 연결되어 있지 않으니 일반적인 조언을 제공하세요."}`;

  const response = await anthropic.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 1500,
    thinking: { type: "adaptive" },
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return null;

  return { briefing: textBlock.text };
}
