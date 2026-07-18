"use client";

import { useState, useEffect, useCallback } from "react";
import { HelpCircle, Plus, Trash2, Pencil, X, Check, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  order: number;
  isActive: boolean;
}

const EMPTY_FORM = { category: "", question: "", answer: "", order: 0, isActive: true };

export default function AdminFAQPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/faq");
    if (res.ok) setFaqs(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (f: FAQItem) => {
    setForm({ category: f.category, question: f.question, answer: f.answer, order: f.order, isActive: f.isActive });
    setEditingId(f.id);
    setShowForm(true);
  };

  const submit = async () => {
    if (!form.category.trim() || !form.question.trim() || !form.answer.trim()) return;
    if (editingId) {
      await fetch(`/api/admin/faq/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/admin/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    resetForm();
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("이 FAQ를 삭제할까요?")) return;
    await fetch(`/api/admin/faq/${id}`, { method: "DELETE" });
    load();
  };

  const toggleActive = async (f: FAQItem) => {
    await fetch(`/api/admin/faq/${f.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !f.isActive }),
    });
    load();
  };

  return (
    <div className="px-6 py-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-teal-600" /> FAQ 관리
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">고객센터 FAQ 문항을 관리합니다.</p>
        </div>
        {!showForm && (
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-1" /> 새 FAQ
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="카테고리 (예: 이용안내)"
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                placeholder="정렬순서"
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <input
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="질문"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="답변"
              rows={4}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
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
      ) : faqs.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm bg-white rounded-xl border border-gray-200">등록된 FAQ가 없습니다.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {faqs.map((f) => (
            <div key={f.id} className={`p-4 flex items-start justify-between gap-3 ${!f.isActive ? "opacity-50" : ""}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <Badge variant="secondary">{f.category}</Badge>
                  {!f.isActive && <span className="text-xs text-gray-400 flex items-center gap-0.5"><EyeOff className="h-3 w-3" /> 비공개</span>}
                </div>
                <div className="font-medium text-gray-900 truncate">Q. {f.question}</div>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">A. {f.answer}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => toggleActive(f)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded" title="공개/비공개 토글">
                  <EyeOff className="h-4 w-4" />
                </button>
                <button onClick={() => startEdit(f)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded" title="수정">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(f.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded" title="삭제">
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
