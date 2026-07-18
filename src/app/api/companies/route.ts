import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CompanySize, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const region = searchParams.get("region") || "";
  const industry = searchParams.get("industry") || "";
  const size = searchParams.get("size") as CompanySize | null;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: Prisma.CompanyWhereInput = {
    isActive: true,
    AND: [
      q ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { bizNo: { contains: q } },
          { ceoName: { contains: q, mode: "insensitive" } },
        ],
      } : {},
      region ? { region: { contains: region } } : {},
      industry ? { industry: { contains: industry, mode: "insensitive" } } : {},
      size ? { companySize: size } : {},
    ],
  };

  const [total, items] = await Promise.all([
    prisma.company.count({ where }),
    prisma.company.findMany({
      where,
      orderBy: { viewCount: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, bizNo: true, name: true, ceoName: true, region: true,
        industry: true, companySize: true, employeeCount: true,
        annualRevenue: true, establishDate: true, viewCount: true, bizStatus: true,
      },
    }),
  ]);

  return NextResponse.json({
    items: items.map((i) => ({ ...i, annualRevenue: i.annualRevenue?.toString() })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}
