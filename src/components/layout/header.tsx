"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Bell, Star, Menu, X, ChevronDown, Building2, LogIn, Settings, LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  {
    label: "입찰공고",
    href: "/search/bid",
    children: [
      { label: "스마트 검색", href: "/search/bid" },
      { label: "공사", href: "/search/bid?type=CONSTRUCTION" },
      { label: "용역", href: "/search/bid?type=SERVICE" },
      { label: "물품", href: "/search/bid?type=GOODS" },
      { label: "외자", href: "/search/bid?type=FOREIGN" },
      { label: "연구개발", href: "/search/bid?type=RESEARCH" },
      { label: "유찰·무응찰 모아보기", href: "/search/bid/failed" },
    ],
  },
  {
    label: "낙찰결과",
    href: "/search/result",
    children: [
      { label: "낙찰결과 검색", href: "/search/result" },
    ],
  },
  {
    label: "발주계획",
    href: "/search/plan",
    children: [
      { label: "발주계획 검색", href: "/search/plan" },
    ],
  },
  {
    label: "사전규격",
    href: "/search/pre-spec",
    children: [
      { label: "사전규격 검색", href: "/search/pre-spec" },
    ],
  },
  {
    label: "기업정보",
    href: "/search/company",
    children: [
      { label: "기업검색", href: "/search/company" },
    ],
  },
  {
    label: "통계",
    href: "/stats",
    children: [
      { label: "낙찰 통계 대시보드", href: "/stats" },
    ],
  },
  {
    label: "고객센터",
    href: "/customer",
    children: [
      { label: "공지사항", href: "/customer/notice" },
      { label: "FAQ", href: "/customer/faq" },
    ],
  },
];

interface HeaderUser {
  name?: string | null;
  email?: string | null;
  role?: string | null;
}

export function Header({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    const { signOut } = await import("next-auth/react");
    await signOut({ redirect: false });
    setUserMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-blue-600">MetaG2B</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <div
                key={item.href}
                className="relative group"
                onMouseEnter={() => setActiveDropdown(item.href)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    pathname.startsWith(item.href)
                      ? "text-blue-600 bg-blue-50"
                      : "text-gray-700 hover:text-blue-600 hover:bg-gray-50"
                  )}
                >
                  {item.label}
                  {item.children.length > 1 && <ChevronDown className="h-3 w-3" />}
                </Link>
                {item.children.length > 1 && activeDropdown === item.href && (
                  <div className="absolute left-0 top-full mt-1 w-40 rounded-lg border border-gray-200 bg-white shadow-lg py-1">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Link href="/search/bid">
              <Button variant="ghost" size="icon">
                <Search className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/my/dashboard">
              <Button variant="ghost" size="icon" title="대시보드">
                <LayoutDashboard className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/my/bookmarks">
              <Button variant="ghost" size="icon" title="관심 목록">
                <Star className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/my/alerts">
              <Button variant="ghost" size="icon" title="알림 설정">
                <Bell className="h-5 w-5" />
              </Button>
            </Link>
            {user ? (
              <div
                className="relative hidden sm:block"
                onMouseEnter={() => setUserMenuOpen(true)}
                onMouseLeave={() => setUserMenuOpen(false)}
              >
                <Button variant="outline" size="sm" className="gap-1.5">
                  <UserIcon className="h-4 w-4" />
                  {user.name || user.email}
                </Button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-gray-200 bg-white shadow-lg py-1">
                    <div className="px-4 py-2 text-xs text-gray-400 truncate border-b border-gray-100">{user.email}</div>
                    <Link href="/my/dashboard" className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                      대시보드
                    </Link>
                    <Link href="/my/bookmarks" className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                      관심 목록
                    </Link>
                    <Link href="/my/alerts" className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                      알림 설정
                    </Link>
                    <Link href="/my/company" className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                      내 회사
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-1.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      로그아웃
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="hidden sm:block">
                  <Button variant="outline" size="sm" className="gap-1">
                    <LogIn className="h-4 w-4" />
                    로그인
                  </Button>
                </Link>
                <Link href="/register" className="hidden sm:block">
                  <Button size="sm">무료 시작</Button>
                </Link>
              </>
            )}
            {user?.role === "ADMIN" && (
              <Link href="/admin" className="hidden sm:block" title="관리자">
                <Button variant="ghost" size="icon">
                  <Settings className="h-5 w-5 text-gray-500" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white">
          <nav className="px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <div key={item.href}>
                <Link
                  href={item.href}
                  className="block px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-50"
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              </div>
            ))}
            {user ? (
              <div className="pt-2">
                <div className="px-3 py-1.5 text-xs text-gray-400 truncate">{user.name || user.email}</div>
                <div className="flex gap-2">
                  <Link href="/my/dashboard" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">대시보드</Button>
                  </Link>
                  <Link href="/my/company" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">내 회사</Button>
                  </Link>
                  <Button
                    variant="outline"
                    className="flex-1 text-red-600 hover:text-red-600"
                    onClick={() => { setMobileOpen(false); handleLogout(); }}
                  >
                    로그아웃
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pt-2 flex gap-2">
                <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">로그인</Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">회원가입</Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
