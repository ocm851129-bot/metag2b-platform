import { BidType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fetchAllPages, buildDateParams, defaultDateRange } from "./client";
import {
  mapBidNotice, mapBidResult, mapProcurementPlan, mapPreSpec,
  mapContract, mapProcurementReq, mapIntgBidInfo,
} from "./mappers";
import {
  G2BBidNotice, G2BBidResult, G2BProcurementPlan, G2BPreSpec,
  G2BContract, G2BProcurementReq, G2BIntgBidInfo, SyncOptions,
} from "./types";

export interface SyncResult {
  syncType: string;
  inserted: number;
  updated: number;
  errors: number;
  durationMs: number;
}

// ─── 입찰공고 동기화 ─────────────────────────────────────────

const BID_ENDPOINTS: Array<{ path: string; bidType: BidType; label: string }> = [
  {
    path: "/BidPublicInfoService/getBidPblancListInfoCnstwk",
    bidType: BidType.CONSTRUCTION,
    label: "입찰공고(공사)",
  },
  {
    path: "/BidPublicInfoService/getBidPblancListInfoServc",
    bidType: BidType.SERVICE,
    label: "입찰공고(용역)",
  },
  {
    path: "/BidPublicInfoService/getBidPblancListInfoThng",
    bidType: BidType.GOODS,
    label: "입찰공고(물품)",
  },
  {
    path: "/BidPublicInfoService/getBidPblancListInfoFrgcpt",
    bidType: BidType.FOREIGN,
    label: "입찰공고(외자)",
  },
];

export async function syncBidNotices(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 3);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 20;

  let inserted = 0;
  let updated = 0;
  let errors = 0;
  const t0 = Date.now();

  for (const ep of BID_ENDPOINTS) {
    try {
      const items = await fetchAllPages<G2BBidNotice>(ep.path, dateParams, maxPages);
      console.log(`[G2B] ${ep.label}: ${items.length}건 수신`);

      for (const item of items) {
        try {
          const data = mapBidNotice(item, ep.bidType);
          const existing = await prisma.bidNotice.findUnique({
            where: { noticeNo: data.noticeNo },
            select: { id: true },
          });

          if (existing) {
            await prisma.bidNotice.update({
              where: { noticeNo: data.noticeNo },
              data: { ...data, updatedAt: new Date() },
            });
            updated++;
          } else {
            await prisma.bidNotice.create({ data });
            inserted++;
          }
        } catch {
          errors++;
        }
      }
    } catch (err) {
      console.error(`[G2B] ${ep.label} 동기화 실패:`, err);
      errors++;
    }
  }

  return { syncType: "BID_NOTICES", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 낙찰결과 동기화 ─────────────────────────────────────────

const RESULT_ENDPOINTS: Array<{ path: string; bidType: BidType; label: string }> = [
  {
    path: "/BidResultInfoService/getBidResultListInfoCnstwk",
    bidType: BidType.CONSTRUCTION,
    label: "낙찰결과(공사)",
  },
  {
    path: "/BidResultInfoService/getBidResultListInfoServc",
    bidType: BidType.SERVICE,
    label: "낙찰결과(용역)",
  },
  {
    path: "/BidResultInfoService/getBidResultListInfoThng",
    bidType: BidType.GOODS,
    label: "낙찰결과(물품)",
  },
];

export async function syncBidResults(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 3);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 20;

  let inserted = 0;
  let updated = 0;
  let errors = 0;
  const t0 = Date.now();

  for (const ep of RESULT_ENDPOINTS) {
    try {
      const items = await fetchAllPages<G2BBidResult>(ep.path, dateParams, maxPages);
      console.log(`[G2B] ${ep.label}: ${items.length}건 수신`);

      for (const item of items) {
        try {
          const data = mapBidResult(item, ep.bidType);
          const existing = await prisma.bidResult.findUnique({
            where: { resultNo: data.resultNo },
            select: { id: true },
          });

          if (existing) {
            await prisma.bidResult.update({
              where: { resultNo: data.resultNo },
              data: { ...data, updatedAt: new Date() },
            });
            updated++;
          } else {
            await prisma.bidResult.create({ data });
            inserted++;
          }
        } catch {
          errors++;
        }
      }
    } catch (err) {
      console.error(`[G2B] ${ep.label} 동기화 실패:`, err);
      errors++;
    }
  }

  return { syncType: "BID_RESULTS", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 발주계획 동기화 ─────────────────────────────────────────

export async function syncProcurementPlans(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 30);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 10;

  let inserted = 0;
  let updated = 0;
  let errors = 0;
  const t0 = Date.now();

  try {
    const items = await fetchAllPages<G2BProcurementPlan>(
      "/PubPrcrmntPlanInfoService/getPubPrcrmntPlanList",
      dateParams,
      maxPages
    );
    console.log(`[G2B] 발주계획: ${items.length}건 수신`);

    for (const item of items) {
      try {
        const data = mapProcurementPlan(item, BidType.SERVICE);
        const existing = await prisma.procurementPlan.findUnique({
          where: { planNo: data.planNo },
          select: { id: true },
        });

        if (existing) {
          await prisma.procurementPlan.update({ where: { planNo: data.planNo }, data });
          updated++;
        } else {
          await prisma.procurementPlan.create({ data });
          inserted++;
        }
      } catch {
        errors++;
      }
    }
  } catch (err) {
    console.error("[G2B] 발주계획 동기화 실패:", err);
    errors++;
  }

  return { syncType: "PLANS", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 사전규격 동기화 ─────────────────────────────────────────

const PRE_SPEC_ENDPOINTS: Array<{ path: string; bidType: BidType; label: string }> = [
  {
    path: "/PreProcureInfoService/getPreProcureListInfoCnstwk",
    bidType: BidType.CONSTRUCTION,
    label: "사전규격(공사)",
  },
  {
    path: "/PreProcureInfoService/getPreProcureListInfoServc",
    bidType: BidType.SERVICE,
    label: "사전규격(용역)",
  },
  {
    path: "/PreProcureInfoService/getPreProcureListInfoThng",
    bidType: BidType.GOODS,
    label: "사전규격(물품)",
  },
];

export async function syncPreSpecs(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 7);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 10;

  let inserted = 0;
  let updated = 0;
  let errors = 0;
  const t0 = Date.now();

  for (const ep of PRE_SPEC_ENDPOINTS) {
    try {
      const items = await fetchAllPages<G2BPreSpec>(ep.path, dateParams, maxPages);
      console.log(`[G2B] ${ep.label}: ${items.length}건 수신`);

      for (const item of items) {
        try {
          const data = mapPreSpec(item, ep.bidType);
          const existing = await prisma.preSpec.findUnique({
            where: { specNo: data.specNo },
            select: { id: true },
          });

          if (existing) {
            await prisma.preSpec.update({ where: { specNo: data.specNo }, data });
            updated++;
          } else {
            await prisma.preSpec.create({ data });
            inserted++;
          }
        } catch {
          errors++;
        }
      }
    } catch (err) {
      console.error(`[G2B] ${ep.label} 동기화 실패:`, err);
      errors++;
    }
  }

  return { syncType: "PRE_SPECS", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 계약정보 동기화 (ContractInfoService) ───────────────────

const CONTRACT_ENDPOINTS: Array<{ path: string; bidType: BidType; label: string }> = [
  { path: "/ContractInfoService/getContractListInfoCnstwk", bidType: BidType.CONSTRUCTION, label: "계약정보(공사)" },
  { path: "/ContractInfoService/getContractListInfoServc",  bidType: BidType.SERVICE,      label: "계약정보(용역)" },
  { path: "/ContractInfoService/getContractListInfoThng",   bidType: BidType.GOODS,        label: "계약정보(물품)" },
];

export async function syncContracts(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 7);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 20;
  let inserted = 0, updated = 0, errors = 0;
  const t0 = Date.now();

  for (const ep of CONTRACT_ENDPOINTS) {
    try {
      const items = await fetchAllPages<G2BContract>(ep.path, dateParams, maxPages);
      console.log(`[G2B] ${ep.label}: ${items.length}건 수신`);

      for (const item of items) {
        try {
          const data = mapContract(item, ep.bidType);
          if (!data.contractNo) continue;

          const existing = await prisma.contract.findUnique({
            where: { contractNo: data.contractNo },
            select: { id: true },
          });

          if (existing) {
            await prisma.contract.update({ where: { contractNo: data.contractNo }, data: { ...data, updatedAt: new Date() } });
            updated++;
          } else {
            await prisma.contract.create({ data });
            inserted++;
          }
        } catch { errors++; }
      }
    } catch (err) {
      console.error(`[G2B] ${ep.label} 동기화 실패:`, err);
      errors++;
    }
  }

  return { syncType: "CONTRACTS", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 조달요청 동기화 (PrcrmntReqInfoService) ────────────────

export async function syncProcurementReqs(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 7);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 20;
  let inserted = 0, updated = 0, errors = 0;
  const t0 = Date.now();

  try {
    const items = await fetchAllPages<G2BProcurementReq>(
      "/PrcrmntReqInfoService/getPrcrmntReqListInfo",
      dateParams,
      maxPages
    );
    console.log(`[G2B] 조달요청: ${items.length}건 수신`);

    for (const item of items) {
      try {
        const data = mapProcurementReq(item, BidType.ETC);
        if (!data.reqNo) continue;

        const existing = await prisma.procurementRequest.findUnique({
          where: { reqNo: data.reqNo },
          select: { id: true },
        });

        if (existing) {
          await prisma.procurementRequest.update({ where: { reqNo: data.reqNo }, data: { ...data, updatedAt: new Date() } });
          updated++;
        } else {
          await prisma.procurementRequest.create({ data });
          inserted++;
        }
      } catch { errors++; }
    }
  } catch (err) {
    console.error("[G2B] 조달요청 동기화 실패:", err);
    errors++;
  }

  return { syncType: "PROCUREMENT_REQS", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 계약과정 통합공개 동기화 (IntgPublicInfoService) ────────

export async function syncIntgBidInfo(options: SyncOptions = {}): Promise<SyncResult> {
  const { startDate, endDate } = options.startDate && options.endDate
    ? { startDate: options.startDate, endDate: options.endDate }
    : defaultDateRange(options.daysBack ?? 3);

  const dateParams = buildDateParams(startDate, endDate);
  const maxPages = options.maxPages ?? 20;
  let inserted = 0, updated = 0, errors = 0;
  const t0 = Date.now();

  try {
    const items = await fetchAllPages<G2BIntgBidInfo>(
      "/IntgBidPblancPublcInfoService/getIntgBidPblancListInfo",
      dateParams,
      maxPages
    );
    console.log(`[G2B] 계약과정통합공개: ${items.length}건 수신`);

    for (const item of items) {
      try {
        const data = mapIntgBidInfo(item);
        if (!data.noticeNo) continue;

        const existing = await prisma.bidNotice.findUnique({
          where: { noticeNo: data.noticeNo },
          select: { id: true },
        });

        if (existing) {
          await prisma.bidNotice.update({ where: { noticeNo: data.noticeNo }, data: { ...data, updatedAt: new Date() } });
          updated++;
        } else {
          await prisma.bidNotice.create({ data });
          inserted++;
        }
      } catch { errors++; }
    }
  } catch (err) {
    console.error("[G2B] 계약과정통합공개 동기화 실패:", err);
    errors++;
  }

  return { syncType: "INTG_BID_INFO", inserted, updated, errors, durationMs: Date.now() - t0 };
}

// ─── 전체 동기화 ─────────────────────────────────────────────

export async function runFullSync(options: SyncOptions = {}): Promise<SyncResult[]> {
  const logId = await prisma.syncLog.create({
    data: { syncType: "FULL", status: "running", params: JSON.stringify(options) },
  });

  const results: SyncResult[] = [];

  try {
    results.push(await syncBidNotices(options));
    results.push(await syncBidResults(options));
    results.push(await syncProcurementPlans(options));
    results.push(await syncPreSpecs(options));
    results.push(await syncContracts(options));
    results.push(await syncProcurementReqs(options));
    results.push(await syncIntgBidInfo(options));

    const totalItems = results.reduce((s, r) => s + r.inserted + r.updated, 0);
    await prisma.syncLog.update({
      where: { id: logId.id },
      data: {
        status: "success",
        finishedAt: new Date(),
        itemCount: totalItems,
      },
    });
  } catch (err) {
    await prisma.syncLog.update({
      where: { id: logId.id },
      data: {
        status: "error",
        finishedAt: new Date(),
        errorMsg: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }

  return results;
}
