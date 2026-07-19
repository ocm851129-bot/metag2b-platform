export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Calendar, MapPin, DollarSign, FileText, Phone, Eye, Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookmarkButton } from "@/components/bookmark-button";
import { AIBidBriefing } from "@/components/ai-bid-briefing";
import { prisma } from "@/lib/prisma";
import { formatAmount, formatAmountFull, formatDate, formatDateTime, BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS, CONTRACT_METHOD_LABELS } from "@/lib/utils";
import { estimateBidPrice } from "@/lib/bid-price-estimate";

export default async function BidDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bid = await prisma.bidNotice.findUnique({ where: { id } });

  if (!bid) notFound();

  await prisma.bidNotice.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  // BidResult는 noticeNo로만 이어져 있고 bidNoticeId FK는 채워지지 않으므로 noticeNo로 직접 조회
  const bidResults = await prisma.bidResult.findMany({
    where: { noticeNo: bid.noticeNo },
    orderBy: { awardedDate: "desc" },
    take: 5,
  });

  const basePrice = bid.estimatedPrice ?? bid.budget;
  const priceEstimate = basePrice ? await estimateBidPrice(bid.bidType, bid.orgName, basePrice) : null;

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="mx-auto max-w-4xl">
        <Link href="/search/bid" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 mb-6">
          <ArrowLeft className="h-4 w-4" /> 입찰공고 목록으로
        </Link>

        {/* Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge>{BID_TYPE_LABELS[bid.bidType]}</Badge>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                  {BID_STATUS_LABELS[bid.status]}
                </span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 leading-snug">{bid.title}</h1>
              <div className="flex items-center gap-1 mt-2 text-sm text-gray-500">
                <Eye className="h-3.5 w-3.5" />
                <span>조회 {bid.viewCount.toLocaleString()}회</span>
                <span className="mx-2">·</span>
                <span>공고번호: {bid.noticeNo}</span>
              </div>
            </div>
            <BookmarkButton type="BID" bidNoticeId={bid.id} className="px-4 py-2 shrink-0" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <Building2 className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-gray-400">발주기관</div>
                <div className="font-medium text-gray-900">{bid.orgName}</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-gray-400">지역 / 업종</div>
                <div className="font-medium text-gray-900">{bid.region} · {bid.category}</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <DollarSign className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-gray-400">예산금액</div>
                <div className="font-medium text-gray-900">{bid.budget ? formatAmountFull(BigInt(bid.budget.toString())) : "-"}</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-gray-400">입찰기간</div>
                <div className="font-medium text-gray-900">{formatDate(bid.startDate)} ~ {formatDate(bid.endDate)}</div>
              </div>
            </div>
            {bid.openDate && (
              <div className="flex items-start gap-2">
                <Calendar className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">개찰일</div>
                  <div className="font-medium text-gray-900">{formatDateTime(bid.openDate)}</div>
                </div>
              </div>
            )}
            {bid.contact && (
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">담당자</div>
                  <div className="font-medium text-gray-900">{bid.contact} {bid.contactPhone}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">공고 상세</CardTitle></CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  {[
                    ["입찰 방식", bid.bidMethod === "ELECTRONIC" ? "전자입찰" : bid.bidMethod === "PAPER" ? "서면입찰" : "혼합"],
                    ["계약 방법", CONTRACT_METHOD_LABELS[bid.contractMethod]],
                    ["추정금액", bid.estimatedPrice ? formatAmountFull(BigInt(bid.estimatedPrice.toString())) : "-"],
                    ["나라장터 번호", bid.naraNo || "-"],
                    ["기관코드", bid.orgCode || "-"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-4">
                      <dt className="w-32 text-gray-500 shrink-0">{label}</dt>
                      <dd className="text-gray-900 font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>

            {bid.content && (
              <Card>
                <CardHeader><CardTitle className="text-base">공고 내용</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{bid.content}</div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <AIBidBriefing bidNoticeId={bid.id} />

            <Card>
              <CardHeader><CardTitle className="text-base">입찰 정보</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="text-xs text-blue-600 mb-1">마감까지</div>
                  <div className="text-2xl font-bold text-blue-700">
                    {Math.max(0, Math.ceil((new Date(bid.endDate).getTime() - Date.now()) / 86400000))}일
                  </div>
                  <div className="text-xs text-blue-500">{formatDateTime(bid.endDate)} 마감</div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">입찰시작</span>
                    <span className="text-gray-900">{formatDate(bid.startDate)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">입찰마감</span>
                    <span className="text-gray-900">{formatDate(bid.endDate)}</span>
                  </div>
                  {bid.openDate && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">개찰일시</span>
                      <span className="text-gray-900">{formatDateTime(bid.openDate)}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {priceEstimate && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-blue-600" /> 투찰가 모의산출
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-3">
                  <p className="text-xs text-gray-500">
                    {priceEstimate.scope === "org"
                      ? `이 발주기관의 ${BID_TYPE_LABELS[bid.bidType]} 낙찰 이력`
                      : `전체 ${BID_TYPE_LABELS[bid.bidType]} 낙찰 이력`}{" "}
                    {priceEstimate.sampleSize}건 기준 낙찰률 통계입니다.
                  </p>
                  {priceEstimate.suggestedMin != null && priceEstimate.suggestedMax != null && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="text-xs text-blue-600 mb-1">추천 투찰가 구간 (낙찰률 25~75백분위)</div>
                      <div className="text-sm font-bold text-blue-700">
                        {formatAmount(BigInt(priceEstimate.suggestedMin))} ~ {formatAmount(BigInt(priceEstimate.suggestedMax))}
                      </div>
                      <div className="text-xs text-blue-500 mt-0.5">
                        낙찰률 {priceEstimate.p25.toFixed(1)}% ~ {priceEstimate.p75.toFixed(1)}%
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-xs text-gray-400">평균</div>
                      <div className="font-semibold text-gray-900">{priceEstimate.avg.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">중앙값</div>
                      <div className="font-semibold text-gray-900">{priceEstimate.median.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">범위</div>
                      <div className="font-semibold text-gray-900">{priceEstimate.min.toFixed(1)}~{priceEstimate.max.toFixed(1)}%</div>
                    </div>
                  </div>
                  <details className="text-xs">
                    <summary className="text-gray-500 cursor-pointer hover:text-gray-700">최근 유사 낙찰 사례 보기</summary>
                    <div className="mt-2 space-y-1.5">
                      {priceEstimate.recentSamples.map((s, i) => (
                        <div key={i} className="p-2 bg-gray-50 rounded text-gray-600">
                          <div className="line-clamp-1 text-gray-800">{s.title}</div>
                          <div>{s.awardedCompany} · {s.winRate.toFixed(1)}% · {formatDate(s.awardedDate)}</div>
                        </div>
                      ))}
                    </div>
                  </details>
                  <p className="text-[11px] text-gray-400">
                    ※ 과거 낙찰 데이터 기반 참고 정보이며 실제 낙찰하한율과 다를 수 있습니다.
                  </p>
                </CardContent>
              </Card>
            )}

            {bidResults.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">낙찰 결과</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-2">
                  {bidResults.map((r) => (
                    <div key={r.id} className="p-3 bg-green-50 rounded-lg">
                      <div className="font-medium text-green-800">{r.awardedCompany}</div>
                      <div className="text-xs text-green-600 mt-1">
                        {r.awardedAmount ? formatAmount(BigInt(r.awardedAmount.toString())) : "-"}
                        {r.winRate && <span className="ml-2">({r.winRate}%)</span>}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{formatDate(r.awardedDate)} 낙찰</div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <div className="flex flex-col gap-2">
              {bid.fileUrl && (
                <a href={bid.fileUrl} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="text-blue-600">첨부파일 다운로드</span>
                </a>
              )}
              <Link href="/my/alerts" className="block text-center p-3 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                유사 공고 알림 설정
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
