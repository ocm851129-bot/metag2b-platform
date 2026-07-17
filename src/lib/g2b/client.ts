import axios, { AxiosInstance } from "axios";
import { G2BResponse } from "./types";

// 나라장터 OpenAPI 서비스별 베이스 경로 (data.go.kr 활용신청 상세정보의 End Point 기준)
const G2B_ROOT = "https://apis.data.go.kr/1230000";
export const G2B_SERVICE = {
  BID_NOTICE: "ad/BidPublicInfoService",
  BID_RESULT: "as/ScsbidInfoService",
  PLAN: "ao/OrderPlanSttusService",
  PRE_SPEC: "ao/HrcspSsstndrdInfoService",
  CONTRACT: "ao/CntrctInfoService",
  PROCUREMENT_REQ: "ao/PrcrmntReqInfoService",
} as const;
const DEFAULT_ROWS = 100;
const REQUEST_DELAY_MS = 300;

// G2B 날짜형식 YYYYMMDDHHMM
export function toG2BDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${y}${m}${d}${h}${min}`;
}

// G2B 날짜문자열 → Date (YYYY-MM-DD HH:MM:SS 또는 YYYYMMDDHHMMSS)
export function parseG2BDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const s = raw.trim();
  // YYYY-MM-DD HH:MM:SS
  if (s.includes("-")) {
    const d = new Date(s.replace(" ", "T") + "+09:00");
    return isNaN(d.getTime()) ? null : d;
  }
  // YYYYMMDDHHMMSS (14자) 또는 YYYYMMDDHHMM (12자)
  if (s.length >= 8) {
    const year = s.slice(0, 4);
    const month = s.slice(4, 6);
    const day = s.slice(6, 8);
    const hour = s.slice(8, 10) || "00";
    const min = s.slice(10, 12) || "00";
    const sec = s.slice(12, 14) || "00";
    const d = new Date(`${year}-${month}-${day}T${hour}:${min}:${sec}+09:00`);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function createG2BClient(basePath: string): AxiosInstance {
  const apiKey = process.env.G2B_API_KEY;
  if (!apiKey) throw new Error("G2B_API_KEY 환경변수가 설정되지 않았습니다.");

  return axios.create({
    baseURL: `${G2B_ROOT}/${basePath}`,
    timeout: 30_000,
    params: {
      serviceKey: decodeURIComponent(apiKey),
      type: "json",
      numOfRows: DEFAULT_ROWS,
    },
  });
}

// 단일 페이지 요청
async function fetchPage<T>(
  client: AxiosInstance,
  operation: string,
  params: Record<string, string | number>,
  pageNo: number
): Promise<{ items: T[]; totalCount: number }> {
  const res = await client.get<G2BResponse<T>>(`/${operation.replace(/^\/+/, "")}`, {
    params: { ...params, pageNo, numOfRows: DEFAULT_ROWS },
  });

  const body = res.data?.response?.body;
  if (!body || body.items === "" || body.items == null) return { items: [], totalCount: 0 };

  // 일부 나라장터 서비스는 items를 { item: T | T[] }로 감싸지 않고 배열을 그대로 반환한다.
  const rawItems = body.items;
  const raw = Array.isArray(rawItems) ? rawItems : (rawItems as { item?: T | T[] })?.item;
  if (!raw) return { items: [], totalCount: 0 };

  const items = Array.isArray(raw) ? raw : [raw];
  return { items, totalCount: body.totalCount || 0 };
}

// 전체 페이지 순회 + 수집
export async function fetchAllPages<T>(
  basePath: string,
  operation: string,
  params: Record<string, string | number> = {},
  maxPages = 20
): Promise<T[]> {
  const client = createG2BClient(basePath);
  const all: T[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const { items, totalCount } = await fetchPage<T>(client, operation, params, page);

    if (items.length === 0) break;
    all.push(...items);

    if (all.length >= totalCount) break;
    if (page < maxPages) await sleep(REQUEST_DELAY_MS);
  }

  return all;
}

// 날짜시각 범위 파라미터 생성 (등록일시 기준, YYYYMMDDHHMM)
export function buildDateParams(startDate: Date, endDate: Date): Record<string, string> {
  return {
    inqryDiv: "1",
    inqryBgnDt: toG2BDate(startDate),
    inqryEndDt: toG2BDate(endDate),
  };
}

// 발주년월 범위 파라미터 생성 (발주계획현황서비스 전용, YYYYMM)
export function buildYmParams(startDate: Date, endDate: Date): Record<string, string> {
  const toYm = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
  return {
    inqryDiv: "1",
    inqryBgnYm: toYm(startDate),
    inqryEndYm: toYm(endDate),
  };
}

// 기본 조회 기간: 오늘 기준 n일 전 ~ 오늘
export function defaultDateRange(daysBack = 7): { startDate: Date; endDate: Date } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - daysBack);
  start.setHours(0, 0, 0, 0);
  return { startDate: start, endDate: end };
}
