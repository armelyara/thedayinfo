import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import Image from 'next/image';
import { Download } from 'lucide-react';
import { getPublicationBySlug } from '@/lib/data-admin';
import { DownloadRequestForm } from '@/components/reflexions/download-request-form';
import { verifyVisitorToken, VISITOR_COOKIE } from '@/lib/visitor-session';
import { REFLEXION_LICENSE, copyrightYear } from '@/lib/license';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);
  if (!publication || publication.status !== 'published') {
    return { title: 'Publication introuvable', robots: { index: false, follow: false } };
  }
  const url = `${SITE_URL}/reflexions/${publication.slug}`;
  const images = publication.coverImage?.src
    ? [{ url: publication.coverImage.src, alt: publication.coverImage.alt || publication.title }]
    : undefined;
  return {
    title: publication.title,
    description: publication.description,
    alternates: { canonical: url },
    openGraph: { type: 'book', title: publication.title, description: publication.description, url, images },
  };
}

export default async function PublicationPage({ params }: PageProps) {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);

  if (!publication || publication.status !== 'published') {
    notFound();
  }

  // A returning reader who already verified their email carries a signed cookie;
  // show them a direct download button instead of the OTP form.
  const cookieStore = await cookies();
  const authorized = verifyVisitorToken(cookieStore.get(VISITOR_COOKIE)?.value) !== null;

  return (
    <div className="container mx-auto max-w-screen-lg px-4 py-10">
      <div className="grid gap-8 md:grid-cols-[300px_1fr] md:gap-12">
        <div className="mx-auto w-full max-w-[300px]">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-border/60 bg-muted shadow-sm">
            {publication.coverImage?.src ? (
              <Image
                src={publication.coverImage.src}
                alt={publication.coverImage.alt || publication.title}
                fill
                sizes="300px"
                className="object-cover"
                priority
              />
            ) : null}
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-bold leading-tight">{publication.title}</h1>
          <p className="mt-2 text-muted-foreground">Par {publication.author}</p>
          <div className="mt-6 whitespace-pre-line leading-relaxed">{publication.description}</div>

          <p className="mt-4 text-xs text-muted-foreground">
            © {copyrightYear(publication.publishedAt)} {publication.author} · Sous licence{' '}
            <a
              href={REFLEXION_LICENSE.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-primary"
            >
              {REFLEXION_LICENSE.code}
            </a>
          </p>

          <div className="mt-8 max-w-md">
            <h2 className="mb-3 text-lg font-semibold">Télécharger le PDF</h2>
            {publication.pdfPath ? (
              authorized ? (
                <a
                  href={`/api/reflexions/${publication.slug}/file`}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <Download className="h-4 w-4" />
                  Télécharger le PDF
                </a>
              ) : (
                <DownloadRequestForm slug={publication.slug} />
              )
            ) : (
              <p className="text-sm text-muted-foreground">Le PDF est en cours de préparation.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
