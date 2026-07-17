"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { LayoutDashboard, Sparkles, History, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookmarkButton } from "@/components/bookmark-button";
import { formatDate, BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS } from "@/lib/utils";

interface RecommendedBid {
  id: string; noticeNo: string; title: string; orgName: string;
  bidType: string; status: string; region: string; category: string;
  budget: string | null; endDate: string; viewCount: number;
  score: number; reasons: string[];
}

interface SearchHistoryItem {
  id: string; keyword: string; type: "BID" | "COMPANY"; createdAt: string;
}

export default function DashboardPage() {
  const [recommended, setRecommended] = useState<RecommendedBid[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const fetchAll = async () => {
    const [recRes, histRes] = await Promise.all([
      fetch("/api/recommendations"),
      fetch("/api/search-history"),
    ]);
    if (recRes.status === 401 || histRes.status === 401) {
      setUnauthorized(true);
      setLoading(false);
      return;
    }
    if (recRes.ok) setRecommended(await recRes.json());
    if (histRes.ok) setHistory(await histRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const removeHistory = async (id: string) => {
    const res = await fetch(`/api/search-history/${id}`, { method: "DELETE" });
    if (res.ok) setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  if (!loading && unauthorized) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="mx-auto max-w-3xl">
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <LayoutDashboard className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">로그인 후 이용할 수 있는 대시보드입니다.</p>
            <div className="flex gap-2 justify-center mt-4">
              <Link href="/login"><Button variant="outline">로그인</Button></Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-blue-600" /> 대시보드
          </h1>
          <p className="text-sm text-gray-500 mt-1">내 활동을 기반으로 한 맞춤 추천과 검색 기록이에요</p>
        </div>

        {loading && <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}

        {!loading && (
          <>
            <section className="mb-8">
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-1.5 mb-3">
                <Sparkles className="h-4 w-4 text-amber-500" /> 추천 공고
              </h2>
              {recommended.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                  <FileText className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">아직 추천할 공고가 없습니다. 관심 공고를 북마크하거나 알림을 설정해보세요.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recommended.map((bid) => (
                    <div key={bid.id} className="bg-white rounded-xl border border-gray-200 p-4">
                      <div className="flex items-start justify-between gap-3">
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
                        <BookmarkButton type="BID" bidNoticeId={bid.id} className="px-3 py-1.5 shrink-0" />
                      </div>
                      {bid.reasons.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {bid.reasons.slice(0, 3).map((r, i) => (
                            <span key={i} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{r}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-1.5 mb-3">
                <History className="h-4 w-4 text-gray-500" /> 최근 검색어
              </h2>
              {history.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                  <p className="text-sm text-gray-500">최근 검색 기록이 없습니다.</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {history.map((h) => (
                    <div key={h.id} className="flex items-center gap-1 pl-3 pr-1.5 py-1.5 bg-white border border-gray-200 rounded-full text-sm">
                      <Link
                        href={h.type === "COMPANY" ? `/search/company?q=${encodeURIComponent(h.keyword)}` : `/search/bid?q=${encodeURIComponent(h.keyword)}`}
                        className="text-gray-700 hover:text-blue-600"
                      >
                        {h.keyword}
                      </Link>
                      <button onClick={() => removeHistory(h.id)} className="p-1 text-gray-400 hover:text-red-500 rounded-full">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
