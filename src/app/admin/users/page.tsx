"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, ShieldCheck, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: "USER" | "ADMIN";
  company: string | null;
  phone: string | null;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleRole = async (u: AdminUser) => {
    const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    if (nextRole === "USER" && !confirm(`${u.email}의 관리자 권한을 해제할까요?`)) return;
    setBusyId(u.id);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "변경 실패");
    }
    setBusyId(null);
    load();
  };

  return (
    <div className="px-6 py-6">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-1">
        <Users className="h-5 w-5 text-purple-600" /> 회원 관리
      </h1>
      <p className="text-sm text-gray-500 mb-6">총 {users.length.toLocaleString()}명의 회원이 가입되어 있습니다.</p>

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">불러오는 중...</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">이메일</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">이름</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium hidden sm:table-cell">소속</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium">권한</th>
                  <th className="text-left px-4 py-3 text-gray-600 font-medium hidden md:table-cell">가입일</th>
                  <th className="text-right px-4 py-3 text-gray-600 font-medium">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-900">{u.email}</td>
                    <td className="px-4 py-3 text-gray-600">{u.name || "-"}</td>
                    <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{u.company || "-"}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === "ADMIN" ? "purple" : "secondary"}>
                        {u.role === "ADMIN" ? "관리자" : "일반회원"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs hidden md:table-cell">
                      {new Date(u.createdAt).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleRole(u)}
                        disabled={busyId === u.id}
                        className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 disabled:opacity-40"
                      >
                        {u.role === "ADMIN" ? <Shield className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                        {u.role === "ADMIN" ? "관리자 해제" : "관리자로 지정"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
