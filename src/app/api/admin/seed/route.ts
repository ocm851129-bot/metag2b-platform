import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BidType, BidStatus, BidMethod, ContractMethod, CompanySize, PlanStatus, SpecStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

function checkSecret(req: NextRequest): boolean {
  const secret = req.headers.get("x-sync-secret") || req.nextUrl.searchParams.get("secret");
  return secret === process.env.SYNC_SECRET;
}

const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randBig = (min: number, max: number) => BigInt(randInt(min, max) * 10000);
const addDays = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };

export async function POST(req: NextRequest) {
  if (!checkSecret(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.bidNotice.count();
  if (existing > 0) return NextResponse.json({ message: `이미 ${existing}건의 데이터가 있습니다. 스킵.`, skipped: true });

  const regions = ["서울","부산","대구","인천","광주","대전","울산","경기","강원","충북","충남","전북","전남","경북","경남","제주"];
  const categories = ["건축공사","토목공사","기계설비","전기공사","통신공사","IT서비스","컨설팅","청소용역","물품구매","소프트웨어"];
  const orgs = ["서울특별시","경기도청","조달청","한국도로공사","한국철도공사","국방부","교육부","보건복지부","환경부","국토교통부"];
  const pfx = ["스마트","친환경","디지털","그린","안전","고성능","첨단"];
  const titles = ["청사 신축공사","시스템 구축","유지보수 용역","물품 구매","도로 보수공사","하수관거 정비","전산망 고도화","보안시스템 설치"];
  const companies = ["(주)한국건설","(주)대한전기","삼성SDS(주)","LG CNS(주)","(주)KT","현대건설(주)","(주)포스코건설","SK건설(주)"];
  const bidTypes: BidType[] = ["CONSTRUCTION","SERVICE","GOODS","FOREIGN","RESEARCH","ETC"];
  const statuses: BidStatus[] = ["UPCOMING","ACTIVE","ACTIVE","ACTIVE","CLOSED","AWARDED"];

  const adminPw = await bcrypt.hash("admin1234!", 10);
  await prisma.user.upsert({ where: { email: "admin@metag2b.com" }, update: {}, create: { email: "admin@metag2b.com", name: "관리자", password: adminPw, role: "ADMIN", company: "MetaG2B" } });

  let bidCount = 0, resultCount = 0, planCount = 0, specCount = 0, companyCount = 0;

  for (let i = 1; i <= 200; i++) {
    const startDate = addDays(new Date(), randInt(-30, 10));
    const endDate = addDays(startDate, randInt(7, 30));
    const now = new Date();
    let status: BidStatus = rand(statuses);
    if (endDate < now && status === "ACTIVE") status = "CLOSED";
    if (startDate > now) status = "UPCOMING";
    await prisma.bidNotice.create({ data: {
      noticeNo: `2024${String(i).padStart(5,"0")}-00`,
      title: `${rand(pfx)} ${rand(orgs)} ${rand(titles)}`,
      orgName: rand(orgs), bidType: rand(bidTypes),
      contractMethod: rand(["COMPETITIVE","COMPETITIVE","NEGOTIATION"] as ContractMethod[]),
      category: rand(categories), region: rand(regions),
      budget: randBig(500,50000), estimatedPrice: randBig(400,48000),
      bidMethod: rand(["ELECTRONIC","ELECTRONIC","PAPER"] as BidMethod[]),
      startDate, endDate, openDate: addDays(endDate, 2), status,
      naraNo: `G${String(i).padStart(8,"0")}`,
      contact: `담당자${i}`, contactPhone: `02-${randInt(1000,9999)}-${randInt(1000,9999)}`,
      content: `${rand(orgs)}에서 발주하는 ${rand(titles)} 관련 입찰 공고입니다.`,
      viewCount: randInt(10,5000),
    }});
    bidCount++;
  }

  for (let i = 1; i <= 100; i++) {
    const awardedDate = addDays(new Date(), -randInt(1,60));
    const amt = randBig(300,45000);
    const r = await prisma.bidResult.create({ data: {
      resultNo: `R2024${String(i).padStart(5,"0")}`,
      noticeNo: `2024${String(i).padStart(5,"0")}-00`,
      title: `${rand(pfx)} ${rand(orgs)} ${rand(titles)}`,
      orgName: rand(orgs), bidType: rand(bidTypes),
      awardedCompany: rand(companies), awardedAmount: amt,
      winRate: Math.round(randInt(8500,9900)) / 100,
      bidCount: randInt(3,20), awardedDate, contractDate: addDays(awardedDate, randInt(7,21)),
    }});
    for (let j = 1; j <= randInt(3,6); j++) {
      await prisma.bidderResult.create({ data: { bidResultId: r.id, companyName: rand(companies), bizNo: `${randInt(100,999)}-${randInt(10,99)}-${randInt(10000,99999)}`, bidAmount: BigInt(Math.round(Number(amt)*(0.85+Math.random()*0.2))), rank: j, isAwarded: j===1 } });
    }
    resultCount++;
  }

  for (let i = 1; i <= 80; i++) {
    await prisma.procurementPlan.create({ data: { planNo: `P2024${String(i).padStart(4,"0")}`, title: `${rand(pfx)} ${rand(titles)} 발주계획`, orgName: rand(orgs), bidType: rand(bidTypes), category: rand(categories), region: rand(regions), budget: randBig(1000,100000), planYear: 2024, planQuarter: randInt(1,4), planMonth: randInt(1,12), status: rand(["PLANNED","PLANNED","CONFIRMED","CANCELLED"] as PlanStatus[]) } });
    planCount++;
  }

  for (let i = 1; i <= 60; i++) {
    const startDate = addDays(new Date(), -randInt(0,20));
    const endDate = addDays(startDate, randInt(7,21));
    await prisma.preSpec.create({ data: { specNo: `S2024${String(i).padStart(4,"0")}`, title: `${rand(orgs)} ${rand(titles)} 사전규격`, orgName: rand(orgs), bidType: rand(bidTypes), category: rand(categories), budget: randBig(500,30000), startDate, endDate, content: "사전규격 의견수렴 공고입니다.", status: endDate < new Date() ? "CLOSED" : "OPEN" as SpecStatus, viewCount: randInt(5,500) } });
    specCount++;
  }

  const industries = ["건설업","제조업","IT서비스업","유통업","금융업","교육업","의료업","운수업"];
  for (let i = 1; i <= 100; i++) {
    const co = await prisma.company.create({ data: { bizNo: `${String(randInt(100,999))}-${String(randInt(10,99))}-${String(randInt(10000,99999))}`, name: `${rand(companies).replace("(주)","").replace("(주)","").trim()}${i}`, ceoName: `대표이사${i}`, address: `${rand(regions)}시 중구 테헤란로 ${randInt(1,999)}`, region: rand(regions), industry: rand(industries), establishDate: new Date(randInt(1990,2020), randInt(0,11), randInt(1,28)), employeeCount: randInt(5,5000), capital: randBig(10,10000), annualRevenue: randBig(100,500000), companySize: rand(["LARGE","MIDDLE","SMALL","MICRO","STARTUP"] as CompanySize[]), phone: `02-${randInt(1000,9999)}-${randInt(1000,9999)}`, viewCount: randInt(0,1000) } });
    for (const year of [2021,2022,2023]) {
      const rev = randBig(10000,500000);
      await prisma.companyFinancial.create({ data: { companyId: co.id, year, revenue: rev, operatingProfit: BigInt(Math.round(Number(rev)*0.08)), netProfit: BigInt(Math.round(Number(rev)*0.05)), totalAssets: BigInt(Math.round(Number(rev)*1.5)), totalDebt: BigInt(Math.round(Number(rev)*0.6)), equity: BigInt(Math.round(Number(rev)*0.9)), debtRatio: 60+Math.random()*40 } });
    }
    companyCount++;
  }

  for (let i=6; i>=0; i--) {
    const date = addDays(new Date(),-i); date.setHours(0,0,0,0);
    await prisma.dailyStats.upsert({ where: { date }, update: {}, create: { date, totalBids: randInt(180,250), newBids: randInt(20,50), totalAmount: BigInt(randInt(5000,20000)*100000000), totalResults: randInt(50,100), totalCompanies: 430000+randInt(0,1000) } });
  }

  await prisma.notice.createMany({ data: [
    { title: "MetaG2B 서비스 오픈 안내", content: "MetaG2B 입찰정보 플랫폼이 오픈하였습니다.", isPinned: true },
    { title: "입찰공고 데이터 업데이트 안내", content: "나라장터 연동으로 실시간 공고가 업데이트됩니다.", isPinned: true },
  ] });

  await prisma.fAQ.createMany({ data: [
    { category: "일반", question: "MetaG2B는 무료인가요?", answer: "네, 기본 기능은 모두 무료입니다.", order: 0 },
    { category: "입찰", question: "입찰공고 데이터 출처는?", answer: "나라장터(G2B) 공공데이터를 수집하여 제공합니다.", order: 1 },
  ] });

  return NextResponse.json({ ok: true, message: "시드 완료", bidCount, resultCount, planCount, specCount, companyCount });
}
