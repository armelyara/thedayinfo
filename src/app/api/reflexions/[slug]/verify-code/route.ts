import { NextRequest, NextResponse } from 'next/server';
import { getPublicationBySlug, addSubscriber } from '@/lib/data-admin';
import { verifyDownloadCode } from '@/lib/data/download-codes';
import { checkRateLimitFirestore } from '@/lib/rate-limit-firestore';
import { VerifyCodeSchema, validateSchema } from '@/lib/validation-schemas';
import { getClientIp } from '@/lib/client-ip';
import { signVisitorToken, VISITOR_COOKIE, VISITOR_MAX_AGE_SECONDS } from '@/lib/visitor-session';

export const dynamic = 'force-dynamic';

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

    const publication = await getPublicationBySlug(params.slug);
    if (!publication || publication.status !== 'published' || !publication.pdfPath) {
      return NextResponse.json({ error: 'Publication introuvable' }, { status: 404 });
    }

    const { email, code } = validation.data;
    const ok = await verifyDownloadCode(email, params.slug, code);
    if (!ok) {
      return NextResponse.json({ error: 'Code invalide ou expiré' }, { status: 400 });
    }

    // Register the verified reader once; ignore the "already subscribed" case
    // so the subscriber list never accumulates duplicates on repeat downloads.
    try {
      await addSubscriber(email, undefined, {
        frequency: 'immediate',
        categories: ['reflexions'],
      });
    } catch (error) {
      if (!(error instanceof Error && error.message.includes('déjà abonnée'))) {
        throw error;
      }
    }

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
