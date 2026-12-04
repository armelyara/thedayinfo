import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Deprecated. The email-link download was replaced by the OTP flow
// (request-code -> verify-code -> file), which keeps the PDF private. This
// endpoint intentionally returns 410 Gone and sends no link.
export async function POST() {
  return NextResponse.json({ error: 'Non disponible' }, { status: 410 });
}
