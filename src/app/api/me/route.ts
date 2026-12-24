// src/app/api/me/route.ts
// Returns the verified visitor email read from the httpOnly VISITOR_COOKIE.
// Called from the client-side comment form to know whether to show the
// textarea or the "verify your email" alert. A standalone endpoint is needed
// because:
//   - the httpOnly cookie is unreadable from JS;
//   - reading cookies inside the ISR'd article page would force it dynamic,
//     undoing the ISR revalidate configured in that page.
// The payload is intentionally minimal (just the email) — no PII amplification.

import { NextRequest, NextResponse } from 'next/server';
import { verifyVisitorToken, VISITOR_COOKIE } from '@/lib/visitor-session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.cookies.get(VISITOR_COOKIE)?.value;
  const payload = verifyVisitorToken(token);
  return NextResponse.json(
    { email: payload?.email ?? null },
    // Explicitly disable caching — per-visitor by cookie.
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
