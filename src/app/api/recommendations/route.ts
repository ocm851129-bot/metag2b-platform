import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getRecommendedBids } from "@/lib/recommendations";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bids = await getRecommendedBids(session.user.id, 8);
  return NextResponse.json(bids);
}
