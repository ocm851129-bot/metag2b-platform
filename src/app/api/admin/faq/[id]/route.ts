import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: { category?: string; question?: string; answer?: string; order?: number; isActive?: boolean } = {};
  if (typeof body.category === "string") data.category = body.category.trim();
  if (typeof body.question === "string") data.question = body.question.trim();
  if (typeof body.answer === "string") data.answer = body.answer.trim();
  if (typeof body.order === "number") data.order = body.order;
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;

  const faq = await prisma.fAQ.update({ where: { id }, data });
  return NextResponse.json(faq);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  await prisma.fAQ.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
