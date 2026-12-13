import { NextResponse } from "next/server";
import { getGlobalBureauStats } from "@/lib/bureau";

export async function GET() {
  const stats = await getGlobalBureauStats();
  return NextResponse.json(stats, {
    headers: {
      "Cache-Control": "public, s-maxage=3, stale-while-revalidate=6",
    },
  });
}
