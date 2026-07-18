import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: { title?: string; content?: string; isPinned?: boolean } = {};
  if (typeof body.title === "string") data.title = body.title.trim();
  if (typeof body.content === "string") data.content = body.content.trim();
  if (typeof body.isPinned === "boolean") data.isPinned = body.isPinned;

  const notice = await prisma.notice.update({ where: { id }, data });
  return NextResponse.json(notice);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  await prisma.notice.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
