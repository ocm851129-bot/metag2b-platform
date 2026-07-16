export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, MapPin, Phone, Globe, Mail, Users, Calendar, TrendingUp, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookmarkButton } from "@/components/bookmark-button";
import { prisma } from "@/lib/prisma";
import { formatAmount, formatDate, COMPANY_SIZE_LABELS, BID_TYPE_LABELS } from "@/lib/utils";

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
