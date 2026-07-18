import { NextRequest, NextResponse } from "next/server";
import { syncCompaniesFromBidData, enrichCompanyBizStatus } from "@/lib/companies/sync";

function checkSecret(req: NextRequest): boolean {
  const secret = req.headers.get("x-sync-secret") || req.nextUrl.searchParams.get("secret");
  return secret === process.env.SYNC_SECRET;
}

// POST /api/companies/sync → 낙찰결과·계약정보의 실제 사업자번호로 Company/CompanyBidHistory 채우고,
// 국세청 사업자상태조회 API로 영업상태 보강
export async function POST(req: NextRequest) {
  if (!checkSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const fromBidData = await syncCompaniesFromBidData();
    const bizStatus = process.env.NTS_BIZ_STATUS_API_KEY
      ? await enrichCompanyBizStatus()
      : { checked: 0, updated: 0, errors: 0, skipped: "NTS_BIZ_STATUS_API_KEY 미설정" };

    return NextResponse.json({ ok: true, fromBidData, bizStatus });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "기업정보 연동 실패" },
      { status: 500 }
    );
  }
}
