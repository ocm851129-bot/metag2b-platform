import Link from "next/link";
import { LayoutDashboard, Megaphone, HelpCircle, Users, FileText, Database, ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/require-admin";

const NAV = [
  { href: "/admin", label: "대시보드", icon: LayoutDashboard },
  { href: "/admin/notices", label: "공지사항", icon: Megaphone },
  { href: "/admin/faq", label: "FAQ", icon: HelpCircle },
  { href: "/admin/users", label: "회원 관리", icon: Users },
  { href: "/admin/bids", label: "입찰공고 관리", icon: FileText },
  { href: "/admin/sync", label: "데이터 동기화", icon: Database },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-56 shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-200">
          <div className="font-bold text-gray-900">MetaG2B Admin</div>
          <div className="text-xs text-gray-400 mt-0.5 truncate">{session.user?.email}</div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-2 py-3 border-t border-gray-200">
          <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-100">
            <ArrowLeft className="h-4 w-4" />
            사이트로 돌아가기
          </Link>
        </div>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
