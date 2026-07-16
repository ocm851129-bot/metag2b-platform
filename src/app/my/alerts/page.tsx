"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BID_TYPE_LABELS, REGIONS, CATEGORIES } from "@/lib/utils";

interface Alert {
  id: string; name: string; keywords: string[]; bidTypes: string[];
  regions: string[]; categories: string[]; isEmailAlert: boolean; isActive: boolean;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "", keywords: "", bidTypes: [] as string[],
    regions: [] as string[], categories: [] as string[], isEmailAlert: true,
  });

  const fetchAlerts = async () => {
    const res = await fetch("/api/alerts");
    if (res.ok) {
      const data = await res.json();
      setAlerts(Array.isArray(data) ? data : []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchAlerts(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean),
        bidTypes: form.bidTypes,
        regions: form.regions,
        categories: form.categories,
        isEmailAlert: form.isEmailAlert,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", keywords: "", bidTypes: [], regions: [], categories: [], isEmailAlert: true });
      fetchAlerts();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/alerts/${id}`, { method: "DELETE" });
    if (res.ok) fetchAlerts();
  };

  const toggleType = (t: string) => {
    setForm((p) => ({ ...p, bidTypes: p.bidTypes.includes(t) ? p.bidTypes.filter((x) => x !== t) : [...p.bidTypes, t] }));
  };
  const toggleRegion = (r: string) => {
    setForm((p) => ({ ...p, regions: p.regions.includes(r) ? p.regions.filter((x) => x !== r) : [...p.regions, r] }));
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Bell className="h-6 w-6 text-blue-600" /> 알림 설정
            </h1>
            <p className="text-sm text-gray-500 mt-1">조건에 맞는 입찰공고를 이메일로 받아보세요</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="h-4 w-4 mr-1" /> 새 알림 추가
          </Button>
        </div>

        {/* Login Notice */}
        {loading && <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}

        {/* Create Form */}
        {showForm && (
          <Card className="mb-6 border-blue-200">
            <CardHeader>
              <CardTitle className="text-base text-blue-700">새 알림 조건 설정</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">알림 이름 *</label>
                  <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="예: IT 서비스 공고" required />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    <Tag className="h-3.5 w-3.5 inline mr-1" />키워드 (쉼표로 구분)
                  </label>
                  <Input value={form.keywords} onChange={(e) => setForm((p) => ({ ...p, keywords: e.target.value }))} placeholder="예: 시스템, 용역, 구축" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">입찰 유형</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(BID_TYPE_LABELS).map(([k, v]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => toggleType(k)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          form.bidTypes.includes(k)
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">지역</label>
                  <div className="flex flex-wrap gap-2">
                    {REGIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleRegion(r)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          form.regions.includes(r)
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-gray-700">이메일 수신</label>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, isEmailAlert: !p.isEmailAlert }))}
                    className={`text-2xl transition-colors ${form.isEmailAlert ? "text-blue-600" : "text-gray-400"}`}
                  >
                    {form.isEmailAlert ? <ToggleRight className="h-6 w-6" /> : <ToggleLeft className="h-6 w-6" />}
                  </button>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1">알림 저장</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>취소</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Alert List */}
        {!loading && alerts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">설정된 알림이 없습니다.</p>
            <p className="text-sm text-gray-400">로그인 후 알림을 설정하세요.</p>
            <div className="flex gap-2 justify-center mt-4">
              <Link href="/login"><Button variant="outline">로그인</Button></Link>
              <Button onClick={() => setShowForm(true)}>알림 추가</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <Card key={alert.id} className={`transition-all ${!alert.isActive ? "opacity-60" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Bell className={`h-4 w-4 ${alert.isActive ? "text-blue-600" : "text-gray-400"}`} />
                        <h3 className="font-semibold text-gray-900">{alert.name}</h3>
                        <Badge variant={alert.isActive ? "default" : "secondary"}>
                          {alert.isActive ? "활성" : "비활성"}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {alert.keywords.map((kw) => (
                          <span key={kw} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">#{kw}</span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {alert.bidTypes.map((t) => <Badge key={t} variant="secondary">{BID_TYPE_LABELS[t]}</Badge>)}
                        {alert.regions.map((r) => <Badge key={r} variant="outline">{r}</Badge>)}
                      </div>
                    </div>
                    <div className="flex gap-1 ml-3">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-400 hover:text-red-600"
                        onClick={() => handleDelete(alert.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {alert.isEmailAlert && (
                    <div className="mt-2 text-xs text-gray-400 flex items-center gap-1">
                      <Mail className="h-3 w-3" /> 이메일 수신 중
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Mail({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
    </svg>
  );
}
