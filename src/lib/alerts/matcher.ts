import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/email";
import { BID_TYPE_LABELS, formatDate } from "@/lib/utils";

export interface AlertMatchResult {
  alertsChecked: number;
  matchesCreated: number;
  emailsSent: number;
}

interface MatchedBid {
  id: string;
  title: string;
  orgName: string;
  bidType: string;
  region: string;
  endDate: Date;
}

export async function runAlertMatching(): Promise<AlertMatchResult> {
  const alerts = await prisma.alert.findMany({
    where: { isActive: true },
    include: { user: { select: { email: true, name: true } } },
  });

  let matchesCreated = 0;
  let emailsSent = 0;

  for (const alert of alerts) {
    const since = alert.lastSentAt ?? alert.createdAt;

    const where: Prisma.BidNoticeWhereInput = {
      createdAt: { gt: since },
      AND: [
        alert.bidTypes.length > 0 ? { bidType: { in: alert.bidTypes } } : {},
        alert.regions.length > 0
          ? { OR: alert.regions.map((r) => ({ region: { contains: r } })) }
          : {},
        alert.categories.length > 0
          ? { OR: alert.categories.map((c) => ({ category: { contains: c, mode: "insensitive" as const } })) }
          : {},
        alert.keywords.length > 0
          ? { OR: alert.keywords.map((k) => ({ title: { contains: k, mode: "insensitive" as const } })) }
          : {},
        alert.minBudget != null ? { budget: { gte: alert.minBudget } } : {},
        alert.maxBudget != null ? { budget: { lte: alert.maxBudget } } : {},
      ],
    };

    const matched = await prisma.bidNotice.findMany({
      where,
      select: { id: true, title: true, orgName: true, bidType: true, region: true, endDate: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    if (matched.length > 0) {
      await prisma.alertMatch.createMany({
        data: matched.map((b) => ({ alertId: alert.id, bidNoticeId: b.id })),
      });
      matchesCreated += matched.length;

      if (alert.isEmailAlert && alert.user.email) {
        const sent = await sendAlertEmail(alert.name, alert.user.email, matched);
        if (sent) {
          emailsSent++;
          await prisma.alertMatch.updateMany({
            where: { alertId: alert.id, bidNoticeId: { in: matched.map((b) => b.id) } },
            data: { isSent: true, sentAt: new Date() },
          });
        }
      }
    }

    await prisma.alert.update({ where: { id: alert.id }, data: { lastSentAt: new Date() } });
  }

  return { alertsChecked: alerts.length, matchesCreated, emailsSent };
}

async function sendAlertEmail(alertName: string, to: string, bids: MatchedBid[]): Promise<boolean> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const rows = bids
    .map(
      (b) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee;">
        <a href="${baseUrl}/search/bid/${b.id}" style="color:#2563eb;text-decoration:none;font-weight:600;">${b.title}</a><br/>
        <span style="color:#6b7280;font-size:12px;">${b.orgName} · ${BID_TYPE_LABELS[b.bidType] ?? b.bidType} · ${b.region} · 마감 ${formatDate(b.endDate)}</span>
      </td>
    </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;">
      <h2 style="color:#111827;">[MetaG2B] &quot;${alertName}&quot; 알림 - 새 공고 ${bids.length}건</h2>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
      <p style="margin-top:24px;font-size:12px;color:#9ca3af;">
        알림 설정은 <a href="${baseUrl}/my/alerts">마이페이지 &gt; 알림설정</a>에서 변경할 수 있습니다.
      </p>
    </div>`;

  return sendMail({
    to,
    subject: `[MetaG2B] "${alertName}" 알림 - 새 공고 ${bids.length}건`,
    html,
  });
}
