import { NextRequest, NextResponse } from "next/server";
import { runAlertMatching } from "@/lib/alerts/matcher";

function checkSecret(req: NextRequest): boolean {
  const secret = req.headers.get("x-sync-secret") || req.nextUrl.searchParams.get("secret");
  return secret === process.env.SYNC_SECRET;
}

// POST /api/alerts/run → 신규 공고를 활성 알림 조건과 매칭, 이메일 발송
export async function POST(req: NextRequest) {
  if (!checkSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runAlertMatching();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "알림 매칭 실패" },
      { status: 500 }
    );
  }
}
