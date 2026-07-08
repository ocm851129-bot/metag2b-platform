import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAmount(amount: bigint | number | null | undefined): string {
  if (amount == null) return "-";
  const num = typeof amount === "bigint" ? Number(amount) : amount;
  if (num >= 100_000_000) return `${(num / 100_000_000).toFixed(1)}억원`;
  if (num >= 10_000) return `${(num / 10_000).toFixed(0)}만원`;
  return `${num.toLocaleString()}원`;
}

export function formatAmountFull(amount: bigint | number | null | undefined): string {
  if (amount == null) return "-";
  const num = typeof amount === "bigint" ? Number(amount) : amount;
  return num.toLocaleString("ko-KR") + "원";
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysRemaining(date: Date | string | null | undefined): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = d.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export const BID_TYPE_LABELS: Record<string, string> = {
  CONSTRUCTION: "공사",
  SERVICE: "용역",
  GOODS: "물품",
  FOREIGN: "외자",
  RESEARCH: "연구개발",
  ETC: "기타",
};

export const BID_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "예정",
  ACTIVE: "진행중",
  CLOSED: "마감",
  AWARDED: "낙찰완료",
  CANCELLED: "취소",
};

export const BID_STATUS_COLORS: Record<string, string> = {
  UPCOMING: "bg-blue-100 text-blue-700",
  ACTIVE: "bg-green-100 text-green-700",
  CLOSED: "bg-gray-100 text-gray-600",
  AWARDED: "bg-purple-100 text-purple-700",
  CANCELLED: "bg-red-100 text-red-600",
};

export const CONTRACT_METHOD_LABELS: Record<string, string> = {
  COMPETITIVE: "경쟁",
  NEGOTIATION: "수의",
  OTHER: "기타",
};

export const COMPANY_SIZE_LABELS: Record<string, string> = {
  LARGE: "대기업",
  MIDDLE: "중견기업",
  SMALL: "중소기업",
  MICRO: "소기업",
  STARTUP: "스타트업",
};

export const REGIONS = [
  "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종",
  "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
];

export const CATEGORIES = [
  "건축공사", "토목공사", "기계설비", "전기공사", "통신공사",
  "소방공사", "IT서비스", "컨설팅", "연구용역", "청소용역",
  "경비용역", "물품구매", "소프트웨어", "의약품", "식품",
  "차량", "사무용품", "인쇄출판", "교육훈련", "기타",
];
