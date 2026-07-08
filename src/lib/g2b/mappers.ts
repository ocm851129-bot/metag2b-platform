import {
  BidType, BidStatus, BidMethod, ContractMethod, PlanStatus, SpecStatus,
} from "@prisma/client";
import { G2BBidNotice, G2BBidResult, G2BProcurementPlan, G2BPreSpec, G2BContract, G2BProcurementReq, G2BIntgBidInfo } from "./types";
import { parseG2BDate } from "./client";

// ─── BidNotice 매핑 ─────────────────────────────────────────

function mapBidType(raw: string | undefined, defaultType: BidType): BidType {
  if (!raw) return defaultType;
  const s = raw.trim();
  if (s.includes("공사")) return BidType.CONSTRUCTION;
  if (s.includes("용역") || s.includes("서비스")) return BidType.SERVICE;
  if (s.includes("물품")) return BidType.GOODS;
  if (s.includes("외자")) return BidType.FOREIGN;
  if (s.includes("연구") || s.includes("R&D")) return BidType.RESEARCH;
  return defaultType;
}

function mapContractMethod(raw: string | undefined): ContractMethod {
  if (!raw) return ContractMethod.COMPETITIVE;
  if (raw.includes("협상") || raw.includes("수의")) return ContractMethod.NEGOTIATION;
  return ContractMethod.COMPETITIVE;
}

function mapBidMethod(raw: string | undefined): BidMethod {
  if (!raw) return BidMethod.ELECTRONIC;
  if (raw.includes("전자")) return BidMethod.ELECTRONIC;
  if (raw.includes("혼합") || raw.includes("병행")) return BidMethod.MIXED;
  return BidMethod.PAPER;
}

function computeBidStatus(startDate: Date | null, endDate: Date | null): BidStatus {
  const now = new Date();
  if (!endDate) return BidStatus.ACTIVE;
  if (startDate && startDate > now) return BidStatus.UPCOMING;
  if (endDate < now) return BidStatus.CLOSED;
  return BidStatus.ACTIVE;
}

function parseBigInt(raw: string | undefined): bigint | null {
  if (!raw) return null;
  const n = parseFloat(raw.replace(/,/g, ""));
  if (isNaN(n) || n <= 0) return null;
  return BigInt(Math.round(n));
}

export function mapBidNotice(item: G2BBidNotice, defaultBidType: BidType) {
  const startDate = parseG2BDate(item.bidNtceDt);
  const endDate = parseG2BDate(item.bidClseDt);
  const openDate = parseG2BDate(item.opengDt);
  const noticeNo = `${item.bidNtceNo}-${item.bidNtceOrd || "00"}`;

  return {
    noticeNo,
    title: item.bidNtceNm?.trim() || "(제목없음)",
    orgName: item.ntceInsttNm?.trim() || item.dminsttNm?.trim() || "",
    bidType: mapBidType(item.rgstTyNm, defaultBidType),
    contractMethod: mapContractMethod(item.cntrctCnclsMthdNm),
    category: item.indstrytyCdNm?.trim() || "",
    region: item.dtldBidPlcNm?.trim() || "",
    budget: parseBigInt(item.bssamt) ?? parseBigInt(item.bdgtAmt),
    estimatedPrice: parseBigInt(item.presmptPrce),
    bidMethod: mapBidMethod(item.bidMethdNm),
    startDate: startDate ?? new Date(),
    endDate: endDate ?? new Date(Date.now() + 7 * 86400_000),
    openDate: openDate ?? null,
    status: computeBidStatus(startDate, endDate),
    naraNo: item.bidNtceNo,
    orgCode: item.ntceInsttCd?.trim() || null,
    contact: item.ntceInsttOfclNm?.trim() || null,
    contactPhone: item.ntceInsttOfclTelNo?.trim() || null,
  };
}

// ─── BidResult 매핑 ─────────────────────────────────────────

export function mapBidResult(item: G2BBidResult, defaultBidType: BidType) {
  const awardedDate =
    parseG2BDate(item.rsltDt) ??
    parseG2BDate(item.bidprcDt) ??
    parseG2BDate(item.opengDt) ??
    new Date();

  const resultNo = `${item.bidNtceNo}-${item.bidNtceOrd || "00"}-R`;

  return {
    resultNo,
    noticeNo: item.bidNtceNo,
    title: item.bidNtceNm?.trim() || "(제목없음)",
    orgName: item.ntceInsttNm?.trim() || item.dminsttNm?.trim() || "",
    bidType: mapBidType(undefined, defaultBidType),
    awardedCompany: item.sucsfbidCmpnynm?.trim() || "미정",
    awardedAmount: parseBigInt(item.sucsfbidAmt),
    winRate: item.sucsfbidRt ? parseFloat(item.sucsfbidRt) : null,
    bidCount: item.totbidprcCnt ? parseInt(item.totbidprcCnt) : null,
    awardedDate,
    contractDate: parseG2BDate(item.cntrctDt) ?? null,
  };
}

// ─── ProcurementPlan 매핑 ────────────────────────────────────

function mapPlanStatus(raw: string | undefined): PlanStatus {
  if (!raw) return PlanStatus.PLANNED;
  if (raw.includes("확정")) return PlanStatus.CONFIRMED;
  if (raw.includes("취소")) return PlanStatus.CANCELLED;
  return PlanStatus.PLANNED;
}

export function mapProcurementPlan(item: G2BProcurementPlan, defaultBidType: BidType) {
  const planDate =
    parseG2BDate(item.bidNtceDt) ??
    parseG2BDate(item.bidNtceYmd) ??
    parseG2BDate(item.rgstDt) ??
    new Date();

  return {
    planNo: item.prdctnPlnNo,
    title: item.prdctnPlnNm?.trim() || "(제목없음)",
    orgName: item.ntceInsttNm?.trim() || "",
    bidType: defaultBidType,
    category: item.indstrytyCdNm?.trim() || item.prdlnNm?.trim() || "",
    region: item.dtldBidPlcNm?.trim() || item.dminsttNm?.trim() || "",
    budget: parseBigInt(item.presmptPrce),
    planYear: planDate.getFullYear(),
    planQuarter: Math.ceil((planDate.getMonth() + 1) / 3),
    planMonth: planDate.getMonth() + 1,
    description: item.rlDminsttNm ? `실수요기관: ${item.rlDminsttNm}` : null,
    status: mapPlanStatus(item.plnSttusNm),
  };
}

// ─── Contract 매핑 ───────────────────────────────────────────

export function mapContract(item: G2BContract, defaultBidType: BidType) {
  return {
    contractNo: item.cntrctNo,
    title: item.cntrctNm?.trim() || "(제목없음)",
    orgName: (item.ntceInsttNm ?? item.dminsttNm)?.trim() || "",
    company: item.cmpnyNm?.trim() || "미정",
    bizNo: item.bizno?.trim() || null,
    bidType: mapBidType(undefined, defaultBidType),
    contractMethod: mapContractMethod(item.cntrctMthdNm),
    contractAmount: parseBigInt(item.cntrctAmt),
    contractDate: parseG2BDate(item.cntrctDt) ?? null,
    startDate: parseG2BDate(item.cntrctPerdBgnDt) ?? null,
    endDate: parseG2BDate(item.cntrctPerdEndDt) ?? null,
    category: item.indstrytyCdNm?.trim() || "",
    region: item.dtldBidPlcNm?.trim() || "",
    noticeNo: item.bidNtceNo?.trim() || null,
    naraNo: item.ntceInsttCd?.trim() || null,
  };
}

// ─── ProcurementRequest 매핑 ─────────────────────────────────

export function mapProcurementReq(item: G2BProcurementReq, defaultBidType: BidType) {
  const reqDate = parseG2BDate(item.prcrmntReqDt) ?? new Date();
  return {
    reqNo: item.prcrmntReqNo,
    title: item.prcrmntReqNm?.trim() || "(제목없음)",
    orgName: (item.dminsttNm ?? item.ntceInsttNm)?.trim() || "",
    bidType: mapBidType(item.indstrytyCdNm, defaultBidType),
    category: (item.prdctClsfcNoNm ?? item.indstrytyCdNm)?.trim() || "",
    region: item.dtldBidPlcNm?.trim() || "",
    budget: parseBigInt(item.prsmptAmt),
    reqDate,
    dueDate: parseG2BDate(item.dlvrDueDt) ?? null,
    status: item.reqSttusNm?.trim() || "REQUESTED",
    description: item.spcfctnDscrtn?.trim() || null,
  };
}

// ─── IntgBidInfo 매핑 → BidNotice 재사용 ────────────────────

export function mapIntgBidInfo(item: G2BIntgBidInfo) {
  const startDate = parseG2BDate(item.bidNtceDt);
  const endDate = parseG2BDate(item.bidClseDt);
  const openDate = parseG2BDate(item.opengDt);
  const noticeNo = `${item.bidNtceNo}-${item.bidNtceOrd || "00"}`;

  const bidType = mapBidType(item.ntceKindNm, BidType.ETC);

  return {
    noticeNo,
    title: item.bidNtceNm?.trim() || "(제목없음)",
    orgName: (item.ntceInsttNm ?? item.dminsttNm)?.trim() || "",
    bidType,
    contractMethod: mapContractMethod(item.cntrctCnclsMthdNm),
    category: item.indstrytyCdNm?.trim() || "",
    region: item.dtldBidPlcNm?.trim() || "",
    budget: parseBigInt(item.bssamt) ?? parseBigInt(item.bdgtAmt),
    estimatedPrice: parseBigInt(item.presmptPrce),
    bidMethod: mapBidMethod(item.bidMethdNm),
    startDate: startDate ?? new Date(),
    endDate: endDate ?? new Date(Date.now() + 7 * 86400_000),
    openDate: openDate ?? null,
    status: computeBidStatus(startDate, endDate),
    naraNo: item.bidNtceNo,
    orgCode: item.ntceInsttCd?.trim() || null,
    contact: null,
    contactPhone: null,
  };
}

// ─── PreSpec 매핑 ────────────────────────────────────────────

export function mapPreSpec(item: G2BPreSpec, defaultBidType: BidType) {
  const startDate = parseG2BDate(item.rgstDt) ?? new Date();
  const endDate = parseG2BDate(item.opninRcvDdlnDt) ?? new Date(Date.now() + 14 * 86400_000);

  const now = new Date();
  const status: SpecStatus = endDate < now ? SpecStatus.CLOSED : SpecStatus.OPEN;

  return {
    specNo: item.bfSpecRgsno,
    title: item.bfSpecNm?.trim() || "(제목없음)",
    orgName: item.ntceInsttNm?.trim() || "",
    bidType: defaultBidType,
    category: item.indstrytyCdNm?.trim() || "",
    budget: parseBigInt(item.presmptPrce),
    startDate,
    endDate,
    content: item.spcfctnDscrtn?.trim() || null,
    fileUrl: item.atchFileUrl?.trim() || null,
    status,
  };
}
