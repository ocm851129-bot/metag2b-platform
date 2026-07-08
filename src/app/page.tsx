export const dynamic = "force-dynamic";

import Link from "next/link";
import { Search, Bell, Building2, TrendingUp, ChevronRight, FileText, Award, CalendarClock, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatAmount, formatDate, BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS } from "@/lib/utils";

async function getHomeData() {
  try {
  const [latestBids, latestResults, totalBids, activeBids, totalCompanies] = await Promise.all([
    prisma.bidNotice.findMany({
      where: { status: { in: ["ACTIVE", "UPCOMING"] } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true, title: true, orgName: true, bidType: true,
        status: true, endDate: true, budget: true, region: true,
      },
    }),
    prisma.bidResult.findMany({
      orderBy: { awardedDate: "desc" },
      take: 6,
      select: {
        id: true, title: true, orgName: true, awardedCompany: true,
        awardedAmount: true, awardedDate: true, bidType: true,
      },
    }),
    prisma.bidNotice.count(),
    prisma.bidNotice.count({ where: { status: "ACTIVE" } }),
    prisma.company.count({ where: { isActive: true } }),
  ]);

  return { latestBids, latestResults, totalBids, activeBids, totalCompanies };
  } catch {
    return { latestBids: [], latestResults: [], totalBids: 0, activeBids: 0, totalCompanies: 0 };
  }
}

export default async function HomePage() {
  const { latestBids, latestResults, totalBids, activeBids, totalCompanies } = await getHomeData();

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-blue-700 via-blue-600 to-blue-500 text-white py-20 px-4">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 rounded-full px-4 py-1.5 text-sm mb-6">
            <TrendingUp className="h-4 w-4" />
            <span>오늘 진행중 입찰공고 {activeBids.toLocaleString()}건</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
            실무자가 찾는<br />
            <span className="text-yellow-300">입찰정보 전문 플랫폼</span>
          </h1>
          <p className="text-lg text-blue-100 mb-8">
            모든 과거 입찰 데이터부터 {totalCompanies.toLocaleString()}개 기업 데이터까지 <strong>무료</strong>로!
          </p>
          <form action="/search/bid" method="get" className="flex gap-2 max-w-2xl mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                name="q"
                type="text"
                placeholder="공고명, 발주기관, 공고번호로 검색..."
                className="w-full h-14 pl-12 pr-4 rounded-xl text-gray-900 text-base focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
            </div>
            <button
              type="submit"
              className="h-14 px-6 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-semibold rounded-xl transition-colors"
            >
              검색
            </button>
          </form>
          <div className="flex flex-wrap justify-center gap-3 mt-6 text-sm">
            {["공사", "용역", "물품", "IT서비스", "연구개발"].map((kw) => (
              <Link
                key={kw}
                href={`/search/bid?q=${kw}`}
                className="bg-white/20 hover:bg-white/30 rounded-full px-4 py-1.5 transition-colors"
              >
                #{kw}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b border-gray-200 py-6 px-4">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { label: "전체 입찰공고", value: totalBids.toLocaleString() + "건", icon: FileText, color: "text-blue-600" },
              { label: "진행중 공고", value: activeBids.toLocaleString() + "건", icon: TrendingUp, color: "text-green-600" },
              { label: "기업 데이터", value: totalCompanies.toLocaleString() + "개", icon: Building2, color: "text-purple-600" },
              { label: "무료 이용", value: "100%", icon: Award, color: "text-orange-600" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <stat.icon className={`h-6 w-6 mx-auto mb-1 ${stat.color}`} />
                <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Cards */}
      <section className="py-10 px-4">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-xl font-bold text-gray-900 mb-5 text-center">주요 서비스</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: FileText, label: "입찰공고", desc: "공사·용역·물품 검색", href: "/search/bid", color: "bg-blue-50 text-blue-600" },
              { icon: Award, label: "낙찰결과", desc: "낙찰사·금액 확인", href: "/search/result", color: "bg-green-50 text-green-600" },
              { icon: CalendarClock, label: "발주계획", desc: "연간 발주 계획", href: "/search/plan", color: "bg-purple-50 text-purple-600" },
              { icon: ClipboardList, label: "사전규격", desc: "규격 의견 수렴", href: "/search/pre-spec", color: "bg-orange-50 text-orange-600" },
              { icon: Building2, label: "기업정보", desc: "43만 기업 검색", href: "/search/company", color: "bg-pink-50 text-pink-600" },
              { icon: Bell, label: "알림설정", desc: "맞춤 공고 알림", href: "/my/alerts", color: "bg-yellow-50 text-yellow-600" },
              { icon: Search, label: "통합검색", desc: "한번에 모두 검색", href: "/search/bid", color: "bg-indigo-50 text-indigo-600" },
              { icon: TrendingUp, label: "시장분석", desc: "입찰 트렌드", href: "/search/result", color: "bg-teal-50 text-teal-600" },
            ].map((s) => (
              <Link key={s.label} href={s.href}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
                      <s.icon className="h-6 w-6" />
                    </div>
                    <div className="font-semibold text-gray-900 text-sm">{s.label}</div>
                    <div className="text-xs text-gray-500">{s.desc}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Bids */}
      <section className="py-8 px-4">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">최신 입찰공고</h2>
            <Link href="/search/bid" className="flex items-center text-sm text-blue-600 hover:underline">
              전체보기 <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">공고명</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium hidden md:table-cell">발주기관</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium hidden sm:table-cell">유형</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium">상태</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium hidden lg:table-cell">예산</th>
                    <th className="text-left px-4 py-3 text-gray-600 font-medium hidden sm:table-cell">마감일</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {latestBids.map((bid) => (
                    <tr key={bid.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/search/bid/${bid.id}`} className="text-blue-600 hover:underline font-medium line-clamp-1">
                          {bid.title}
                        </Link>
                        <div className="text-xs text-gray-400 mt-0.5 md:hidden">{bid.orgName}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{bid.orgName}</td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <Badge>{BID_TYPE_LABELS[bid.bidType]}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                          {BID_STATUS_LABELS[bid.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">
                        {bid.budget ? formatAmount(BigInt(bid.budget.toString())) : "-"}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(bid.endDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Results */}
      <section className="py-8 px-4">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">최근 낙찰결과</h2>
            <Link href="/search/result" className="flex items-center text-sm text-blue-600 hover:underline">
              전체보기 <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestResults.map((r) => (
              <Card key={r.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <Badge variant="success" className="mb-2">{BID_TYPE_LABELS[r.bidType]}</Badge>
                  <h3 className="font-medium text-gray-900 text-sm line-clamp-2 mb-2">{r.title}</h3>
                  <div className="text-xs text-gray-500 space-y-1">
                    <div className="flex justify-between">
                      <span>발주기관</span><span className="text-gray-700 font-medium">{r.orgName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>낙찰업체</span><span className="text-blue-600 font-medium">{r.awardedCompany}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>낙찰금액</span>
                      <span className="text-gray-900 font-semibold">
                        {r.awardedAmount ? formatAmount(BigInt(r.awardedAmount.toString())) : "-"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>낙찰일</span><span>{formatDate(r.awardedDate)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-blue-600 text-white py-16 px-4 mt-8">
        <div className="mx-auto max-w-3xl text-center">
          <Bell className="h-12 w-12 mx-auto mb-4 text-yellow-300" />
          <h2 className="text-2xl font-bold mb-3">맞춤 입찰 알림 서비스</h2>
          <p className="text-blue-100 mb-6">
            원하는 조건을 설정하면 딱 맞는 입찰공고를 이메일로 바로 받아보세요.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register">
              <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100 font-semibold">
                무료로 시작하기
              </Button>
            </Link>
            <Link href="/search/bid">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                공고 검색하기
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
