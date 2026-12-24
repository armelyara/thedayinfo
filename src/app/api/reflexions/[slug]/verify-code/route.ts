import { NextRequest, NextResponse } from 'next/server';
import { getPublicationBySlug, addSubscriber } from '@/lib/data-admin';
import { verifyDownloadCode } from '@/lib/data/download-codes';
import { checkRateLimitFirestore } from '@/lib/rate-limit-firestore';
import { VerifyCodeSchema, validateSchema } from '@/lib/validation-schemas';
import { getClientIp } from '@/lib/client-ip';
import { signVisitorToken, VISITOR_COOKIE, VISITOR_MAX_AGE_SECONDS } from '@/lib/visitor-session';

export const dynamic = 'force-dynamic';

// Sentinel slug used by the newsletter modal and the comment form — see the
// matching constant in /api/reflexions/[slug]/request-code/route.ts.
const SUBSCRIBE_SLUG = '_subscribe';

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimitFirestore(`otp-verify:${ip}`, 10, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessayez plus tard.' },
        { status: 429, headers: { 'Retry-After': rateLimit.retryAfter.toString() } }
      );
    }

    const body = await request.json();
    const validation = validateSchema(VerifyCodeSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Validation échouée' }, { status: 400 });
    }

    const isSubscribeFlow = params.slug === SUBSCRIBE_SLUG;
    if (!isSubscribeFlow) {
      const publication = await getPublicationBySlug(params.slug);
      if (!publication || publication.status !== 'published' || !publication.pdfPath) {
        return NextResponse.json({ error: 'Publication introuvable' }, { status: 404 });
      }
    }

    const { email, code, newsletterOptIn } = validation.data;
    const ok = await verifyDownloadCode(email, params.slug, code);
    if (!ok) {
      return NextResponse.json({ error: 'Code invalide ou expiré' }, { status: 400 });
    }

    // Any verified email becomes an active subscriber (so they can comment and
    // download future PDFs with the signed cookie below). `addSubscriber` is
    // idempotent: an existing record is updated in place with the new
    // `newsletterOptIn` choice — no duplicate rows, no error thrown.
    await addSubscriber(
      email,
      undefined,
      isSubscribeFlow ? undefined : { frequency: 'immediate', categories: ['reflexions'] },
      newsletterOptIn === true,
    );

    const res = NextResponse.json({ success: true });
    res.cookies.set(VISITOR_COOKIE, signVisitorToken(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: VISITOR_MAX_AGE_SECONDS,
    });
    return res;
  } catch (error) {
    console.error('[verify-code] Erreur:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
