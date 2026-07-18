import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  runFullSync, syncBidNotices, syncBidResults,
  syncProcurementPlans, syncPreSpecs,
  syncContracts, syncProcurementReqs, syncIntgBidInfo,
} from "@/lib/g2b/sync";
import { fetchG2BLink, mapG2BLinkItem } from "@/lib/g2b/g2b-link";
import { runAlertMatching } from "@/lib/alerts/matcher";

function checkSecret(req: NextRequest): boolean {
  const secret = req.headers.get("x-sync-secret") || req.nextUrl.searchParams.get("secret");
  return secret === process.env.SYNC_SECRET;
}

// GET /api/sync → 최근 동기화 로그 조회
export async function GET() {
  const logs = await prisma.syncLog.findMany({
    orderBy: { startedAt: "desc" },
    take: 20,
  });
  return NextResponse.json(logs);
}

// POST /api/sync → 동기화 실행
export async function POST(req: NextRequest) {
  if (!checkSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { type = "full", daysBack = 3, startDate, endDate, serviceId, reptNm } = body as {
    type?: "full" | "bids" | "results" | "plans" | "pre-specs" | "contracts" | "proc-reqs" | "intg-bid" | "g2b-link";
    daysBack?: number;
    startDate?: string;
    endDate?: string;
    serviceId?: string;
    reptNm?: string;
  };

  // G2B 링크 동기화는 API 키 불필요
  if (type === "g2b-link") {
    try {
      const t0 = Date.now();
      const result = await fetchG2BLink(serviceId || "AISC001_01", reptNm || "UI-ADOCAA-003R");
      if (!result.success) {
        return NextResponse.json({ error: result.error || "G2B 링크 조회 실패" }, { status: 500 });
      }

      let inserted = 0, updated = 0, errors = 0;
      for (const item of result.items) {
        try {
          const mapped = mapG2BLinkItem(item);
          if (!mapped.noticeNo || !mapped.title) continue;

          const existing = await prisma.bidNotice.findUnique({
            where: { noticeNo: mapped.noticeNo },
            select: { id: true },
          });

          if (existing) {
            updated++;
          } else {
            inserted++;
          }
        } catch {
          errors++;
        }
      }

      return NextResponse.json({
        ok: true,
        format: result.rawFormat,
        total: result.total,
        inserted,
        updated,
        errors,
        durationMs: Date.now() - t0,
        preview: result.items.slice(0, 3),
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "G2B 링크 동기화 실패" },
        { status: 500 }
      );
    }
  }

  const options = {
    daysBack,
    startDate: startDate ? new Date(startDate) : undefined,
    endDate: endDate ? new Date(endDate) : undefined,
  };

  if (!process.env.G2B_API_KEY) {
    return NextResponse.json({ error: "G2B_API_KEY가 설정되지 않았습니다." }, { status: 500 });
  }

  try {
    let results;
    switch (type) {
      case "bids":
        results = [await syncBidNotices(options)];
        break;
      case "results":
        results = [await syncBidResults(options)];
        break;
      case "plans":
        results = [await syncProcurementPlans(options)];
        break;
      case "pre-specs":
        results = [await syncPreSpecs(options)];
        break;
      case "contracts":
        results = [await syncContracts(options)];
        break;
      case "proc-reqs":
        results = [await syncProcurementReqs(options)];
        break;
      case "intg-bid":
        results = [await syncIntgBidInfo(options)];
        break;
      default:
        results = await runFullSync(options);
    }

    const total = results.reduce((s, r) => s + r.inserted + r.updated, 0);

    const alertMatching =
      type === "full" || type === "bids" ? await runAlertMatching() : undefined;

    return NextResponse.json({ ok: true, results, total, alertMatching });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "동기화 실패" },
      { status: 500 }
    );
  }
}
