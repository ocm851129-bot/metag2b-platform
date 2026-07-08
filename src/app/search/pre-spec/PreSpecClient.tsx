"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BID_TYPE_LABELS, formatAmount, formatDate } from "@/lib/utils";

interface SpecItem {
  id: string; specNo: string; title: string; orgName: string;
  bidType: string; category: string; budget: string | null;
  startDate: string; endDate: string; status: string; viewCount: number;
}

interface Props { initialItems: SpecItem[]; initialTotal: number; }

export function PreSpecClient({ initialItems, initialTotal }: Props) {
  const [inputQuery, setInputQuery] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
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
    if (status && status !== "all") params.set("status", status);
    params.set("page", String(page));
    const res = await fetch(`/api/pre-specs?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setTotalPages(data.totalPages || 0);
    setLoading(false);
  }, [query, type, status, page]);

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
          <h1 className="text-xl font-bold text-gray-900 mb-3">사전규격 검색</h1>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                placeholder="규격명, 기관명"
                className="pl-9"
              />
            </div>
            <Select value={status || "all"} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-28"><SelectValue placeholder="상태" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 상태</SelectItem>
                <SelectItem value="OPEN">공개중</SelectItem>
                <SelectItem value="CLOSED">마감</SelectItem>
              </SelectContent>
            </Select>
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
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b text-xs text-gray-500">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">규격명</th>
                    <th className="text-left px-4 py-3 font-medium hidden md:table-cell">발주기관</th>
                    <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">유형</th>
                    <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">예산</th>
                    <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">의견마감</th>
                    <th className="text-left px-4 py-3 font-medium">상태</th>
                    <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">조회수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 line-clamp-2">{s.title}</div>
                        <div className="text-xs text-gray-400">{s.specNo}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{s.orgName}</td>
                      <td className="px-4 py-3 hidden sm:table-cell"><Badge variant="secondary">{BID_TYPE_LABELS[s.bidType]}</Badge></td>
                      <td className="px-4 py-3 text-gray-700 font-medium hidden lg:table-cell">
                        {s.budget ? formatAmount(BigInt(s.budget)) : "-"}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(s.endDate)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          s.status === "OPEN" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}>
                          {s.status === "OPEN" ? "공개중" : "마감"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{s.viewCount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
