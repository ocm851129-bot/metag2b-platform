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
    parseG2BDate(item.fnlSucsfDate) ??
    parseG2BDate(item.rlOpengDt) ??
    parseG2BDate(item.rgstDt) ??
    new Date();

  const resultNo = `${item.bidNtceNo}-${item.bidNtceOrd || "00"}-R`;

  return {
    resultNo,
    noticeNo: item.bidNtceNo,
    title: item.bidNtceNm?.trim() || "(제목없음)",
    orgName: item.dminsttNm?.trim() || "",
    bidType: mapBidType(undefined, defaultBidType),
    awardedCompany: item.bidwinnrNm?.trim() || "미정",
    awardedBizNo: item.bidwinnrBizno?.trim().replace(/-/g, "") || null,
    awardedCeoName: item.bidwinnrCeoNm?.trim() || null,
    awardedAmount: parseBigInt(item.sucsfbidAmt),
    winRate: item.sucsfbidRate ? parseFloat(item.sucsfbidRate) : null,
    bidCount: item.prtcptCnum ? parseInt(item.prtcptCnum) : null,
    awardedDate,
    contractDate: null,
  };
}

// ─── ProcurementPlan 매핑 ────────────────────────────────────

export function mapProcurementPlan(item: G2BProcurementPlan, defaultBidType: BidType) {
  const planYear = parseInt(item.orderYear) || new Date().getFullYear();
  const planMonth = item.orderMnth ? parseInt(item.orderMnth) : null;

  return {
    planNo: item.orderPlanUntyNo,
    title: item.bizNm?.trim() || "(제목없음)",
    orgName: item.orderInsttNm?.trim() || item.deptNm?.trim() || "",
    bidType: defaultBidType,
    category: item.prdctClsfcNoNm?.trim() || "",
    region: item.cnstwkRgnNm?.trim() || "",
    budget: parseBigInt(item.sumOrderAmt),
    planYear,
    planQuarter: planMonth ? Math.ceil(planMonth / 3) : null,
    planMonth,
    description: item.cntrctMthdNm ? `계약방법: ${item.cntrctMthdNm}` : null,
    status: PlanStatus.PLANNED,
  };
}

// ─── Contract 매핑 ───────────────────────────────────────────

// corpList 원문 예: "[1^주계약업체^단독^삼일회계법인^윤훈수^대한민국^100^삼일회계법인^^1068119621]"
function parseFirstCorp(raw: string | undefined): { name: string | null; bizNo: string | null } {
  if (!raw) return { name: null, bizNo: null };
  const match = raw.match(/\[([^\]]*)\]/);
  const fields = (match?.[1] ?? raw).split("^");
  return { name: fields[3]?.trim() || null, bizNo: fields[9]?.trim() || null };
}

export function mapContract(item: G2BContract, defaultBidType: BidType) {
  const corp = parseFirstCorp(item.corpList);

  return {
    contractNo: item.untyCntrctNo,
    title: item.cntrctNm?.trim() || "(제목없음)",
    orgName: item.cntrctInsttNm?.trim() || "",
    company: corp.name || "미정",
    bizNo: corp.bizNo,
    bidType: mapBidType(undefined, defaultBidType),
    contractMethod: mapContractMethod(item.cntrctCnclsMthdNm),
    contractAmount: parseBigInt(item.totCntrctAmt),
    contractDate: parseG2BDate(item.cntrctDate) ?? parseG2BDate(item.cntrctCnclsDate) ?? null,
    startDate: null,
    endDate: null,
    category: item.pubPrcrmntClsfcNm?.trim() || "",
    region: "",
    noticeNo: item.ntceNo?.trim() || null,
    naraNo: item.cntrctInsttCd?.trim() || null,
  };
}

// ─── ProcurementRequest 매핑 ─────────────────────────────────

export function mapProcurementReq(item: G2BProcurementReq, defaultBidType: BidType) {
  const reqDate = parseG2BDate(item.inptDt) ?? parseG2BDate(item.rcptDt) ?? new Date();
  return {
    reqNo: item.prcrmntReqNo,
    title: item.prcrmntReqNm?.trim() || "(제목없음)",
    orgName: item.orderInsttNm?.trim() || "",
    bidType: defaultBidType,
    category: item.rprsntPrdctClsfcNoNm?.trim() || "",
    region: item.rprsntDlvrPlce?.trim() || "",
    budget: parseBigInt(item.bdgtAmt) ?? parseBigInt(item.rprsntAmt),
    reqDate,
    dueDate: parseG2BDate(item.rprsntDedtDate) ?? null,
    status: "REQUESTED",
    description: null,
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
  const startDate = parseG2BDate(item.rgstDt) ?? parseG2BDate(item.rcptDt) ?? new Date();
  const endDate = parseG2BDate(item.opninRgstClseDt) ?? new Date(Date.now() + 14 * 86400_000);

  const now = new Date();
  const status: SpecStatus = endDate < now ? SpecStatus.CLOSED : SpecStatus.OPEN;

  return {
    specNo: item.bfSpecRgstNo,
    title: item.prdctClsfcNoNm?.trim() || "(제목없음)",
    orgName: item.orderInsttNm?.trim() || item.rlDminsttNm?.trim() || "",
    bidType: defaultBidType,
    category: item.prdctClsfcNoNm?.trim() || "",
    budget: parseBigInt(item.asignBdgtAmt),
    startDate,
    endDate,
    content: item.ofclNm ? `담당자: ${item.ofclNm}${item.ofclTelNo ? ` (${item.ofclTelNo})` : ""}` : null,
    fileUrl: item.specDocFileUrl1?.trim() || null,
    status,
  };
}
