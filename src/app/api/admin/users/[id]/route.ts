import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requireAdminApi } from "@/lib/require-admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const role = body.role === "ADMIN" ? "ADMIN" : body.role === "USER" ? "USER" : null;
  if (!role) return NextResponse.json({ error: "role은 ADMIN 또는 USER여야 합니다." }, { status: 400 });

  const session = await auth();
  if (session?.user?.id === id && role === "USER") {
    return NextResponse.json({ error: "자기 자신의 관리자 권한은 해제할 수 없습니다." }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, email: true, name: true, role: true },
  });
  return NextResponse.json(user);
}
