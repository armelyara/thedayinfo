import { NextRequest, NextResponse } from 'next/server';
import { getPublicationBySlug } from '@/lib/data-admin';
import { readStoredPdf } from '@/lib/pdf/render-reflexion';
import { checkRateLimitFirestore } from '@/lib/rate-limit-firestore';
import { getClientIp } from '@/lib/client-ip';
import { verifyVisitorToken, VISITOR_COOKIE } from '@/lib/visitor-session';

export const dynamic = 'force-dynamic';

// Gated download. The PDF bytes are streamed through the server only when the
// request carries a valid, signed visitor cookie (issued after OTP). Pasting
// this URL in a browser without that cookie returns 401 - there is no public
// Storage link to share.
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const visitor = verifyVisitorToken(request.cookies.get(VISITOR_COOKIE)?.value);
    if (!visitor) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const ip = getClientIp(request);
    const rateLimit = await checkRateLimitFirestore(`download-file:${ip}`, 60, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Réessayez plus tard.' },
        { status: 429, headers: { 'Retry-After': rateLimit.retryAfter.toString() } }
      );
    }

    const publication = await getPublicationBySlug(params.slug);
    if (!publication || publication.status !== 'published' || !publication.pdfPath) {
      return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    }

    const buffer = await readStoredPdf(publication.pdfPath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${params.slug}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[file] Erreur:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
