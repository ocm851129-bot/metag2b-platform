import "dotenv/config";
import { PrismaClient, BidType, BidStatus, BidMethod, ContractMethod, CompanySize, PlanStatus, SpecStatus } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const regions = ["서울", "부산", "대구", "인천", "광주", "대전", "울산", "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const categories = ["건축공사", "토목공사", "기계설비", "전기공사", "통신공사", "IT서비스", "컨설팅", "청소용역", "물품구매", "소프트웨어"];
const orgs = ["서울특별시", "경기도청", "조달청", "한국도로공사", "한국철도공사", "국방부", "교육부", "보건복지부", "환경부", "국토교통부", "행정안전부", "과학기술정보통신부", "산업통상자원부", "문화체육관광부", "농림축산식품부"];
const bidTypes: BidType[] = ["CONSTRUCTION", "SERVICE", "GOODS", "FOREIGN", "RESEARCH", "ETC"];
const statuses: BidStatus[] = ["UPCOMING", "ACTIVE", "ACTIVE", "ACTIVE", "CLOSED", "AWARDED"];
const companySizes: CompanySize[] = ["LARGE", "MIDDLE", "SMALL", "MICRO", "STARTUP"];

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randBigInt(min: number, max: number): bigint { return BigInt(randInt(min, max) * 10000); }
function addDays(d: Date, n: number): Date { const r = new Date(d); r.setDate(r.getDate() + n); return r; }

const titlePrefixes = ["스마트", "친환경", "디지털", "그린", "안전", "고성능", "첨단"];
const titleMains = ["청사 신축공사", "시스템 구축", "유지보수 용역", "물품 구매", "도로 보수공사", "하수관거 정비", "공원 조성공사", "전산망 고도화", "행정서비스 개선", "보안시스템 설치"];

async function main() {
  console.log("🌱 Seeding database...");

  // 관리자 계정
  const adminPw = await bcrypt.hash("admin1234!", 10);
  await prisma.user.upsert({
    where: { email: "admin@metag2b.com" },
    update: {},
    create: {
      email: "admin@metag2b.com",
      name: "관리자",
      password: adminPw,
      role: "ADMIN",
      company: "MetaG2B",
    },
  });

  // 일반 사용자
  const userPw = await bcrypt.hash("user1234!", 10);
  await prisma.user.upsert({
    where: { email: "user@metag2b.com" },
    update: {},
    create: {
      email: "user@metag2b.com",
      name: "홍길동",
      password: userPw,
      role: "USER",
      company: "(주)테스트기업",
      phone: "010-1234-5678",
    },
  });

  // 입찰공고 200건
  console.log("📋 Creating bid notices...");
  const bidNotices = [];
  for (let i = 1; i <= 200; i++) {
    const startDate = addDays(new Date(), randInt(-30, 10));
    const endDate = addDays(startDate, randInt(7, 30));
    const bidType = rand(bidTypes);
    const statusRaw = rand(statuses);
    const now = new Date();
    let status: BidStatus = statusRaw;
    if (endDate < now && status === "ACTIVE") status = "CLOSED";
    if (startDate > now) status = "UPCOMING";

    const notice = await prisma.bidNotice.create({
      data: {
        noticeNo: `2024${String(i).padStart(5, "0")}-00`,
        title: `${rand(titlePrefixes)} ${rand(orgs)} ${rand(titleMains)}`,
        orgName: rand(orgs),
        bidType,
        contractMethod: rand(["COMPETITIVE", "COMPETITIVE", "NEGOTIATION"] as ContractMethod[]),
        category: rand(categories),
        region: rand(regions),
        budget: randBigInt(500, 50000),
        estimatedPrice: randBigInt(400, 48000),
        bidMethod: rand(["ELECTRONIC", "ELECTRONIC", "PAPER"] as BidMethod[]),
        startDate,
        endDate,
        openDate: addDays(endDate, 2),
        status,
        naraNo: `G${String(i).padStart(8, "0")}`,
        contact: `담당자${i}`,
        contactPhone: `02-${randInt(1000, 9999)}-${randInt(1000, 9999)}`,
        content: `본 공고는 ${rand(orgs)}에서 발주하는 ${rand(titleMains)} 관련 입찰 공고입니다. 입찰에 참가하고자 하는 업체는 제출 서류를 구비하여 마감일 전까지 제출하시기 바랍니다.`,
        viewCount: randInt(10, 5000),
      },
    });
    bidNotices.push(notice);
  }

  // 낙찰결과 100건
  console.log("🏆 Creating bid results...");
  const companyNames = ["(주)한국건설", "(주)대한전기", "삼성SDS(주)", "LG CNS(주)", "(주)KT", "현대건설(주)", "(주)포스코건설", "SK건설(주)", "(주)롯데건설", "GS건설(주)", "(주)두산건설", "HDC현대산업개발(주)", "(주)계룡건설산업", "(주)태영건설", "코오롱글로벌(주)"];
  for (let i = 1; i <= 100; i++) {
    const awardedDate = addDays(new Date(), -randInt(1, 60));
    const awardedAmount = randBigInt(300, 45000);
    const result = await prisma.bidResult.create({
      data: {
        resultNo: `R2024${String(i).padStart(5, "0")}`,
        noticeNo: `2024${String(i).padStart(5, "0")}-00`,
        title: `${rand(titlePrefixes)} ${rand(orgs)} ${rand(titleMains)}`,
        orgName: rand(orgs),
        bidType: rand(bidTypes),
        awardedCompany: rand(companyNames),
        awardedAmount,
        winRate: Math.round(randInt(8500, 9900)) / 100,
        bidCount: randInt(3, 20),
        awardedDate,
        contractDate: addDays(awardedDate, randInt(7, 21)),
        completionDate: addDays(awardedDate, randInt(90, 365)),
      },
    });
    // 참여업체
    const bidderCount = randInt(3, 8);
    const bidBase = Number(awardedAmount);
    for (let j = 1; j <= bidderCount; j++) {
      await prisma.bidderResult.create({
        data: {
          bidResultId: result.id,
          companyName: rand(companyNames),
          bizNo: `${randInt(100, 999)}-${randInt(10, 99)}-${randInt(10000, 99999)}`,
          bidAmount: BigInt(Math.round(bidBase * (0.85 + Math.random() * 0.2))),
          rank: j,
          isAwarded: j === 1,
        },
      });
    }
  }

  // 발주계획 80건
  console.log("📅 Creating procurement plans...");
  for (let i = 1; i <= 80; i++) {
    await prisma.procurementPlan.create({
      data: {
        planNo: `P2024${String(i).padStart(4, "0")}`,
        title: `${rand(titlePrefixes)} ${rand(titleMains)} 발주계획`,
        orgName: rand(orgs),
        bidType: rand(bidTypes),
        category: rand(categories),
        region: rand(regions),
        budget: randBigInt(1000, 100000),
        planYear: 2024,
        planQuarter: randInt(1, 4),
        planMonth: randInt(1, 12),
        description: "발주 계획에 따른 사업 추진 예정입니다.",
        status: rand(["PLANNED", "PLANNED", "CONFIRMED", "CANCELLED"] as PlanStatus[]),
      },
    });
  }

  // 사전규격 60건
  console.log("📄 Creating pre-specs...");
  for (let i = 1; i <= 60; i++) {
    const startDate = addDays(new Date(), -randInt(0, 20));
    const endDate = addDays(startDate, randInt(7, 21));
    await prisma.preSpec.create({
      data: {
        specNo: `S2024${String(i).padStart(4, "0")}`,
        title: `${rand(orgs)} ${rand(titleMains)} 사전규격`,
        orgName: rand(orgs),
        bidType: rand(bidTypes),
        category: rand(categories),
        budget: randBigInt(500, 30000),
        startDate,
        endDate,
        content: "본 사전규격은 입찰 참가자의 의견수렴을 위해 공개됩니다. 규격에 대한 의견이 있으신 분은 기한 내 제출하여 주시기 바랍니다.",
        status: endDate < new Date() ? "CLOSED" : "OPEN" as SpecStatus,
        viewCount: randInt(5, 500),
      },
    });
  }

  // 기업정보 100건
  console.log("🏢 Creating companies...");
  const industries = ["건설업", "제조업", "IT서비스업", "유통업", "금융업", "교육업", "의료업", "운수업", "숙박업", "서비스업"];
  for (let i = 1; i <= 100; i++) {
    const company = await prisma.company.create({
      data: {
        bizNo: `${String(randInt(100, 999))}-${String(randInt(10, 99))}-${String(randInt(10000, 99999))}`,
        name: rand(companyNames) + `${i}`,
        ceoName: `대표이사${i}`,
        address: `${rand(regions)}시 중구 테헤란로 ${randInt(1, 999)}`,
        region: rand(regions),
        industry: rand(industries),
        bizType: "서비스업, 제조업",
        establishDate: new Date(randInt(1990, 2020), randInt(0, 11), randInt(1, 28)),
        employeeCount: randInt(5, 5000),
        capital: randBigInt(10, 10000),
        annualRevenue: randBigInt(100, 500000),
        companySize: rand(companySizes),
        phone: `02-${randInt(1000, 9999)}-${randInt(1000, 9999)}`,
        website: `https://company${i}.co.kr`,
        email: `info@company${i}.co.kr`,
        description: "공공기관 입찰 전문 기업으로 다양한 프로젝트를 수행하고 있습니다.",
        viewCount: randInt(0, 1000),
      },
    });

    // 재무정보 3년
    for (const year of [2021, 2022, 2023]) {
      const revenue = randBigInt(10000, 500000);
      await prisma.companyFinancial.create({
        data: {
          companyId: company.id,
          year,
          revenue,
          operatingProfit: BigInt(Math.round(Number(revenue) * 0.08)),
          netProfit: BigInt(Math.round(Number(revenue) * 0.05)),
          totalAssets: BigInt(Math.round(Number(revenue) * 1.5)),
          totalDebt: BigInt(Math.round(Number(revenue) * 0.6)),
          equity: BigInt(Math.round(Number(revenue) * 0.9)),
          debtRatio: 60 + Math.random() * 40,
        },
      });
    }

    // 입찰 이력 5건
    for (let j = 0; j < 5; j++) {
      await prisma.companyBidHistory.create({
        data: {
          companyId: company.id,
          bidType: rand(bidTypes),
          title: `${rand(titleMains)} 참여`,
          orgName: rand(orgs),
          bidAmount: randBigInt(300, 40000),
          isAwarded: Math.random() > 0.7,
          bidDate: addDays(new Date(), -randInt(1, 365)),
        },
      });
    }
  }

  // 공지사항
  console.log("📢 Creating notices...");
  const noticeData = [
    { title: "MetaG2B 서비스 오픈 안내", content: "MetaG2B 입찰정보 플랫폼이 정식 오픈하였습니다. 무료로 이용 가능합니다.", isPinned: true },
    { title: "입찰공고 데이터 업데이트 안내", content: "나라장터 연동을 통해 실시간으로 입찰 공고가 업데이트됩니다.", isPinned: true },
    { title: "이메일 알림 서비스 시작", content: "맞춤형 입찰 조건을 설정하시면 이메일로 알림을 받으실 수 있습니다.", isPinned: false },
    { title: "기업정보 서비스 고도화", content: "43만 기업의 재무정보 및 입찰이력을 확인하실 수 있습니다.", isPinned: false },
    { title: "모바일 최적화 업데이트", content: "모바일에서도 편리하게 입찰정보를 확인할 수 있도록 개선되었습니다.", isPinned: false },
  ];
  for (const n of noticeData) {
    await prisma.notice.create({ data: n });
  }

  // FAQ
  console.log("❓ Creating FAQs...");
  const faqData = [
    { category: "일반", question: "MetaG2B는 무료인가요?", answer: "네, 기본 기능은 모두 무료로 이용하실 수 있습니다." },
    { category: "일반", question: "회원가입 방법은?", answer: "이메일 또는 소셜 계정(Google, Kakao, Naver)으로 간편하게 가입하실 수 있습니다." },
    { category: "입찰", question: "입찰공고 데이터는 어디서 오나요?", answer: "나라장터(G2B) 공공데이터를 수집하여 제공합니다." },
    { category: "입찰", question: "검색 필터는 어떻게 사용하나요?", answer: "입찰유형, 지역, 금액, 업종 등 다양한 조건을 조합하여 검색할 수 있습니다." },
    { category: "알림", question: "이메일 알림은 어떻게 설정하나요?", answer: "마이페이지 > 알림설정에서 키워드와 조건을 설정하시면 됩니다." },
    { category: "알림", question: "하루에 몇 번 알림을 받을 수 있나요?", answer: "새로운 공고가 등록되는 즉시 또는 하루 1회 일괄 발송 중 선택 가능합니다." },
    { category: "기업정보", question: "기업 재무정보는 정확한가요?", answer: "금융감독원 공시자료를 기반으로 제공되며, 최신 정보와 다소 차이가 있을 수 있습니다." },
    { category: "기술", question: "인터넷 익스플로러에서도 사용 가능한가요?", answer: "Chrome, Edge, Firefox, Safari 등 최신 브라우저를 권장합니다." },
  ];
  for (let i = 0; i < faqData.length; i++) {
    await prisma.fAQ.create({ data: { ...faqData[i], order: i } });
  }

  // 통계
  for (let i = 6; i >= 0; i--) {
    const date = addDays(new Date(), -i);
    date.setHours(0, 0, 0, 0);
    await prisma.dailyStats.upsert({
      where: { date },
      update: {},
      create: {
        date,
        totalBids: randInt(180, 250),
        newBids: randInt(20, 50),
        totalAmount: BigInt(randInt(5000, 20000) * 100000000),
        totalResults: randInt(50, 100),
        totalCompanies: 430000 + randInt(0, 1000),
      },
    });
  }

  console.log("✅ Seeding complete!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
