import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const faqs = await prisma.fAQ.findMany({
    orderBy: [{ category: "asc" }, { order: "asc" }],
  });
  return NextResponse.json(faqs);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  if (!category || !question || !answer) {
    return NextResponse.json({ error: "카테고리, 질문, 답변을 모두 입력하세요." }, { status: 400 });
  }

  const faq = await prisma.fAQ.create({
    data: { category, question, answer, order: Number(body.order) || 0 },
  });
  return NextResponse.json(faq, { status: 201 });
}
