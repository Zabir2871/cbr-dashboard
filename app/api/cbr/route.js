import { NextResponse } from "next/server";
import { fetchBook } from "@/lib/fetchBooks";
import { calculateCBR } from "@/lib/calculateCBR";

export const maxDuration = 30;

// GET /api/cbr?q=dune          best match
// GET /api/cbr?q=dune&id=OL1W  a specific result from that search
// GET /api/cbr?q=dune&id=gr-1  a specific book from the Goodreads dataset
//
// "rating" uses the Goodreads figures when there are any, because only they include reviews.
export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 200);
  if (q.length < 2) {
    return NextResponse.json({ error: "Type at least two characters of a title or author." }, { status: 400 });
  }

  try {
    const result = await fetchBook(q, params.get("id") ?? undefined);
    if (!result) {
      return NextResponse.json(
        { error: `No book matches “${q}”. Check the spelling, or add the author's name.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ ...result, rating: calculateCBR(result.book.goodreads ?? result.book) });
  } catch (e) {
    console.error("[CBR]", e);
    return NextResponse.json(
      { error: "Open Library and Google Books are not responding. Try again in a minute." },
      { status: e.status === 502 ? 502 : 500 }
    );
  }
}
