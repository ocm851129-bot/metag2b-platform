"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BID_TYPE_LABELS, formatAmount, formatDate } from "@/lib/utils";

interface ResultItem {
  id: string; title: string; orgName: string; bidType: string;
  awardedCompany: string; awardedAmount: string | null;
  winRate: number | null; bidCount: number | null; awardedDate: string;
}

interface Props {
  initialItems: ResultItem[];
  initialTotal: number;
}

export function ResultClient({ initialItems, initialTotal }: Props) {
  const [inputQuery, setInputQuery] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(Math.ceil(initialTotal / 20));
  const [loading, setLoading] = useState(false);
  const skipFirst = useRef(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (type && type !== "all") params.set("type", type);
    params.set("page", String(page));
    const res = await fetch(`/api/results?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setTotalPages(data.totalPages || 0);
    setLoading(false);
  }, [query, type, page]);

  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    fetchData();
  }, [fetchData]);

  const handleSearch = () => {
    setQuery(inputQuery);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-xl font-bold text-gray-900 mb-3">낙찰결과 검색</h1>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                placeholder="공고명, 발주기관, 낙찰업체 검색"
                className="pl-9"
              />
            </div>
            <Button onClick={handleSearch}>검색</Button>
          </div>

          {/* 분야별 탭 */}
          <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1">
            {[["", "전체"], ...Object.entries(BID_TYPE_LABELS)].map(([k, v]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setType(k); setPage(1); }}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  type === k ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >{v}</button>
            ))}
          </div>

          <p className="text-sm text-gray-500 mt-2">총 <strong>{total.toLocaleString()}</strong>건</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b text-xs text-gray-500">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">공고명</th>
                      <th className="text-left px-4 py-3 font-medium hidden md:table-cell">발주기관</th>
                      <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">유형</th>
                      <th className="text-left px-4 py-3 font-medium">낙찰업체</th>
                      <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">낙찰금액</th>
                      <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">낙찰률</th>
                      <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">참여수</th>
                      <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">낙찰일</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((r) => (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 max-w-xs">
                          <span className="font-medium text-gray-900 line-clamp-2">{r.title}</span>
                          <div className="text-xs text-gray-400 mt-0.5 md:hidden">{r.orgName}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{r.orgName}</td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <Badge variant="secondary">{BID_TYPE_LABELS[r.bidType]}</Badge>
                        </td>
                        <td className="px-4 py-3 font-medium text-blue-600">{r.awardedCompany}</td>
                        <td className="px-4 py-3 font-medium hidden sm:table-cell">
                          {r.awardedAmount ? formatAmount(BigInt(r.awardedAmount)) : "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">{r.winRate ? `${r.winRate}%` : "-"}</td>
                        <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">{r.bidCount ? `${r.bidCount}개사` : "-"}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(r.awardedDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                  return <Button key={p} variant={p === page ? "default" : "outline"} size="sm" onClick={() => setPage(p)}>{p}</Button>;
                })}
                <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
