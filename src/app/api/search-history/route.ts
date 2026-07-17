import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const history = await prisma.searchHistory.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json(history);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ recorded: false });

  const body = await req.json().catch(() => ({}));
  const keyword = typeof body.keyword === "string" ? body.keyword.trim() : "";
  const type = body.type === "COMPANY" ? "COMPANY" : "BID";
  if (!keyword) return NextResponse.json({ recorded: false });

  await prisma.searchHistory.create({
    data: { userId: session.user.id, keyword, type },
  });
  return NextResponse.json({ recorded: true }, { status: 201 });
}
