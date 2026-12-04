import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { getPublicationBySlug, addSubscriber } from '@/lib/data-admin';
import { checkRateLimitFirestore } from '@/lib/rate-limit-firestore';
import { DownloadRequestSchema, validateSchema } from '@/lib/validation-schemas';
import { getClientIp } from '@/lib/client-ip';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimitFirestore(`download:${ip}`, 5, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de demandes. Réessayez plus tard.' },
        { status: 429, headers: { 'Retry-After': rateLimit.retryAfter.toString() } }
      );
    }

    const body = await request.json();
    const validation = validateSchema(DownloadRequestSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Validation échouée' }, { status: 400 });
    }

    const publication = await getPublicationBySlug(params.slug);
    if (!publication || publication.status !== 'published' || !publication.pdfUrl) {
      return NextResponse.json({ error: 'Publication introuvable' }, { status: 404 });
    }

    const { email, name } = validation.data;

    // Register the reader as a subscriber; ignore the "already subscribed" case
    // so returning readers still receive their download link.
    try {
      await addSubscriber(email, name, {
        frequency: 'immediate',
        categories: ['reflexions'],
      });
    } catch (error) {
      if (!(error instanceof Error && error.message.includes('déjà abonnée'))) {
        throw error;
      }
    }

    if (!process.env.RESEND_API_KEY) {
      console.error('[download] RESEND_API_KEY manquante, email non envoyé');
      return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: 'The Day Info <armelyara@thedayinfo.com>',
      to: email,
      subject: `Votre document : ${publication.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #222;">
          <h1 style="font-size: 20px;">${escapeHtml(publication.title)}</h1>
          <p>Merci de votre intérêt. Vous pouvez télécharger le document ci-dessous :</p>
          <p style="margin: 24px 0;">
            <a href="${publication.pdfUrl}" style="background: #E78D38; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block;">
              Télécharger le PDF
            </a>
          </p>
          <p style="color: #888; font-size: 12px;">The Day Info — armelyara@thedayinfo.com</p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[download] Erreur:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
