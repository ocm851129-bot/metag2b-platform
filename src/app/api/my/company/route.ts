import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { computeCompanyScore } from "@/lib/scoring";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      myCompany: {
        include: {
          financials: { orderBy: { year: "desc" } },
          bidHistory: { orderBy: { bidDate: "desc" }, take: 10 },
        },
      },
    },
  });

  if (!user?.myCompany) return NextResponse.json({ company: null });

  const score = computeCompanyScore(user.myCompany, user.myCompany.financials, user.myCompany.bidHistory);
  const awardedCount = user.myCompany.bidHistory.filter((b) => b.isAwarded).length;
  const winRate = user.myCompany.bidHistory.length > 0
    ? Math.round((awardedCount / user.myCompany.bidHistory.length) * 100)
    : 0;

  return NextResponse.json({
    company: {
      ...user.myCompany,
      capital: user.myCompany.capital?.toString() ?? null,
      annualRevenue: user.myCompany.annualRevenue?.toString() ?? null,
      financials: user.myCompany.financials.map((f) => ({
        ...f,
        revenue: f.revenue?.toString() ?? null,
        operatingProfit: f.operatingProfit?.toString() ?? null,
        netProfit: f.netProfit?.toString() ?? null,
        totalAssets: f.totalAssets?.toString() ?? null,
        totalDebt: f.totalDebt?.toString() ?? null,
        equity: f.equity?.toString() ?? null,
      })),
      bidHistory: user.myCompany.bidHistory.map((b) => ({ ...b, bidAmount: b.bidAmount?.toString() ?? null })),
    },
    score,
    winRate,
  });
}

// 사업자번호로 실제 Company 레코드를 연결(있으면 연결, 없으면 새로 생성)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const bizNo = typeof body.bizNo === "string" ? body.bizNo.replace(/-/g, "").trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!bizNo || !/^\d{10}$/.test(bizNo)) {
    return NextResponse.json({ error: "사업자번호 10자리 숫자를 입력하세요." }, { status: 400 });
  }

  const currentUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { companyId: true } });
  if (currentUser?.companyId) {
    return NextResponse.json({ error: "이미 연결된 회사가 있습니다. 먼저 연결을 해제하세요." }, { status: 400 });
  }

  let company = await prisma.company.findUnique({ where: { bizNo } });

  if (!company) {
    if (!name) {
      return NextResponse.json({ error: "등록된 기업 정보가 없습니다. 회사명을 입력해 새로 등록하세요." }, { status: 404 });
    }
    company = await prisma.company.create({ data: { bizNo, name } });
  } else {
    const alreadyLinked = await prisma.user.findUnique({ where: { companyId: company.id }, select: { id: true } });
    if (alreadyLinked) {
      return NextResponse.json({ error: "이미 다른 사용자가 연결한 회사입니다." }, { status: 409 });
    }
  }

  await prisma.user.update({ where: { id: session.user.id }, data: { companyId: company.id } });

  return NextResponse.json({ ok: true, companyId: company.id });
}

// 내 회사 프로필 정보 편집 (연결된 회사만)
export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const currentUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { companyId: true } });
  if (!currentUser?.companyId) {
    return NextResponse.json({ error: "연결된 회사가 없습니다." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  const stringFields = ["name", "ceoName", "address", "region", "industry", "bizType", "phone", "fax", "website", "email", "description"];
  for (const f of stringFields) {
    if (typeof body[f] === "string") data[f] = body[f].trim() || null;
  }
  if (typeof body.employeeCount === "number") data.employeeCount = body.employeeCount;
  if (typeof body.capital === "string" && body.capital) data.capital = BigInt(body.capital);
  if (typeof body.annualRevenue === "string" && body.annualRevenue) data.annualRevenue = BigInt(body.annualRevenue);
  if (typeof body.companySize === "string") data.companySize = body.companySize;
  if (typeof body.establishDate === "string" && body.establishDate) data.establishDate = new Date(body.establishDate);

  const updated = await prisma.company.update({ where: { id: currentUser.companyId }, data });

  return NextResponse.json({
    ok: true,
    company: { ...updated, capital: updated.capital?.toString() ?? null, annualRevenue: updated.annualRevenue?.toString() ?? null },
  });
}

// 연결 해제
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.user.update({ where: { id: session.user.id }, data: { companyId: null } });
  return NextResponse.json({ ok: true });
}
