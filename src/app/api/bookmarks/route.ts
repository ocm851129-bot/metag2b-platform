import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const bidNoticeId = searchParams.get("bidNoticeId");
  const companyId = searchParams.get("companyId");

  if (bidNoticeId || companyId) {
    const bookmark = await prisma.bookmark.findFirst({
      where: { userId: session.user.id, bidNoticeId: bidNoticeId || undefined, companyId: companyId || undefined },
    });
    return NextResponse.json({ bookmarked: !!bookmark });
  }

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      bidNotice: { select: { id: true, title: true, orgName: true, bidType: true, status: true, endDate: true } },
      company: { select: { id: true, name: true, region: true, industry: true } },
    },
  });

  const serialized = bookmarks.map((b) => ({
    ...b,
    bidNotice: b.bidNotice
      ? { ...b.bidNotice, endDate: b.bidNotice.endDate.toISOString() }
      : null,
  }));

  return NextResponse.json(serialized);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { type, bidNoticeId, companyId } = body as {
    type: "BID" | "COMPANY";
    bidNoticeId?: string;
    companyId?: string;
  };

  if (type === "BID" && !bidNoticeId) {
    return NextResponse.json({ error: "bidNoticeId required" }, { status: 400 });
  }
  if (type === "COMPANY" && !companyId) {
    return NextResponse.json({ error: "companyId required" }, { status: 400 });
  }

  const existing = await prisma.bookmark.findFirst({
    where: { userId: session.user.id, bidNoticeId: bidNoticeId || undefined, companyId: companyId || undefined },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    return NextResponse.json({ bookmarked: false });
  }

  await prisma.bookmark.create({
    data: {
      userId: session.user.id,
      type,
      bidNoticeId: type === "BID" ? bidNoticeId : null,
      companyId: type === "COMPANY" ? companyId : null,
    },
  });
  return NextResponse.json({ bookmarked: true }, { status: 201 });
}
