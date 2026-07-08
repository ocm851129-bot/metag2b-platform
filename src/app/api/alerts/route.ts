import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const alerts = await prisma.alert.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(alerts);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const alert = await prisma.alert.create({
    data: {
      userId: session.user.id,
      name: body.name,
      keywords: body.keywords || [],
      bidTypes: body.bidTypes || [],
      regions: body.regions || [],
      categories: body.categories || [],
      minBudget: body.minBudget ? BigInt(body.minBudget) : null,
      maxBudget: body.maxBudget ? BigInt(body.maxBudget) : null,
      isEmailAlert: body.isEmailAlert ?? true,
    },
  });
  return NextResponse.json(alert, { status: 201 });
}
