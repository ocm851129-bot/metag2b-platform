export const dynamic = "force-dynamic";

import Link from "next/link";
import { Search, FileText, Award, CalendarClock, ClipboardList, Building2, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import {
  formatAmount, formatDate, BID_TYPE_LABELS, BID_STATUS_LABELS, BID_STATUS_COLORS, COMPANY_SIZE_LABELS,
} from "@/lib/utils";

const PER_CATEGORY = 5;

async function getUnifiedResults(q: string) {
  if (!q) {
    return { bids: [], results: [], plans: [], preSpecs: [], companies: [], counts: { bids: 0, results: 0, plans: 0, preSpecs: 0, companies: 0 } };
  }

  const contains = { contains: q, mode: "insensitive" as const };

  const [
    [bids, bidsCount],
    [results, resultsCount],
    [plans, plansCount],
    [preSpecs, preSpecsCount],
    [companies, companiesCount],
  ] = await Promise.all([
    Promise.all([
      prisma.bidNotice.findMany({
        where: { OR: [{ title: contains }, { orgName: contains }, { noticeNo: { contains: q } }] },
        orderBy: { createdAt: "desc" },
        take: PER_CATEGORY,
        select: { id: true, title: true, orgName: true, bidType: true, status: true, endDate: true, budget: true },
      }),
      prisma.bidNotice.count({ where: { OR: [{ title: contains }, { orgName: contains }, { noticeNo: { contains: q } }] } }),
    ]),
    Promise.all([
      prisma.bidResult.findMany({
        where: { OR: [{ title: contains }, { orgName: contains }, { awardedCompany: contains }] },
        orderBy: { awardedDate: "desc" },
        take: PER_CATEGORY,
        select: { id: true, title: true, orgName: true, bidType: true, awardedCompany: true, awardedAmount: true, awardedDate: true },
      }),
      prisma.bidResult.count({ where: { OR: [{ title: contains }, { orgName: contains }, { awardedCompany: contains }] } }),
    ]),
    Promise.all([
      prisma.procurementPlan.findMany({
        where: { OR: [{ title: contains }, { orgName: contains }] },
        orderBy: { createdAt: "desc" },
        take: PER_CATEGORY,
        select: { id: true, title: true, orgName: true, bidType: true, planYear: true, planMonth: true, budget: true },
      }),
      prisma.procurementPlan.count({ where: { OR: [{ title: contains }, { orgName: contains }] } }),
    ]),
    Promise.all([
      prisma.preSpec.findMany({
        where: { OR: [{ title: contains }, { orgName: contains }] },
        orderBy: { createdAt: "desc" },
        take: PER_CATEGORY,
        select: { id: true, title: true, orgName: true, bidType: true, endDate: true, budget: true },
      }),
      prisma.preSpec.count({ where: { OR: [{ title: contains }, { orgName: contains }] } }),
    ]),
    Promise.all([
      prisma.company.findMany({
        where: { isActive: true, OR: [{ name: contains }, { ceoName: contains }, { bizNo: { contains: q } }] },
        orderBy: { viewCount: "desc" },
        take: PER_CATEGORY,
        select: { id: true, name: true, industry: true, region: true, companySize: true, ceoName: true },
      }),
      prisma.company.count({ where: { isActive: true, OR: [{ name: contains }, { ceoName: contains }, { bizNo: { contains: q } }] } }),
    ]),
  ]).catch(() => [[[], 0], [[], 0], [[], 0], [[], 0], [[], 0]] as const);

  return {
    bids: bids.map((b) => ({ ...b, budget: b.budget?.toString() ?? null })),
    results: results.map((r) => ({ ...r, awardedAmount: r.awardedAmount?.toString() ?? null })),
    plans: plans.map((p) => ({ ...p, budget: p.budget?.toString() ?? null })),
    preSpecs: preSpecs.map((s) => ({ ...s, budget: s.budget?.toString() ?? null })),
    companies,
    counts: { bids: bidsCount, results: resultsCount, plans: plansCount, preSpecs: preSpecsCount, companies: companiesCount },
  };
}

export default async function UnifiedSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const q = (params.q || "").trim();
  const data = await getUnifiedResults(q);
  const totalCount = data.counts.bids + data.counts.results + data.counts.plans + data.counts.preSpecs + data.counts.companies;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-600" /> 통합검색
          </h1>
          <form action="/search" method="get" className="flex gap-2 mt-3">
            <input
              name="q"
              type="text"
              defaultValue={q}
              placeholder="공고명, 기업명, 발주기관 등으로 검색..."
              className="flex-1 h-11 px-4 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button type="submit" className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors">
              검색
            </button>
          </form>
          {q && (
            <p className="text-sm text-gray-500 mt-2">
              &apos;<span className="font-medium text-gray-700">{q}</span>&apos; 검색결과 총{" "}
              <span className="font-semibold text-blue-600">{totalCount.toLocaleString()}</span>건
            </p>
          )}
        </div>

        {!q ? (
          <div className="text-center py-24 bg-white rounded-xl border border-gray-200">
            <Search className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">검색어를 입력하면 입찰공고, 낙찰결과, 발주계획, 사전규격, 기업정보를 한번에 검색합니다.</p>
          </div>
        ) : totalCount === 0 ? (
          <div className="text-center py-24 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500">&apos;{q}&apos;에 대한 검색결과가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-8">
            <ResultSection
              icon={<FileText className="h-4 w-4 text-blue-600" />}
              title="입찰공고" count={data.counts.bids} moreHref={`/search/bid?q=${encodeURIComponent(q)}`}
            >
              {data.bids.map((bid) => (
                <Link key={bid.id} href={`/search/bid/${bid.id}`} className="block px-4 py-3 hover:bg-gray-50">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge>{BID_TYPE_LABELS[bid.bidType]}</Badge>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BID_STATUS_COLORS[bid.status]}`}>
                      {BID_STATUS_LABELS[bid.status]}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{bid.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{bid.orgName} · 마감 {formatDate(bid.endDate)}</div>
                </Link>
              ))}
            </ResultSection>

            <ResultSection
              icon={<Award className="h-4 w-4 text-green-600" />}
              title="낙찰결과" count={data.counts.results} moreHref={`/search/result?q=${encodeURIComponent(q)}`}
            >
              {data.results.map((r) => (
                <div key={r.id} className="px-4 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="success">{BID_TYPE_LABELS[r.bidType]}</Badge>
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{r.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {r.orgName} · 낙찰 {r.awardedCompany} · {r.awardedAmount ? formatAmount(BigInt(r.awardedAmount)) : "-"}
                  </div>
                </div>
              ))}
            </ResultSection>

            <ResultSection
              icon={<CalendarClock className="h-4 w-4 text-purple-600" />}
              title="발주계획" count={data.counts.plans} moreHref={`/search/plan?q=${encodeURIComponent(q)}`}
            >
              {data.plans.map((p) => (
                <div key={p.id} className="px-4 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary">{BID_TYPE_LABELS[p.bidType]}</Badge>
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{p.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {p.orgName} · {p.planYear}년 {p.planMonth ? `${p.planMonth}월` : ""} 발주예정
                  </div>
                </div>
              ))}
            </ResultSection>

            <ResultSection
              icon={<ClipboardList className="h-4 w-4 text-orange-600" />}
              title="사전규격" count={data.counts.preSpecs} moreHref={`/search/pre-spec?q=${encodeURIComponent(q)}`}
            >
              {data.preSpecs.map((s) => (
                <div key={s.id} className="px-4 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary">{BID_TYPE_LABELS[s.bidType]}</Badge>
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{s.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{s.orgName}</div>
                </div>
              ))}
            </ResultSection>

            <ResultSection
              icon={<Building2 className="h-4 w-4 text-pink-600" />}
              title="기업정보" count={data.counts.companies} moreHref={`/search/company?q=${encodeURIComponent(q)}`}
            >
              {data.companies.map((c) => (
                <Link key={c.id} href={`/search/company/${c.id}`} className="block px-4 py-3 hover:bg-gray-50">
                  <div className="flex items-center gap-2 mb-1">
                    {c.companySize && <Badge variant="outline">{COMPANY_SIZE_LABELS[c.companySize]}</Badge>}
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{c.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{c.industry || "-"} · {c.region || "-"} · 대표 {c.ceoName || "-"}</div>
                </Link>
              ))}
            </ResultSection>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultSection({
  icon, title, count, moreHref, children,
}: {
  icon: React.ReactNode; title: string; count: number; moreHref: string; children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
          {icon} {title} <span className="text-gray-400 font-normal">{count.toLocaleString()}건</span>
        </h2>
        <Link href={moreHref} className="flex items-center text-xs text-blue-600 hover:underline">
          전체보기 <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
        {children}
      </div>
    </section>
  );
}
