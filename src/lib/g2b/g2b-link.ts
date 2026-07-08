import axios from "axios";

const G2B_LINK_BASE = "https://data.g2b.go.kr/link";
const DEFAULT_REPORT = "UI-ADOCAA-003R";

export interface G2BLinkBidItem {
  bidNtceNo?: string;
  bidNtceNm?: string;
  ntceInsttNm?: string;
  bidClseDt?: string;
  presmptPrce?: string;
  bdgtAmt?: string;
  indstrytyCdNm?: string;
  dtldBidPlcNm?: string;
  bidMethdNm?: string;
  cntrctCnclsMthdNm?: string;
  ntceKindNm?: string;
  linkUrl?: string;
  [key: string]: string | undefined;
}

export interface G2BLinkResult {
  success: boolean;
  total: number;
  items: G2BLinkBidItem[];
  rawFormat: string;
  error?: string;
}

export async function fetchG2BLink(
  serviceId = "AISC001_01",
  reptNm = DEFAULT_REPORT,
  extraParams: Record<string, string> = {}
): Promise<G2BLinkResult> {
  const url = `${G2B_LINK_BASE}/${serviceId}/`;

  try {
    const res = await axios.get(url, {
      params: { reptNm, ...extraParams },
      timeout: 30_000,
      headers: { Accept: "application/json, application/xml, */*" },
      responseType: "text",
    });

    const contentType = String(res.headers["content-type"] ?? "");
    const rawText: string = res.data;

    if (contentType.includes("application/json") || rawText.trimStart().startsWith("{") || rawText.trimStart().startsWith("[")) {
      return parseJsonResponse(rawText);
    }

    if (contentType.includes("xml") || rawText.trimStart().startsWith("<")) {
      return parseXmlResponse(rawText);
    }

    if (contentType.includes("text/csv") || rawText.includes(",")) {
      return parseCsvResponse(rawText);
    }

    return { success: false, total: 0, items: [], rawFormat: "unknown", error: "알 수 없는 응답 형식" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, total: 0, items: [], rawFormat: "error", error: msg };
  }
}

function parseJsonResponse(raw: string): G2BLinkResult {
  try {
    const parsed = JSON.parse(raw);
    const items: G2BLinkBidItem[] = Array.isArray(parsed)
      ? parsed
      : parsed.items ?? parsed.data ?? parsed.list ?? parsed.response?.body?.items ?? [];
    return { success: true, total: items.length, items, rawFormat: "json" };
  } catch {
    return { success: false, total: 0, items: [], rawFormat: "json", error: "JSON 파싱 실패" };
  }
}

function parseXmlResponse(raw: string): G2BLinkResult {
  const items: G2BLinkBidItem[] = [];

  // Extract item blocks between <item>...</item> tags
  const itemMatches = raw.match(/<item>([\s\S]*?)<\/item>/g) || [];

  for (const block of itemMatches) {
    const item: G2BLinkBidItem = {};
    const fields = block.match(/<(\w+)>([^<]*)<\/\1>/g) || [];
    for (const field of fields) {
      const m = field.match(/<(\w+)>([^<]*)<\/\1>/);
      if (m) item[m[1]] = m[2].trim();
    }
    if (Object.keys(item).length > 0) items.push(item);
  }

  // Fallback: try to find totalCount
  const totalMatch = raw.match(/<totalCount>(\d+)<\/totalCount>/);
  const total = totalMatch ? parseInt(totalMatch[1]) : items.length;

  return { success: true, total, items, rawFormat: "xml" };
}

function parseCsvResponse(raw: string): G2BLinkResult {
  const lines = raw.trim().split("\n").filter(Boolean);
  if (lines.length < 2) return { success: true, total: 0, items: [], rawFormat: "csv" };

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const items: G2BLinkBidItem[] = lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const item: G2BLinkBidItem = {};
    headers.forEach((h, i) => { item[h] = values[i] || ""; });
    return item;
  });

  return { success: true, total: items.length, items, rawFormat: "csv" };
}

// Map G2B Link response to our BidNotice-compatible shape
export function mapG2BLinkItem(item: G2BLinkBidItem) {
  return {
    noticeNo: item.bidNtceNo || item["입찰공고번호"] || "",
    title: item.bidNtceNm || item["입찰공고명"] || item["공고명"] || "",
    orgName: item.ntceInsttNm || item["공고기관명"] || item["발주기관"] || "",
    endDate: item.bidClseDt || item["입찰마감일시"] || "",
    budget: item.bdgtAmt || item.presmptPrce || item["예산금액"] || "",
    category: item.indstrytyCdNm || item["업종"] || "",
    region: item.dtldBidPlcNm || item["지역"] || "",
    bidMethod: item.bidMethdNm || item["입찰방식"] || "",
    contractMethod: item.cntrctCnclsMthdNm || item["계약방식"] || "",
    linkUrl: item.linkUrl || item["링크"] || "",
  };
}
