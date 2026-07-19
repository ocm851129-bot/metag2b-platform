"use client";

import { useState } from "react";
import { Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// 아주 가벼운 마크다운 렌더러 — "## 제목" / "**굵게**" / 일반 문단만 처리
function renderMarkdownLite(text: string) {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  return lines.map((line, i) => {
    if (line.startsWith("## ")) {
      return (
        <h4 key={i} className="text-sm font-bold text-gray-900 mt-4 first:mt-0 mb-1.5">
          {line.slice(3)}
        </h4>
      );
    }
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className="text-sm text-gray-700 leading-relaxed">
        {parts.map((p, j) =>
          p.startsWith("**") && p.endsWith("**") ? (
            <strong key={j} className="font-semibold text-gray-900">{p.slice(2, -2)}</strong>
          ) : (
            p
          )
        )}
      </p>
    );
  });
}

export function AIBidBriefing({ bidNoticeId }: { bidNoticeId: string }) {
  const [loading, setLoading] = useState(false);
  const [briefing, setBriefing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/bid-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bidNoticeId }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "AI 브리핑 생성에 실패했습니다.");
      else setBriefing(data.briefing);
    } catch {
      setError("AI 브리핑 요청에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-600" /> AI 입찰 전략 브리핑
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!briefing && !error && (
          <>
            <p className="text-xs text-gray-500">
              공고 내용과 낙찰률 통계, 연결된 우리 회사 이력을 AI가 종합 분석해 참여 추천도와 투찰 전략을 제안합니다.
            </p>
            <Button onClick={run} disabled={loading} size="sm" className="w-full bg-violet-600 hover:bg-violet-700">
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" /> 분석 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-1.5" /> AI 분석 받기
                </>
              )}
            </Button>
          </>
        )}
        {error && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {briefing && (
          <div className="space-y-1">
            {renderMarkdownLite(briefing)}
            <p className="text-[11px] text-gray-400 mt-3 pt-2 border-t border-gray-100">
              ※ AI가 생성한 참고용 분석이며 실제 입찰 결정의 책임은 이용자에게 있습니다.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
