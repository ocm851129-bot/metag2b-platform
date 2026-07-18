export const dynamic = "force-dynamic";

import Link from "next/link";
import { AlertTriangle, Building2, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { BID_TYPE_LABELS, formatDate } from "@/lib/utils";

const PAGE_SIZE = 20;

export default async function FailedBidsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1") || 1);

  const closedNotices = await prisma.bidNotice.findMany({
    where: { status: "CLOSED" },
    orderBy: { endDate: "desc" },
    select: {
      id: true, noticeNo: true, title: true, orgName: true,
      bidType: true, region: true, category: true, endDate: true,
    },
  });

  const noticeNos = closedNotices.map((n) => n.noticeNo);
  const withResult = noticeNos.length
    ? await prisma.bidResult.findMany({
        where: { noticeNo: { in: noticeNos } },
        select: { noticeNo: true },
        distinct: ["noticeNo"],
      })
    : [];
  const resultSet = new Set(withResult.map((r) => r.noticeNo));

  const failedBids = closedNotices.filter((n) => !resultSet.has(n.noticeNo));
  const total = failedBids.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageItems = failedBids.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-4">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" /> 유찰·무응찰 공고 모아보기
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            입찰이 마감됐지만 낙찰결과가 등록되지 않은 공고입니다. 유찰되었거나 응찰자가 없어 재공고될 가능성이 높습니다.
            총 <strong>{total.toLocaleString()}</strong>건
          </p>
        </div>

        {pageItems.length === 0 ? (
          <div className="text-center py-20 text-gray-400 bg-white rounded-xl border border-gray-200">
            해당하는 공고가 없습니다.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {pageItems.map((b) => (
              <Link key={b.id} href={`/search/bid/${b.id}`} className="block p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge>{BID_TYPE_LABELS[b.bidType]}</Badge>
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                        유찰·무응찰 추정
                      </span>
                    </div>
                    <div className="font-medium text-gray-900 line-clamp-1">{b.title}</div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{b.orgName}</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />마감 {formatDate(b.endDate)}</span>
                      <span>{b.region} · {b.category}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/search/bid/failed?page=${p}`}
                className={`px-3 py-1.5 rounded-lg text-sm ${p === page ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
              >
                {p}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
