"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { FileText, Trash2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS, formatDate } from "@/lib/utils";

interface BidItem {
  id: string;
  noticeNo: string;
  title: string;
  orgName: string;
  bidType: string;
  status: string;
  endDate: string;
}

export default function AdminBidsPage() {
  const [items, setItems] = useState<BidItem[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [inputQuery, setInputQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "50" });
    if (query) params.set("q", query);
    const res = await fetch(`/api/bids?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
    }
    setLoading(false);
  }, [query]);

  useEffect(() => { load(); }, [load]);

  const remove = async (id: string, title: string) => {
    if (!confirm(`"${title}" 공고를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) return;
    setBusyId(id);
    await fetch(`/api/admin/bids/${id}`, { method: "DELETE" });
    setBusyId(null);
    load();
  };

  return (
    <div className="px-6 py-6">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-1">
        <FileText className="h-5 w-5 text-blue-600" /> 입찰공고 관리
      </h1>
      <p className="text-sm text-gray-500 mb-4">
        나라장터 동기화로 수집된 공고 데이터입니다. 총 {total.toLocaleString()}건 · 불필요하거나 잘못 수집된 항목을 삭제할 수 있습니다.
      </p>

      <form
        onSubmit={(e) => { e.preventDefault(); setQuery(inputQuery); }}
        className="flex gap-2 mb-4 max-w-md"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="공고명, 발주기관 검색"
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg">검색</button>
      </form>

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">불러오는 중...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm bg-white rounded-xl border border-gray-200">데이터가 없습니다.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">공고명</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium hidden md:table-cell">발주기관</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium hidden sm:table-cell">유형</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">상태</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium hidden sm:table-cell">마감일</th>
                  <th className="text-right px-4 py-3 text-gray-600 font-medium">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((bid) => (
                  <tr key={bid.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/search/bid/${bid.id}`} target="_blank" className="text-blue-600 hover:underline line-clamp-1">
                        {bid.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{bid.orgName}</td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <Badge>{BID_TYPE_LABELS[bid.bidType]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                        {BID_STATUS_LABELS[bid.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(bid.endDate)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => remove(bid.id, bid.title)}
                        disabled={busyId === bid.id}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded disabled:opacity-40"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
