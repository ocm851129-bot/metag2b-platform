"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Star, Building2, FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS } from "@/lib/utils";

interface BookmarkItem {
  id: string;
  type: "BID" | "COMPANY";
  bidNotice: {
    id: string; title: string; orgName: string; bidType: string; status: string; endDate: string;
  } | null;
  company: {
    id: string; name: string; region: string | null; industry: string | null;
  } | null;
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"BID" | "COMPANY">("BID");

  const fetchBookmarks = async () => {
    const res = await fetch("/api/bookmarks");
    if (res.ok) {
      const data = await res.json();
      setBookmarks(Array.isArray(data) ? data : []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchBookmarks(); }, []);

  const remove = async (item: BookmarkItem) => {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: item.type,
        bidNoticeId: item.bidNotice?.id,
        companyId: item.company?.id,
      }),
    });
    fetchBookmarks();
  };

  const bids = bookmarks.filter((b) => b.type === "BID" && b.bidNotice);
  const companies = bookmarks.filter((b) => b.type === "COMPANY" && b.company);
  const list = tab === "BID" ? bids : companies;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Star className="h-6 w-6 text-amber-500" /> 관심 목록
          </h1>
          <p className="text-sm text-gray-500 mt-1">관심 등록한 입찰공고와 기업정보를 모아 볼 수 있어요</p>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab("BID")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === "BID" ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            입찰공고 ({bids.length})
          </button>
          <button
            onClick={() => setTab("COMPANY")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === "COMPANY" ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            기업정보 ({companies.length})
          </button>
        </div>

        {loading && <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}

        {!loading && list.length === 0 && (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            {tab === "BID" ? <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" /> : <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />}
            <p className="text-gray-500 mb-1">관심 등록한 {tab === "BID" ? "입찰공고" : "기업"}이 없습니다.</p>
            <div className="flex gap-2 justify-center mt-4">
              <Link href={tab === "BID" ? "/search/bid" : "/search/company"}>
                <Button variant="outline">{tab === "BID" ? "입찰공고 검색" : "기업 검색"}</Button>
              </Link>
            </div>
          </div>
        )}

        {!loading && list.length > 0 && (
          <div className="space-y-3">
            {tab === "BID" && bids.map((item) => {
              const bid = item.bidNotice!;
              return (
                <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-3">
                  <Link href={`/search/bid/${bid.id}`} className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge>{BID_TYPE_LABELS[bid.bidType]}</Badge>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                        {BID_STATUS_LABELS[bid.status]}
                      </span>
                    </div>
                    <div className="font-medium text-gray-900 truncate">{bid.title}</div>
                    <div className="text-sm text-gray-500 mt-1">{bid.orgName} · 마감 {formatDate(bid.endDate)}</div>
                  </Link>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-600 shrink-0" onClick={() => remove(item)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            {tab === "COMPANY" && companies.map((item) => {
              const company = item.company!;
              return (
                <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-3">
                  <Link href={`/search/company/${company.id}`} className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">{company.name}</div>
                    <div className="text-sm text-gray-500 mt-1">{[company.region, company.industry].filter(Boolean).join(" · ") || "-"}</div>
                  </Link>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-600 shrink-0" onClick={() => remove(item)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
