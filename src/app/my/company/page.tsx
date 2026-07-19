"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Building2, Search, Pencil, Check, X, Unlink, Award, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAmount, formatDate, COMPANY_SIZE_LABELS, BID_TYPE_LABELS } from "@/lib/utils";

interface CompanyData {
  id: string; bizNo: string; name: string; ceoName: string | null;
  address: string | null; region: string | null; industry: string | null;
  bizType: string | null; phone: string | null; website: string | null;
  email: string | null; employeeCount: number | null; capital: string | null;
  annualRevenue: string | null; companySize: string | null; bizStatus: string | null;
  bidHistory: { id: string; title: string; orgName: string; bidType: string; isAwarded: boolean; bidDate: string; bidAmount: string | null }[];
}

interface Score { quantitative: number; qualitative: number; overall: number }

const EDIT_FIELDS: { key: keyof CompanyData; label: string }[] = [
  { key: "ceoName", label: "대표이사" },
  { key: "address", label: "주소" },
  { key: "region", label: "지역" },
  { key: "industry", label: "업종" },
  { key: "phone", label: "전화" },
  { key: "website", label: "웹사이트" },
  { key: "email", label: "이메일" },
];

export default function MyCompanyPage() {
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [company, setCompany] = useState<CompanyData | null>(null);
  const [score, setScore] = useState<Score | null>(null);
  const [winRate, setWinRate] = useState(0);

  const [linkBizNo, setLinkBizNo] = useState("");
  const [linkName, setLinkName] = useState("");
  const [linkError, setLinkError] = useState("");
  const [linking, setLinking] = useState(false);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/my/company");
    if (res.status === 401) { setUnauthorized(true); setLoading(false); return; }
    if (res.ok) {
      const data = await res.json();
      setCompany(data.company);
      setScore(data.score ?? null);
      setWinRate(data.winRate ?? 0);
      if (data.company) {
        setForm(Object.fromEntries(EDIT_FIELDS.map((f) => [f.key, data.company[f.key] ?? ""])));
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinking(true);
    setLinkError("");
    const res = await fetch("/api/my/company", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bizNo: linkBizNo, name: linkName }),
    });
    const data = await res.json();
    if (!res.ok) setLinkError(data.error || "연결 실패");
    else { setLinkBizNo(""); setLinkName(""); await load(); }
    setLinking(false);
  };

  const handleUnlink = async () => {
    if (!confirm("회사 연결을 해제할까요?")) return;
    const res = await fetch("/api/my/company", { method: "DELETE" });
    if (res.ok) { setCompany(null); setScore(null); }
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch("/api/my/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) { setEditing(false); await load(); }
    setSaving(false);
  };

  if (!loading && unauthorized) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="mx-auto max-w-2xl">
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">로그인 후 이용할 수 있는 기능입니다.</p>
            <div className="flex gap-2 justify-center mt-4">
              <Link href="/login"><Button variant="outline">로그인</Button></Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-600" /> 내 회사
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            사업자번호로 내 회사를 연결하면 낙찰 통계·AI 입찰 분석에 우리 회사 이력이 반영됩니다.
          </p>
        </div>

        {loading && <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}

        {!loading && !company && (
          <Card>
            <CardHeader><CardTitle className="text-base">회사 연결하기</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleLink} className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">사업자등록번호 (10자리)</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      value={linkBizNo}
                      onChange={(e) => setLinkBizNo(e.target.value)}
                      placeholder="예: 1234567890"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">회사명 (등록된 정보가 없을 때만 필요)</label>
                  <Input value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="등록된 사업자번호면 비워두세요" />
                </div>
                {linkError && <p className="text-sm text-red-600">{linkError}</p>}
                <Button type="submit" disabled={linking} className="w-full">
                  {linking ? "연결 중..." : "회사 연결"}
                </Button>
                <p className="text-xs text-gray-400">
                  ※ 자기 확인 방식으로 연결되며, 별도 서류 인증은 아직 지원하지 않습니다. 이미 등록된 사업자번호면 실제
                  낙찰 이력이 있는 기업 데이터에 바로 연결됩니다.
                </p>
              </form>
            </CardContent>
          </Card>
        )}

        {!loading && company && (
          <>
            <Card className="mb-4">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-lg font-bold text-gray-900">{company.name}</h2>
                      {company.companySize && <Badge>{COMPANY_SIZE_LABELS[company.companySize]}</Badge>}
                    </div>
                    <p className="text-xs text-gray-400">사업자번호 {company.bizNo}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {!editing ? (
                      <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> 정보 수정
                      </Button>
                    ) : (
                      <>
                        <Button size="sm" onClick={handleSave} disabled={saving}>
                          <Check className="h-3.5 w-3.5 mr-1" /> 저장
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={handleUnlink}>
                      <Unlink className="h-3.5 w-3.5 mr-1" /> 해제
                    </Button>
                  </div>
                </div>

                {editing ? (
                  <div className="grid grid-cols-2 gap-3">
                    {EDIT_FIELDS.map((f) => (
                      <div key={f.key}>
                        <label className="text-xs text-gray-500 mb-1 block">{f.label}</label>
                        <Input
                          value={form[f.key] ?? ""}
                          onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                    {[
                      ["대표이사", company.ceoName], ["지역", company.region], ["업종", company.industry],
                      ["전화", company.phone], ["웹사이트", company.website], ["이메일", company.email],
                    ].filter(([, v]) => v).map(([label, value]) => (
                      <div key={label}>
                        <div className="text-xs text-gray-400">{label}</div>
                        <div className="font-medium text-gray-900">{value}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {score && (
              <Card className="mb-4">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Award className="h-4 w-4 text-blue-600" /> 우리 회사 평가 점수</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-2">
                    {[
                      { label: "정량 점수", value: score.quantitative },
                      { label: "정성 점수", value: score.qualitative },
                      { label: "종합 점수", value: score.overall },
                    ].map((s) => (
                      <div key={s.label} className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{s.value}</div>
                        <div className="text-xs text-gray-500">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> 낙찰률 {winRate}%</span>
                    <span>입찰 이력 {company.bidHistory.length}건</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {company.bidHistory.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">우리 회사 낙찰 이력</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {company.bidHistory.map((b) => (
                    <div key={b.id} className="flex items-start justify-between gap-2 p-2 rounded-lg hover:bg-gray-50">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 line-clamp-1">{b.title}</div>
                        <div className="text-xs text-gray-400">
                          {b.orgName} · {formatDate(b.bidDate)}{b.bidAmount && ` · ${formatAmount(BigInt(b.bidAmount))}`}
                        </div>
                      </div>
                      <Badge variant="secondary">{BID_TYPE_LABELS[b.bidType]}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
