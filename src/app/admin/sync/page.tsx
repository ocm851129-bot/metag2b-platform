"use client";

import { useState, useEffect, useCallback } from "react";
import {
  RefreshCw, Database, CheckCircle2, XCircle, Clock, AlertCircle,
  Play, FileText, Award, CalendarClock, ClipboardList, Link2,
  ScrollText, Truck, GitMerge, BellRing, Mail, Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SyncLog {
  id: string;
  syncType: string;
  status: string;
  startedAt: string;
  finishedAt: string | null;
  itemCount: number;
  errorMsg: string | null;
}

interface SyncResult {
  syncType: string;
  inserted: number;
  updated: number;
  errors: number;
  durationMs: number;
}

interface AlertMatchResult {
  alertsChecked: number;
  matchesCreated: number;
  emailsSent: number;
}

interface CompanySyncResult {
  ok: boolean;
  fromBidData: { companiesCreated: number; companiesUpdated: number; bidHistoryCreated: number };
  bizStatus: { checked: number; updated: number; errors: number; skipped?: string };
  error?: string;
}

interface G2BLinkResult {
  ok: boolean;
  format: string;
  total: number;
  inserted: number;
  updated: number;
  errors: number;
  durationMs: number;
  preview?: Record<string, string>[];
  error?: string;
}

const SYNC_SECRET = process.env.NEXT_PUBLIC_SYNC_SECRET ?? "";

const SYNC_TYPES = [
  { key: "full",      label: "전체 동기화",       icon: Database,     color: "bg-blue-600" },
  { key: "bids",      label: "입찰공고",           icon: FileText,     color: "bg-green-600" },
  { key: "results",   label: "낙찰결과",           icon: Award,        color: "bg-purple-600" },
  { key: "plans",     label: "발주계획",           icon: CalendarClock,color: "bg-orange-600" },
  { key: "pre-specs", label: "사전규격",           icon: ClipboardList,color: "bg-pink-600" },
  { key: "contracts", label: "계약정보",           icon: ScrollText,   color: "bg-teal-600" },
  { key: "proc-reqs", label: "조달요청",           icon: Truck,        color: "bg-indigo-600" },
  { key: "intg-bid",  label: "계약과정통합공개",   icon: GitMerge,     color: "bg-rose-600" },
] as const;

function StatusBadge({ status }: { status: string }) {
  if (status === "success")
    return <Badge className="bg-green-100 text-green-700 border-0">성공</Badge>;
  if (status === "error")
    return <Badge className="bg-red-100 text-red-700 border-0">실패</Badge>;
  if (status === "running")
    return <Badge className="bg-yellow-100 text-yellow-700 border-0">진행중</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

function fmt(dt: string | null) {
  if (!dt) return "-";
  return new Date(dt).toLocaleString("ko-KR", { hour12: false });
}

export default function SyncAdminPage() {
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [running, setRunning] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SyncResult[] | null>(null);
  const [alertResult, setAlertResult] = useState<AlertMatchResult | null>(null);
  const [companyResult, setCompanyResult] = useState<CompanySyncResult | null>(null);
  const [g2bLinkResult, setG2bLinkResult] = useState<G2BLinkResult | null>(null);
  const [daysBack, setDaysBack] = useState(3);
  const [secret, setSecret] = useState(SYNC_SECRET);
  const [apiKeySet, setApiKeySet] = useState<boolean | null>(null);
  const [apiKeyValid, setApiKeyValid] = useState<boolean | null>(null);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [g2bLinkServiceId, setG2bLinkServiceId] = useState("AISC001_01");
  const [g2bLinkReptNm, setG2bLinkReptNm] = useState("UI-ADOCAA-003R");

  const loadLogs = useCallback(async () => {
    const res = await fetch("/api/sync");
    if (res.ok) setLogs(await res.json());
  }, []);

  useEffect(() => {
    loadLogs();
    fetch("/api/sync/check").then((r) => r.json()).then((d) => {
      setApiKeySet(d.apiKeySet);
      setApiKeyValid(d.apiKeyValid ?? null);
      setApiKeyError(d.error ?? null);
    });
  }, [loadLogs]);

  const runSync = async (type: string) => {
    setRunning(type);
    setLastResult(null);
    setAlertResult(null);
    setG2bLinkResult(null);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-sync-secret": secret },
        body: JSON.stringify({ type, daysBack }),
      });
      const data = await res.json();
      if (data.results) setLastResult(data.results);
      if (data.alertMatching) setAlertResult(data.alertMatching);
      await loadLogs();
    } catch {
      alert("동기화 요청 실패");
    } finally {
      setRunning(null);
    }
  };

  const runCompanySync = async () => {
    setRunning("companies");
    setCompanyResult(null);
    try {
      const res = await fetch("/api/companies/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-sync-secret": secret },
      });
      const data = await res.json();
      if (data.ok) setCompanyResult(data);
      else alert(data.error || "기업정보 연동 실패");
    } catch {
      alert("기업정보 연동 요청 실패");
    } finally {
      setRunning(null);
    }
  };

  const runAlertMatch = async () => {
    setRunning("alerts");
    setAlertResult(null);
    try {
      const res = await fetch("/api/alerts/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-sync-secret": secret },
      });
      const data = await res.json();
      if (data.ok) setAlertResult(data);
      else alert(data.error || "알림 매칭 실패");
    } catch {
      alert("알림 매칭 요청 실패");
    } finally {
      setRunning(null);
    }
  };

  const runG2BLink = async () => {
    setRunning("g2b-link");
    setG2bLinkResult(null);
    setLastResult(null);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-sync-secret": secret },
        body: JSON.stringify({ type: "g2b-link", serviceId: g2bLinkServiceId, reptNm: g2bLinkReptNm }),
      });
      const data = await res.json();
      setG2bLinkResult(data);
    } catch {
      alert("G2B 링크 조회 실패");
    } finally {
      setRunning(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              G2B 데이터 동기화 관리
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">나라장터 공공데이터포털 API 연동</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadLogs}>
            <RefreshCw className="h-4 w-4 mr-1" /> 새로고침
          </Button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {/* API 키 상태 */}
        <Card className={apiKeyValid === false ? "border-red-300" : ""}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              {apiKeySet === null ? (
                <Clock className="h-5 w-5 text-gray-400 mt-0.5" />
              ) : apiKeyValid ? (
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-medium text-sm">
                  G2B_API_KEY:{" "}
                  {apiKeySet === null
                    ? "확인중..."
                    : apiKeyValid
                    ? "설정됨 · 유효"
                    : apiKeySet
                    ? "설정됨 · 유효하지 않음"
                    : "미설정"}
                </p>
                {apiKeyError && (
                  <p className="text-xs text-red-500 mt-1">{apiKeyError}</p>
                )}
                {(apiKeyValid === false) && (
                  <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 space-y-2">
                    <p className="font-semibold">⚠️ data.go.kr 서비스키 확인 필요</p>
                    <p>아래 오류 메시지를 참고해 <strong>data.go.kr 공공데이터포털</strong>에서 해당 서비스
                    (나라장터 입찰공고정보서비스 등)의 활용신청이 승인 상태인지, 서비스키가 만료되지
                    않았는지 확인하세요.</p>
                    <ol className="list-decimal list-inside space-y-0.5">
                      <li><a href="https://www.data.go.kr" target="_blank" rel="noopener noreferrer" className="underline text-blue-600">data.go.kr</a> 마이페이지 → 활용신청 현황에서 승인 상태 확인</li>
                      <li>일반 인증키(Decoding)를 <span className="font-mono bg-amber-100 px-1">.env</span>의 <span className="font-mono bg-amber-100 px-1">G2B_API_KEY</span>에 설정</li>
                      <li>서버 재시작 후 다시 확인</li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 동기화 설정 */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h2 className="font-semibold text-gray-800">동기화 실행</h2>
            <div className="flex flex-wrap gap-3 items-center">
              <label className="text-sm text-gray-600">조회 기간</label>
              <select
                value={daysBack}
                onChange={(e) => setDaysBack(Number(e.target.value))}
                className="border rounded px-2 py-1 text-sm"
              >
                {[1, 3, 7, 14, 30, 60, 90].map((d) => (
                  <option key={d} value={d}>
                    최근 {d}일
                  </option>
                ))}
              </select>
              <label className="text-sm text-gray-600 ml-2">동기화 시크릿</label>
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="SYNC_SECRET"
                className="border rounded px-2 py-1 text-sm w-44"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-8 gap-3">
              {SYNC_TYPES.map(({ key, label, icon: Icon, color }) => (
                <button
                  key={key}
                  onClick={() => runSync(key)}
                  disabled={!!running || !apiKeyValid}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl text-white transition-all ${
                    running === key
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:opacity-90 active:scale-95"
                  } ${color} disabled:opacity-40`}
                >
                  {running === key ? (
                    <RefreshCw className="h-6 w-6 animate-spin" />
                  ) : (
                    <Icon className="h-6 w-6" />
                  )}
                  <span className="text-xs font-medium text-center">{label}</span>
                  {running === key && <span className="text-xs opacity-80">실행중...</span>}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 마지막 실행 결과 */}
        {lastResult && (
          <Card>
            <CardContent className="p-4">
              <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" /> 동기화 결과
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {lastResult.map((r) => (
                  <div key={r.syncType} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">{r.syncType}</p>
                    <p className="text-sm">
                      <span className="text-green-600 font-semibold">+{r.inserted}</span>
                      <span className="text-gray-400 mx-1">/</span>
                      <span className="text-blue-600 font-semibold">↺{r.updated}</span>
                      {r.errors > 0 && (
                        <>
                          <span className="text-gray-400 mx-1">/</span>
                          <span className="text-red-500 font-semibold">✕{r.errors}</span>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{(r.durationMs / 1000).toFixed(1)}초</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 기업정보 연동 */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-pink-600" />
                기업정보 연동
              </h2>
              <button
                onClick={runCompanySync}
                disabled={!!running}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-white bg-pink-600 hover:bg-pink-700 disabled:opacity-40 text-sm font-medium transition-colors"
              >
                {running === "companies" ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Building2 className="h-4 w-4" />
                )}
                지금 연동 실행
              </button>
            </div>
            <p className="text-xs text-gray-500">
              이미 동기화된 낙찰결과·계약정보에 포함된 실제 사업자번호로 기업 목록과 낙찰 이력을 채우고,
              국세청 사업자등록 상태조회 API(<span className="font-mono bg-gray-100 px-1">NTS_BIZ_STATUS_API_KEY</span>,
              G2B와 별도 발급 필요)로 영업/휴업/폐업 상태를 보강합니다.
            </p>
            {companyResult && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">신규 기업</p>
                  <p className="text-lg font-semibold text-blue-600">{companyResult.fromBidData.companiesCreated}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">갱신 기업</p>
                  <p className="text-lg font-semibold text-gray-900">{companyResult.fromBidData.companiesUpdated}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">신규 낙찰이력</p>
                  <p className="text-lg font-semibold text-purple-600">{companyResult.fromBidData.bidHistoryCreated}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">사업자상태 갱신</p>
                  <p className="text-lg font-semibold text-green-600">{companyResult.bizStatus.updated}</p>
                  {companyResult.bizStatus.skipped && (
                    <p className="text-[11px] text-amber-600 mt-0.5">{companyResult.bizStatus.skipped}</p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 알림 매칭 & 이메일 발송 */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                <BellRing className="h-4 w-4 text-yellow-600" />
                알림 매칭 &amp; 이메일 발송
              </h2>
              <button
                onClick={runAlertMatch}
                disabled={!!running}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-white bg-yellow-600 hover:bg-yellow-700 disabled:opacity-40 text-sm font-medium transition-colors"
              >
                {running === "alerts" ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                지금 매칭 실행
              </button>
            </div>
            <p className="text-xs text-gray-500">
              활성 알림설정 조건과 신규 공고를 매칭해 <span className="font-mono bg-gray-100 px-1">AlertMatch</span>를
              생성하고, 이메일 알림(<span className="font-mono bg-gray-100 px-1">isEmailAlert</span>)이 켜진
              사용자에게 메일을 보냅니다. 입찰공고 동기화 실행 시에도 자동으로 함께 실행됩니다.
            </p>
            {alertResult && (
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">확인한 알림설정</p>
                  <p className="text-lg font-semibold text-gray-900">{alertResult.alertsChecked}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">신규 매칭</p>
                  <p className="text-lg font-semibold text-blue-600">{alertResult.matchesCreated}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">발송된 이메일</p>
                  <p className="text-lg font-semibold text-green-600">{alertResult.emailsSent}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* G2B 데이터 링크 섹션 */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <Link2 className="h-4 w-4 text-blue-600" />
              G2B 데이터 연계 (data.g2b.go.kr)
            </h2>
            <p className="text-xs text-gray-500">
              나라장터 데이터 포털의 링크 서비스를 통해 입찰 데이터를 직접 수집합니다. API 키 없이도 사용 가능합니다.
            </p>
            <div className="flex flex-wrap gap-2 items-end">
              <div>
                <label className="text-xs text-gray-500 block mb-1">서비스 ID</label>
                <input
                  value={g2bLinkServiceId}
                  onChange={(e) => setG2bLinkServiceId(e.target.value)}
                  className="border rounded px-2 py-1 text-sm w-36"
                  placeholder="AISC001_01"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">리포트명 (reptNm)</label>
                <input
                  value={g2bLinkReptNm}
                  onChange={(e) => setG2bLinkReptNm(e.target.value)}
                  className="border rounded px-2 py-1 text-sm w-44"
                  placeholder="UI-ADOCAA-003R"
                />
              </div>
              <button
                onClick={runG2BLink}
                disabled={!!running}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-sm font-medium transition-colors"
              >
                {running === "g2b-link" ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Link2 className="h-4 w-4" />
                )}
                데이터 연계 조회
              </button>
            </div>

            {g2bLinkResult && (
              <div className={`rounded-lg p-3 text-sm ${g2bLinkResult.ok ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
                {g2bLinkResult.ok ? (
                  <>
                    <p className="font-medium text-green-700 mb-1">
                      조회 성공 · 형식: <span className="font-bold">{g2bLinkResult.format?.toUpperCase()}</span>
                      · 총 {g2bLinkResult.total}건 · {(g2bLinkResult.durationMs / 1000).toFixed(1)}초
                    </p>
                    {g2bLinkResult.preview && g2bLinkResult.preview.length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">미리보기 (최대 3건)</summary>
                        <pre className="text-xs bg-white rounded p-2 mt-1 overflow-auto max-h-48">
                          {JSON.stringify(g2bLinkResult.preview, null, 2)}
                        </pre>
                      </details>
                    )}
                  </>
                ) : (
                  <p className="text-red-600 font-medium">오류: {g2bLinkResult.error}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 동기화 로그 */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-semibold text-gray-800 mb-3">동기화 이력</h2>
            {logs.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">동기화 이력이 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 border-b">
                      <th className="text-left py-2 pr-4">유형</th>
                      <th className="text-left py-2 pr-4">상태</th>
                      <th className="text-left py-2 pr-4">시작</th>
                      <th className="text-left py-2 pr-4">완료</th>
                      <th className="text-right py-2 pr-4">처리건수</th>
                      <th className="text-left py-2">오류</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="py-2 pr-4 font-medium">{log.syncType}</td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={log.status} />
                        </td>
                        <td className="py-2 pr-4 text-gray-500 text-xs whitespace-nowrap">
                          {fmt(log.startedAt)}
                        </td>
                        <td className="py-2 pr-4 text-gray-500 text-xs whitespace-nowrap">
                          {fmt(log.finishedAt)}
                        </td>
                        <td className="py-2 pr-4 text-right font-medium">
                          {log.itemCount.toLocaleString()}
                        </td>
                        <td className="py-2 text-xs text-red-500 max-w-xs truncate">
                          {log.errorMsg ? (
                            <span title={log.errorMsg}>
                              <AlertCircle className="h-3 w-3 inline mr-1" />
                              {log.errorMsg.slice(0, 60)}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 크론 설정 안내 */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Play className="h-4 w-4" /> 자동 실행 설정
            </h2>
            <p className="text-sm text-gray-600 mb-3">
              Windows 작업 스케줄러 또는 외부 크론 서비스로 아래 명령을 주기적으로 실행하세요.
            </p>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-500 mb-1">전체 동기화 (매일 오전 6시 권장)</p>
                <code className="block bg-gray-100 rounded p-2 text-xs break-all">
                  curl -X POST http://localhost:3000/api/sync -H
                  &quot;x-sync-secret: {"{SYNC_SECRET}"}&quot; -H &quot;Content-Type:
                  application/json&quot; -d &quot;{`{"type":"full","daysBack":1}`}&quot;
                </code>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">입찰공고만 (매 1시간 권장)</p>
                <code className="block bg-gray-100 rounded p-2 text-xs break-all">
                  curl -X POST http://localhost:3000/api/sync -H
                  &quot;x-sync-secret: {"{SYNC_SECRET}"}&quot; -H &quot;Content-Type:
                  application/json&quot; -d &quot;{`{"type":"bids","daysBack":1}`}&quot;
                </code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
