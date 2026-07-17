"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { Search, Filter, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS,
  CONTRACT_METHOD_LABELS, formatAmount, formatDate, REGIONS, CATEGORIES,
} from "@/lib/utils";

interface BidItem {
  id: string; noticeNo: string; title: string; orgName: string;
  bidType: string; status: string; region: string; category: string;
  budget: string | null; endDate: string; startDate: string;
  viewCount: number; bidMethod: string; contractMethod: string; createdAt: string;
}

interface Props {
  initialItems: BidItem[];
  initialTotal: number;
  initialQuery?: string;
  initialType?: string;
}

export function BidSearchClient({ initialItems, initialTotal, initialQuery = "", initialType = "" }: Props) {
  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [status, setStatus] = useState("");
  const [region, setRegion] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(Math.ceil(initialTotal / 20));
  const [loading, setLoading] = useState(false);
  const skipFirst = useRef(true);

  const fetchBids = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (type && type !== "all") params.set("type", type);
    if (status && status !== "all") params.set("status", status);
    if (region && region !== "all") params.set("region", region);
    if (category && category !== "all") params.set("category", category);
    params.set("page", String(page));
    params.set("limit", "20");
    const res = await fetch(`/api/bids?${params.toString()}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setTotalPages(data.totalPages || 0);
    setLoading(false);
  }, [query, type, status, region, category, page]);

  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    fetchBids();
  }, [fetchBids]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(inputQuery);
    setPage(1);
    if (inputQuery.trim()) {
      fetch("/api/search-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: inputQuery.trim(), type: "BID" }),
      }).catch(() => {});
    }
  };
  const clearFilter = () => { setType(""); setStatus(""); setRegion(""); setCategory(""); setQuery(""); setInputQuery(""); setPage(1); };
  const hasFilter = type || status || region || category;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-xl font-bold text-gray-900 mb-3">입찰공고 검색</h1>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input value={inputQuery} onChange={(e) => setInputQuery(e.target.value)} placeholder="공고명, 발주기관, 공고번호" className="pl-9" />
            </div>
            <Button type="submit">검색</Button>
            <Button type="button" variant="outline" onClick={() => setShowFilter(!showFilter)}>
              <Filter className="h-4 w-4 mr-1" />필터{hasFilter && <span className="ml-1 w-2 h-2 bg-blue-600 rounded-full" />}
            </Button>
          </form>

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

          {showFilter && (
            <div className="mt-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">상태</label>
                  <Select value={status || "all"} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}>
                    <SelectTrigger><SelectValue placeholder="전체" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">전체</SelectItem>
                      {Object.entries(BID_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">지역</label>
                  <Select value={region || "all"} onValueChange={(v) => { setRegion(v === "all" ? "" : v); setPage(1); }}>
                    <SelectTrigger><SelectValue placeholder="전체" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">전체</SelectItem>
                      {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">업종</label>
                  <Select value={category || "all"} onValueChange={(v) => { setCategory(v === "all" ? "" : v); setPage(1); }}>
                    <SelectTrigger><SelectValue placeholder="전체" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">전체</SelectItem>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {hasFilter && (
                <button onClick={clearFilter} className="mt-2 flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                  <X className="h-3 w-3" /> 필터 초기화
                </button>
              )}
            </div>
          )}

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className="text-sm text-gray-500">총 <strong className="text-gray-900">{total.toLocaleString()}</strong>건</span>
            {type && <Badge variant="secondary">{BID_TYPE_LABELS[type]}</Badge>}
            {status && <Badge variant="secondary">{BID_STATUS_LABELS[status]}</Badge>}
            {region && <Badge variant="secondary">{region}</Badge>}
            {category && <Badge variant="secondary">{category}</Badge>}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-gray-500">검색 결과가 없습니다.</div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">공고명</th>
                      <th className="text-left px-4 py-3 font-medium hidden md:table-cell">발주기관</th>
                      <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">유형</th>
                      <th className="text-left px-4 py-3 font-medium">상태</th>
                      <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">계약</th>
                      <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">예산</th>
                      <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">마감일</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((bid) => (
                      <tr key={bid.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="px-4 py-3.5 max-w-xs">
                          <Link href={`/search/bid/${bid.id}`} className="text-blue-600 hover:text-blue-800 font-medium line-clamp-2 leading-tight">
                            {bid.title}
                          </Link>
                          <div className="text-xs text-gray-400 mt-0.5 md:hidden">{bid.orgName}</div>
                          <div className="text-xs text-gray-400 mt-0.5">공고번호: {bid.noticeNo}</div>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600 hidden md:table-cell whitespace-nowrap">{bid.orgName}</td>
                        <td className="px-4 py-3.5 hidden sm:table-cell">
                          <Badge>{BID_TYPE_LABELS[bid.bidType] || bid.bidType}</Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                            {BID_STATUS_LABELS[bid.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 text-xs hidden lg:table-cell">{CONTRACT_METHOD_LABELS[bid.contractMethod]}</td>
                        <td className="px-4 py-3.5 text-gray-700 font-medium hidden lg:table-cell whitespace-nowrap">
                          {bid.budget ? formatAmount(BigInt(bid.budget)) : "-"}
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 text-xs hidden sm:table-cell whitespace-nowrap">{formatDate(bid.endDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(page - 3, totalPages - 6)) + i;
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
