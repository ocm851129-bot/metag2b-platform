"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface BookmarkButtonProps {
  type: "BID" | "COMPANY";
  bidNoticeId?: string;
  companyId?: string;
  className?: string;
}

export function BookmarkButton({ type, bidNoticeId, companyId, className }: BookmarkButtonProps) {
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  const query = bidNoticeId ? `bidNoticeId=${bidNoticeId}` : `companyId=${companyId}`;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/bookmarks?${query}`)
      .then((res) => (res.ok ? res.json() : { bookmarked: false }))
      .then((data) => {
        if (!cancelled) setBookmarked(!!data.bookmarked);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, bidNoticeId, companyId }),
    });
    if (res.status === 401) {
      router.push("/login");
      setPending(false);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setBookmarked(!!data.bookmarked);
    }
    setPending(false);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading || pending}
      className={cn(
        "flex items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50",
        bookmarked
          ? "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50",
        className
      )}
    >
      <Star className={cn("h-4 w-4", bookmarked && "fill-amber-400 text-amber-400")} />
      {bookmarked ? "관심 등록됨" : "관심 등록"}
    </button>
  );
}
