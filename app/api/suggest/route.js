import { NextResponse } from "next/server";
import { suggest } from "@/lib/goodreads";

// GET /api/suggest?q=atom
export async function GET(request) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return NextResponse.json({ suggestions: suggest(q) }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
