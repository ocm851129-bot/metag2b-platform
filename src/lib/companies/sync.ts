import { prisma } from "@/lib/prisma";
import { checkBizStatus } from "@/lib/nts/biz-status";

export interface CompanySyncResult {
  companiesCreated: number;
  companiesUpdated: number;
  bidHistoryCreated: number;
}

interface RealCompany {
  bizNo: string;
  name: string;
  ceoName: string | null;
}

// 이미 동기화된 낙찰결과(BidResult)·계약정보(Contract)의 실제 사업자번호를 바탕으로
// Company 테이블을 채우고, 낙찰 이력(CompanyBidHistory)을 재구성한다. 외부 API 호출 없음.
export async function syncCompaniesFromBidData(): Promise<CompanySyncResult> {
  const [bidResults, contracts] = await Promise.all([
    prisma.bidResult.findMany({
      where: { awardedBizNo: { not: null } },
      select: {
        id: true, noticeNo: true, title: true, orgName: true, bidType: true,
        awardedBizNo: true, awardedCompany: true, awardedCeoName: true,
        awardedAmount: true, awardedDate: true,
      },
    }),
    prisma.contract.findMany({
      where: { bizNo: { not: null } },
      select: { bizNo: true, company: true },
    }),
  ]);

  const realCompanies = new Map<string, RealCompany>();
  for (const r of bidResults) {
    if (!r.awardedBizNo) continue;
    realCompanies.set(r.awardedBizNo, {
      bizNo: r.awardedBizNo,
      name: r.awardedCompany,
      ceoName: r.awardedCeoName,
    });
  }
  for (const c of contracts) {
    if (!c.bizNo || realCompanies.has(c.bizNo)) continue;
    realCompanies.set(c.bizNo, { bizNo: c.bizNo, name: c.company, ceoName: null });
  }

  let companiesCreated = 0;
  let companiesUpdated = 0;
  const companyIdByBizNo = new Map<string, string>();

  for (const rc of realCompanies.values()) {
    const existing = await prisma.company.findUnique({ where: { bizNo: rc.bizNo }, select: { id: true } });
    if (existing) {
      await prisma.company.update({
        where: { bizNo: rc.bizNo },
        data: { name: rc.name, ceoName: rc.ceoName ?? undefined },
      });
      companyIdByBizNo.set(rc.bizNo, existing.id);
      companiesUpdated++;
    } else {
      const created = await prisma.company.create({
        data: { bizNo: rc.bizNo, name: rc.name, ceoName: rc.ceoName },
        select: { id: true },
      });
      companyIdByBizNo.set(rc.bizNo, created.id);
      companiesCreated++;
    }
  }

  const relevantCompanyIds = [...companyIdByBizNo.values()];
  const existingHistory = await prisma.companyBidHistory.findMany({
    where: { companyId: { in: relevantCompanyIds }, noticeNo: { not: null } },
    select: { companyId: true, noticeNo: true },
  });
  const existingKeys = new Set(existingHistory.map((h) => `${h.companyId}:${h.noticeNo}`));

  const newHistory = bidResults
    .filter((r) => r.awardedBizNo && companyIdByBizNo.has(r.awardedBizNo))
    .map((r) => {
      const companyId = companyIdByBizNo.get(r.awardedBizNo!)!;
      return { companyId, key: `${companyId}:${r.noticeNo}`, r };
    })
    .filter(({ key }) => !existingKeys.has(key))
    .map(({ companyId, r }) => ({
      companyId,
      bidType: r.bidType,
      noticeNo: r.noticeNo,
      title: r.title,
      orgName: r.orgName,
      bidAmount: r.awardedAmount,
      isAwarded: true,
      bidDate: r.awardedDate,
    }));

  if (newHistory.length > 0) {
    await prisma.companyBidHistory.createMany({ data: newHistory });
  }

  return { companiesCreated, companiesUpdated, bidHistoryCreated: newHistory.length };
}

export interface BizStatusEnrichResult {
  checked: number;
  updated: number;
  errors: number;
}

// 사업자등록 상태(영업중/휴업/폐업)를 국세청 API로 조회해 Company.bizStatus에 반영
export async function enrichCompanyBizStatus(limit = 100): Promise<BizStatusEnrichResult> {
  const targets = await prisma.company.findMany({
    where: {
      OR: [
        { bizStatusCheckedAt: null },
        { bizStatusCheckedAt: { lt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30) } },
      ],
    },
    select: { id: true, bizNo: true },
    take: limit,
  });

  if (targets.length === 0) return { checked: 0, updated: 0, errors: 0 };

  let updated = 0;
  let errors = 0;
  try {
    const statusMap = await checkBizStatus(targets.map((t) => t.bizNo));
    const now = new Date();
    for (const t of targets) {
      const status = statusMap.get(t.bizNo);
      await prisma.company.update({
        where: { id: t.id },
        data: { bizStatus: status?.status ?? "조회안됨", bizStatusCheckedAt: now },
      });
      updated++;
    }
  } catch (err) {
    console.error("[NTS] 사업자상태 조회 실패:", err instanceof Error ? err.message : err);
    errors = targets.length;
  }

  return { checked: targets.length, updated, errors };
}
