import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { getPublicationBySlug } from '@/lib/data-admin';
import { createDownloadCode } from '@/lib/data/download-codes';
import { checkRateLimitFirestore } from '@/lib/rate-limit-firestore';
import { RequestCodeSchema, validateSchema } from '@/lib/validation-schemas';
import { getClientIp } from '@/lib/client-ip';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimitFirestore(`otp-request:${ip}`, 5, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de demandes. Réessayez plus tard.' },
        { status: 429, headers: { 'Retry-After': rateLimit.retryAfter.toString() } }
      );
    }

    const body = await request.json();
    const validation = validateSchema(RequestCodeSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Validation échouée' }, { status: 400 });
    }

    const publication = await getPublicationBySlug(params.slug);
    if (!publication || publication.status !== 'published' || !publication.pdfPath) {
      return NextResponse.json({ error: 'Publication introuvable' }, { status: 404 });
    }

    if (!process.env.RESEND_API_KEY) {
      console.error('[request-code] RESEND_API_KEY manquante');
      return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
    }

    const { email } = validation.data;
    const code = await createDownloadCode(email, params.slug);

    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: 'The Day Info <armelyara@thedayinfo.com>',
      to: email,
      subject: `Votre code de téléchargement : ${publication.title}`,
      html: buildCodeEmail(publication.title, publication.coverImage?.src, code),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[request-code] Erreur:', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Verification-code email: a white header mirroring the site (logo + wordmark,
// clickable to the site), the cover thumbnail, "Votre code pour <titre>", the
// code in an accented box, and a minimal brand footer.
function buildCodeEmail(title: string, coverSrc: string | undefined, code: string): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://thedayinfo.com';
  const logo = `${site}/logo.png`;
  const cover = coverSrc && coverSrc.startsWith('https://')
    ? `<td style="width:104px;vertical-align:top;padding-right:18px;"><img src="${coverSrc}" alt="" width="104" style="display:block;width:104px;height:auto;border-radius:6px;border:1px solid #eeeeee;"></td>`
    : '';
  return `
  <div style="background:#f4f5f7;padding:28px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6e8eb;">
      <a href="${site}" style="text-decoration:none;display:block;">
        <div style="padding:18px 24px;border-bottom:1px solid #f0f0f0;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="vertical-align:middle;padding-right:10px;">
              <img src="${logo}" alt="The Day Info" height="36" style="display:block;height:36px;width:auto;">
            </td>
            <td style="vertical-align:middle;">
              <span style="color:#1a2b44;font-size:18px;font-weight:bold;">The Day Info</span>
            </td>
          </tr></table>
        </div>
      </a>
      <div style="padding:24px;color:#1a1a1a;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;"><tr>
          ${cover}
          <td style="vertical-align:top;">
            <p style="margin:0 0 4px;font-size:13px;color:#667085;">Votre code pour</p>
            <p style="margin:0;font-size:16px;font-weight:bold;line-height:1.3;color:#1a2b44;">${escapeHtml(title)}</p>
          </td>
        </tr></table>
        <div style="margin:24px 0 10px;text-align:center;">
          <div style="display:inline-block;background:#faf3ea;border:1px solid #E78D38;border-radius:10px;padding:14px 30px;font-size:30px;font-weight:bold;letter-spacing:8px;color:#0f1b2d;">${code}</div>
        </div>
        <p style="margin:0;font-size:13px;color:#667085;text-align:center;">Entrez ce code sur la page pour télécharger. Il expire dans 10 minutes.</p>
      </div>
      <div style="padding:16px 24px;border-top:1px solid #eeeeee;font-size:12px;color:#98a2b3;text-align:center;">
        <a href="${site}" style="color:#98a2b3;text-decoration:none;">The Day Info</a> &middot; armelyara@thedayinfo.com
      </div>
    </div>
  </div>`;
}
