import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { getPublicationBySlug } from '@/lib/data-admin';
import { DownloadRequestForm } from '@/components/reflexions/download-request-form';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 300;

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

          <div className="mt-8 max-w-md">
            <h2 className="mb-3 text-lg font-semibold">Télécharger le PDF</h2>
            {publication.pdfUrl ? (
              <DownloadRequestForm slug={publication.slug} />
            ) : (
              <p className="text-sm text-muted-foreground">Le PDF est en cours de préparation.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
