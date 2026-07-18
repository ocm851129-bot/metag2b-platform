import axios from "axios";

// 국세청_사업자등록정보 진위확인 및 상태조회 서비스 (data.go.kr, odcloud 플랫폼)
// 활용신청: https://www.data.go.kr → "사업자등록정보 진위확인 및 상태조회 서비스" 검색 → 활용신청
const NTS_STATUS_URL = "https://api.odcloud.kr/api/nts-businessman/v1/status";
const BATCH_SIZE = 100;

export interface BizStatusResult {
  bizNo: string;
  status: string | null;   // 계속사업자 / 휴업자 / 폐업자 등
  statusCode: string | null;
  taxType: string | null;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchBatch(bizNos: string[]): Promise<BizStatusResult[]> {
  const apiKey = process.env.NTS_BIZ_STATUS_API_KEY;
  if (!apiKey) throw new Error("NTS_BIZ_STATUS_API_KEY 환경변수가 설정되지 않았습니다.");

  const res = await axios.post(
    NTS_STATUS_URL,
    { b_no: bizNos },
    { params: { serviceKey: decodeURIComponent(apiKey) }, timeout: 15_000 }
  );

  const data = res.data?.data;
  if (!Array.isArray(data)) return [];

  return data.map((d: Record<string, string>) => ({
    bizNo: d.b_no,
    status: d.b_stt || null,
    statusCode: d.b_stt_cd || null,
    taxType: d.tax_type || null,
  }));
}

// 사업자번호 목록에 대해 영업상태를 조회 (100건씩 배치 처리)
export async function checkBizStatus(bizNos: string[]): Promise<Map<string, BizStatusResult>> {
  const result = new Map<string, BizStatusResult>();

  for (let i = 0; i < bizNos.length; i += BATCH_SIZE) {
    const batch = bizNos.slice(i, i + BATCH_SIZE);
    const items = await fetchBatch(batch);
    for (const item of items) result.set(item.bizNo, item);
    if (i + BATCH_SIZE < bizNos.length) await sleep(300);
  }

  return result;
}
