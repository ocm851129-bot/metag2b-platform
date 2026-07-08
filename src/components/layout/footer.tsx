import Link from "next/link";
import { Building2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50 mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold text-blue-600">MetaG2B</span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              실무자가 찾는 국내 No.1<br />
              입찰 정보 전문 플랫폼<br />
              모든 과거 입찰 데이터부터<br />
              43만 기업 데이터까지
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-800 mb-3">서비스</h4>
            <ul className="space-y-2">
              {[
                { label: "입찰공고 검색", href: "/search/bid" },
                { label: "낙찰결과 검색", href: "/search/result" },
                { label: "발주계획 검색", href: "/search/plan" },
                { label: "사전규격 검색", href: "/search/pre-spec" },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-xs text-gray-500 hover:text-blue-600 transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-800 mb-3">정보</h4>
            <ul className="space-y-2">
              {[
                { label: "기업정보 검색", href: "/search/company" },
                { label: "공지사항", href: "/customer/notice" },
                { label: "FAQ", href: "/customer/faq" },
                { label: "알림 설정", href: "/my/alerts" },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-xs text-gray-500 hover:text-blue-600 transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-800 mb-3">고객지원</h4>
            <p className="text-xs text-gray-500 mb-1">이메일: support@metag2b.com</p>
            <p className="text-xs text-gray-500 mb-1">운영시간: 평일 09:00 - 18:00</p>
            <p className="text-xs text-gray-500">데이터 기준: 나라장터(G2B)</p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gray-400">
            © 2024 MetaG2B. All rights reserved.
          </p>
          <div className="flex gap-4 text-xs text-gray-400">
            <Link href="/terms" className="hover:text-blue-600">이용약관</Link>
            <Link href="/privacy" className="hover:text-blue-600">개인정보처리방침</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
