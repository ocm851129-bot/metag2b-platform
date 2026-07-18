export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, MapPin, Phone, Globe, Mail, Users, Calendar, TrendingUp, Eye, Award, BarChart3 } from "lucide-react";
import { Prisma } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookmarkButton } from "@/components/bookmark-button";
import { prisma } from "@/lib/prisma";
import { formatAmount, formatDate, COMPANY_SIZE_LABELS, BID_TYPE_LABELS } from "@/lib/utils";
import { computeCompanyScore, findCompetitors } from "@/lib/scoring";

export default async function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      financials: { orderBy: { year: "desc" } },
      bidHistory: { orderBy: { bidDate: "desc" }, take: 10 },
    },
  });
  if (!company) notFound();

  await prisma.company.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  const awardedCount = company.bidHistory.filter((b) => b.isAwarded).length;
  const winRate = company.bidHistory.length > 0 ? Math.round((awardedCount / company.bidHistory.length) * 100) : 0;

  const myScore = computeCompanyScore(company, company.financials, company.bidHistory);

  const competitorWhereOr: Prisma.CompanyWhereInput[] = [];
  if (company.industry) competitorWhereOr.push({ industry: company.industry });
  if (company.region) competitorWhereOr.push({ region: company.region });

  const competitorCandidates = competitorWhereOr.length > 0
    ? await prisma.company.findMany({
        where: { isActive: true, id: { not: company.id }, OR: competitorWhereOr },
        include: { financials: true, bidHistory: true },
        take: 30,
      })
    : [];

  const competitors = findCompetitors(
    company,
    competitorCandidates.map((c) => ({ company: c, financials: c.financials, bidHistory: c.bidHistory })),
    5
  );

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="mx-auto max-w-5xl">
        <Link href="/search/company" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 mb-6">
          <ArrowLeft className="h-4 w-4" /> 기업 목록으로
        </Link>

        {/* Company Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <Building2 className="h-8 w-8 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
                {company.companySize && <Badge>{COMPANY_SIZE_LABELS[company.companySize]}</Badge>}
                {company.bizStatus && (
                  <Badge
                    className={
                      company.bizStatus.includes("폐업")
                        ? "bg-red-100 text-red-700 border-0"
                        : company.bizStatus.includes("휴업")
                        ? "bg-amber-100 text-amber-700 border-0"
                        : company.bizStatus === "조회안됨"
                        ? "bg-gray-100 text-gray-500 border-0"
                        : "bg-green-100 text-green-700 border-0"
                    }
                  >
                    {company.bizStatus}
                  </Badge>
                )}
              </div>
              {company.ceoName && <p className="text-gray-500 text-sm mb-2">대표이사: {company.ceoName}</p>}
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Eye className="h-3.5 w-3.5" />
                <span>조회 {company.viewCount.toLocaleString()}회</span>
              </div>
            </div>
            <BookmarkButton type="COMPANY" companyId={company.id} className="px-4 py-2 shrink-0" />
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            {[
              { icon: MapPin, label: "주소", value: company.address },
              { icon: Phone, label: "전화", value: company.phone },
              { icon: Mail, label: "이메일", value: company.email },
              { icon: Globe, label: "웹사이트", value: company.website },
              { icon: Users, label: "직원수", value: company.employeeCount ? `${company.employeeCount.toLocaleString()}명` : null },
              { icon: Calendar, label: "설립일", value: company.establishDate ? formatDate(company.establishDate) : null },
            ].filter((i) => i.value).map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-2">
                <Icon className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">{label}</div>
                  <div className="text-gray-900 text-xs font-medium">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          {[
            { label: "연 매출", value: company.annualRevenue ? formatAmount(BigInt(company.annualRevenue.toString())) : "-", color: "text-blue-600" },
            { label: "자본금", value: company.capital ? formatAmount(BigInt(company.capital.toString())) : "-", color: "text-green-600" },
            { label: "입찰 이력", value: `${company.bidHistory.length}건`, color: "text-purple-600" },
            { label: "낙찰률", value: `${winRate}%`, color: "text-orange-600" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Financials */}
          {company.financials.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" /> 재무정보
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-xs text-gray-500">
                      <tr>
                        <th className="text-left pb-2 font-medium">연도</th>
                        <th className="text-right pb-2 font-medium">매출액</th>
                        <th className="text-right pb-2 font-medium">영업이익</th>
                        <th className="text-right pb-2 font-medium">부채비율</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {company.financials.map((f) => (
                        <tr key={f.year}>
                          <td className="py-2 text-gray-700 font-medium">{f.year}년</td>
                          <td className="py-2 text-right text-gray-900">{f.revenue ? formatAmount(BigInt(f.revenue.toString())) : "-"}</td>
                          <td className="py-2 text-right text-green-600">{f.operatingProfit ? formatAmount(BigInt(f.operatingProfit.toString())) : "-"}</td>
                          <td className="py-2 text-right text-gray-600">{f.debtRatio ? `${f.debtRatio.toFixed(1)}%` : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Bid History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600" /> 입찰 이력
              </CardTitle>
            </CardHeader>
            <CardContent>
              {company.bidHistory.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">입찰 이력이 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {company.bidHistory.map((b) => (
                    <div key={b.id} className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-50">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {b.isAwarded && <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />}
                          <span className="text-sm font-medium text-gray-900 line-clamp-1">{b.title}</span>
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {b.orgName} · {formatDate(b.bidDate)}
                          {b.bidAmount && ` · ${formatAmount(BigInt(b.bidAmount.toString()))}`}
                        </div>
                      </div>
                      <Badge variant="secondary">{BID_TYPE_LABELS[b.bidType]}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 종합 평가 점수 */}
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-600" /> 종합 평가 점수
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3">
              {[
                { label: "정량 점수", value: myScore.quantitative, color: "bg-blue-600" },
                { label: "정성 점수 (추정)", value: myScore.qualitative, color: "bg-purple-600" },
                { label: "종합 점수", value: myScore.overall, color: "bg-green-600" },
              ].map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{s.label}</span>
                    <span className="font-bold text-gray-900">{s.value}점</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${s.color}`} style={{ width: `${s.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              정량 점수는 재무·수주 데이터를, 정성 점수는 업력·사업 다양성·최근 활동성을 바탕으로 자동 산출한 추정 지표입니다.
            </p>
          </CardContent>
        </Card>

        {/* 경쟁사 비교 */}
        {competitors.length > 0 && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" /> 경쟁사 비교
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b text-xs text-gray-500">
                    <tr>
                      <th className="text-left pb-2 font-medium">기업명</th>
                      <th className="text-left pb-2 font-medium hidden sm:table-cell">업종</th>
                      <th className="text-left pb-2 font-medium hidden sm:table-cell">지역</th>
                      <th className="text-left pb-2 font-medium">규모</th>
                      <th className="text-right pb-2 font-medium">낙찰률</th>
                      <th className="text-right pb-2 font-medium">종합점수</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr className="bg-blue-50/50">
                      <td className="py-2 font-semibold text-gray-900">
                        {company.name} <span className="text-xs text-blue-600 font-normal">(현재 기업)</span>
                      </td>
                      <td className="py-2 hidden sm:table-cell text-gray-600">{company.industry || "-"}</td>
                      <td className="py-2 hidden sm:table-cell text-gray-600">{company.region || "-"}</td>
                      <td className="py-2">
                        {company.companySize ? <Badge variant="outline">{COMPANY_SIZE_LABELS[company.companySize]}</Badge> : "-"}
                      </td>
                      <td className="py-2 text-right">{winRate}%</td>
                      <td className="py-2 text-right font-bold">{myScore.overall}</td>
                    </tr>
                    {competitors.map((c) => (
                      <tr key={c.company.id}>
                        <td className="py-2">
                          <Link href={`/search/company/${c.company.id}`} className="text-blue-600 hover:text-blue-800 font-medium">
                            {c.company.name}
                          </Link>
                        </td>
                        <td className="py-2 hidden sm:table-cell text-gray-600">{c.company.industry || "-"}</td>
                        <td className="py-2 hidden sm:table-cell text-gray-600">{c.company.region || "-"}</td>
                        <td className="py-2">
                          {c.company.companySize ? <Badge variant="outline">{COMPANY_SIZE_LABELS[c.company.companySize]}</Badge> : "-"}
                        </td>
                        <td className="py-2 text-right">{Math.round(c.score.breakdown.bidCapability)}%</td>
                        <td className="py-2 text-right font-bold">{c.score.overall}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Company Info */}
        <Card className="mt-4">
          <CardHeader><CardTitle className="text-base">기업 기본정보</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              {[
                ["사업자번호", company.bizNo],
                ["법인번호", company.corpNo || "-"],
                ["업종", company.industry || "-"],
                ["업태", company.bizType || "-"],
                ["지역", company.region || "-"],
                ["기업규모", company.companySize ? COMPANY_SIZE_LABELS[company.companySize] : "-"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-gray-400 mb-0.5">{label}</dt>
                  <dd className="font-medium text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
