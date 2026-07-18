export const dynamic = "force-dynamic";

import Link from "next/link";
import { FileText, Award, Building2, Users, Megaphone, HelpCircle, Bell } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

async function getStats() {
  const [bidCount, resultCount, companyCount, userCount, noticeCount, faqCount, alertCount] = await Promise.all([
    prisma.bidNotice.count(),
    prisma.bidResult.count(),
    prisma.company.count(),
    prisma.user.count(),
    prisma.notice.count(),
    prisma.fAQ.count(),
    prisma.alert.count({ where: { isActive: true } }),
  ]);
  return { bidCount, resultCount, companyCount, userCount, noticeCount, faqCount, alertCount };
}

export default async function AdminOverviewPage() {
  const stats = await getStats();

  const cards = [
    { label: "입찰공고", value: stats.bidCount, icon: FileText, color: "text-blue-600 bg-blue-50", href: "/admin/bids" },
    { label: "낙찰결과", value: stats.resultCount, icon: Award, color: "text-green-600 bg-green-50", href: "/search/result" },
    { label: "기업정보", value: stats.companyCount, icon: Building2, color: "text-pink-600 bg-pink-50", href: "/search/company" },
    { label: "회원 수", value: stats.userCount, icon: Users, color: "text-purple-600 bg-purple-50", href: "/admin/users" },
    { label: "공지사항", value: stats.noticeCount, icon: Megaphone, color: "text-orange-600 bg-orange-50", href: "/admin/notices" },
    { label: "FAQ", value: stats.faqCount, icon: HelpCircle, color: "text-teal-600 bg-teal-50", href: "/admin/faq" },
    { label: "활성 알림설정", value: stats.alertCount, icon: Bell, color: "text-yellow-600 bg-yellow-50", href: "/admin/sync" },
  ];

  return (
    <div className="px-6 py-6">
      <h1 className="text-xl font-bold text-gray-900 mb-1">대시보드</h1>
      <p className="text-sm text-gray-500 mb-6">서비스 전체 현황 요약입니다.</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href}>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${c.color}`}>
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-lg font-bold text-gray-900">{c.value.toLocaleString()}</div>
                  <div className="text-xs text-gray-500">{c.label}</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
