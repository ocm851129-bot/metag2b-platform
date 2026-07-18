"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMPANY_SIZE_LABELS, formatAmount, formatDate, REGIONS } from "@/lib/utils";

interface CompanyItem {
  id: string; bizNo: string; name: string; ceoName: string | null;
  region: string | null; industry: string | null; companySize: string | null;
  employeeCount: number | null; annualRevenue: string | null;
  establishDate: string | null; viewCount: number; bizStatus: string | null;
}

interface Props {
  initialItems: CompanyItem[];
  initialTotal: number;
  initialQuery?: string;
}

export function CompanyClient({ initialItems, initialTotal, initialQuery = "" }: Props) {
  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [region, setRegion] = useState("");
  const [size, setSize] = useState("");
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
    if (region && region !== "all") params.set("region", region);
    if (size && size !== "all") params.set("size", size);
    params.set("page", String(page));
    const res = await fetch(`/api/companies?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setTotalPages(data.totalPages || 0);
    setLoading(false);
  }, [query, region, size, page]);

  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    fetchData();
  }, [fetchData]);

  const handleSearch = () => {
    setQuery(inputQuery);
    setPage(1);
    if (inputQuery.trim()) {
      fetch("/api/search-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: inputQuery.trim(), type: "COMPANY" }),
      }).catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-xl font-bold text-gray-900 mb-3">기업정보 검색</h1>
          <p className="text-sm text-gray-500 mb-3">100,000개 이상 기업 데이터 · 재무정보 · 입찰 이력</p>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                placeholder="기업명, 사업자번호, 대표자명"
                className="pl-9"
              />
            </div>
            <Select value={region || "all"} onValueChange={(v) => { setRegion(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-28"><SelectValue placeholder="지역" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 지역</SelectItem>
                {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={size || "all"} onValueChange={(v) => { setSize(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-32"><SelectValue placeholder="기업규모" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 규모</SelectItem>
                {Object.entries(COMPANY_SIZE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={handleSearch}>검색</Button>
          </div>
          <p className="text-sm text-gray-500 mt-2">총 <strong>{total.toLocaleString()}</strong>개 기업</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-gray-500">검색 결과가 없습니다.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((c) => (
                <Link key={c.id} href={`/search/company/${c.id}`}>
                  <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer h-full">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">{c.name}</h3>
                        <p className="text-xs text-gray-500">{c.ceoName ? `대표 ${c.ceoName}` : ""}{c.region ? ` · ${c.region}` : ""}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {c.companySize && <Badge variant="outline">{COMPANY_SIZE_LABELS[c.companySize]}</Badge>}
                        {c.bizStatus && (c.bizStatus.includes("폐업") || c.bizStatus.includes("휴업")) && (
                          <Badge className={c.bizStatus.includes("폐업") ? "bg-red-100 text-red-700 border-0" : "bg-amber-100 text-amber-700 border-0"}>
                            {c.bizStatus}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1 text-xs text-gray-500">
                      <div className="flex justify-between"><span>업종</span><span className="text-gray-700">{c.industry || "-"}</span></div>
                      <div className="flex justify-between"><span>직원수</span><span className="text-gray-700">{c.employeeCount ? `${c.employeeCount.toLocaleString()}명` : "-"}</span></div>
                      <div className="flex justify-between">
                        <span>연매출</span>
                        <span className="text-gray-700 font-medium">{c.annualRevenue ? formatAmount(BigInt(c.annualRevenue)) : "-"}</span>
                      </div>
                      {c.establishDate && <div className="flex justify-between"><span>설립일</span><span className="text-gray-700">{formatDate(c.establishDate)}</span></div>}
                    </div>
                    <div className="mt-3 pt-2 border-t border-gray-100 text-xs text-gray-400">
                      사업자번호: {c.bizNo} · 조회 {c.viewCount.toLocaleString()}회
                    </div>
                  </div>
                </Link>
              ))}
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
