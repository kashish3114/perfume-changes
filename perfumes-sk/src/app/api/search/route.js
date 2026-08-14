import { NextResponse } from 'next/server';
import { searchPerfumes } from '@/lib/sanity';

export async function GET(req) {
  const q = req.nextUrl.searchParams.get('q')?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  const results = await searchPerfumes(q);
  return NextResponse.json(results);
}
