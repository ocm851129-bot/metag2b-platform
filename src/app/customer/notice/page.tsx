export const dynamic = "force-dynamic";

import Link from "next/link";
import { Pin, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export default async function NoticePage() {
  const notices = await prisma.notice.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
  }).catch(() => []);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">공지사항</h1>
          <p className="text-sm text-gray-500 mt-1">MetaG2B 서비스 공지 및 업데이트 안내</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {notices.length === 0 ? (
            <div className="text-center py-12 text-gray-400">공지사항이 없습니다.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {notices.map((notice, idx) => (
                <div key={notice.id} className={`p-5 hover:bg-blue-50/30 transition-colors ${notice.isPinned ? "bg-blue-50" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {notice.isPinned && (
                          <span className="flex items-center gap-0.5 text-xs text-blue-600 font-medium">
                            <Pin className="h-3 w-3" /> 공지
                          </span>
                        )}
                        <span className="text-xs text-gray-400">#{notices.length - idx}</span>
                      </div>
                      <h3 className={`font-medium ${notice.isPinned ? "text-blue-900" : "text-gray-900"}`}>
                        {notice.title}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{notice.content}</p>
                    </div>
                    <div className="text-xs text-gray-400 whitespace-nowrap">{formatDate(notice.createdAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
