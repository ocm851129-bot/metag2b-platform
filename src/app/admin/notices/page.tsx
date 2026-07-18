"use client";

import { useState, useEffect, useCallback } from "react";
import { Megaphone, Plus, Pin, Trash2, Pencil, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface Notice {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "", isPinned: false });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/notices");
    if (res.ok) setNotices(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => {
    setForm({ title: "", content: "", isPinned: false });
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (n: Notice) => {
    setForm({ title: n.title, content: n.content, isPinned: n.isPinned });
    setEditingId(n.id);
    setShowForm(true);
  };

  const submit = async () => {
    if (!form.title.trim() || !form.content.trim()) return;
    if (editingId) {
      await fetch(`/api/admin/notices/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/admin/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    resetForm();
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("이 공지사항을 삭제할까요?")) return;
    await fetch(`/api/admin/notices/${id}`, { method: "DELETE" });
    load();
  };

  const togglePin = async (n: Notice) => {
    await fetch(`/api/admin/notices/${n.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !n.isPinned }),
    });
    load();
  };

  return (
    <div className="px-6 py-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-orange-600" /> 공지사항 관리
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">고객센터에 노출되는 공지사항을 관리합니다.</p>
        </div>
        {!showForm && (
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-1" /> 새 공지
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-4 space-y-3">
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="제목"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="내용"
              rows={5}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
              />
              상단 고정
            </label>
            <div className="flex gap-2">
              <Button size="sm" onClick={submit}>
                <Check className="h-4 w-4 mr-1" /> {editingId ? "수정 저장" : "등록"}
              </Button>
              <Button size="sm" variant="outline" onClick={resetForm}>
                <X className="h-4 w-4 mr-1" /> 취소
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">불러오는 중...</div>
      ) : notices.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm bg-white rounded-xl border border-gray-200">등록된 공지사항이 없습니다.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {notices.map((n) => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {n.isPinned && <Pin className="h-3.5 w-3.5 text-blue-600" />}
                  <span className="font-medium text-gray-900 truncate">{n.title}</span>
                </div>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{n.content}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => togglePin(n)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded" title="고정 토글">
                  <Pin className="h-4 w-4" />
                </button>
                <button onClick={() => startEdit(n)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded" title="수정">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(n.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded" title="삭제">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
