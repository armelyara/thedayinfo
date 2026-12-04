import { createHmac, timingSafeEqual } from 'crypto';

// Signed, httpOnly cookie proving a visitor has verified their email via OTP.
// It is NOT a Firebase account, just a lightweight server-signed token so a
// returning reader can download again without re-entering their email.

export const VISITOR_COOKIE = 'rdl_session';
export const VISITOR_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

type VisitorPayload = { email: string; exp: number };

function secret(): string {
  const s = process.env.DOWNLOAD_SESSION_SECRET;
  if (!s) throw new Error('DOWNLOAD_SESSION_SECRET non configuré');
  return s;
}

function sign(data: string): string {
  return createHmac('sha256', secret()).update(data).digest('base64url');
}

export function signVisitorToken(email: string): string {
  const payload: VisitorPayload = {
    email: email.toLowerCase(),
    exp: Date.now() + VISITOR_MAX_AGE_SECONDS * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyVisitorToken(token: string | undefined | null): { email: string } | null {
  if (!token) return null;
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = sign(body);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as VisitorPayload;
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    if (typeof payload.email !== 'string') return null;
    return { email: payload.email };
  } catch {
    return null;
  }
}
