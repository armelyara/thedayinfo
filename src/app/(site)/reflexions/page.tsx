import type { Metadata } from 'next';
import { getPublications } from '@/lib/data-admin';
import { PublicationCard } from '@/components/reflexions/publication-card';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Réflexions',
  description: 'Essais et documents à télécharger de The Day Info.',
  alternates: { canonical: `${SITE_URL}/reflexions` },
};

export default async function ReflexionsPage() {
  const publications = await getPublications();

  return (
    <div className="container mx-auto max-w-screen-lg px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Réflexions</h1>
        <p className="mt-2 text-muted-foreground">
          Des analyses pour prendre du recul sur l'actualité.
        </p>
      </header>

      {publications.length === 0 ? (
        <p className="text-muted-foreground">Aucune publication pour le moment.</p>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {publications.map((p) => (
            <PublicationCard key={p.slug} publication={p} />
          ))}
        </div>
      )}
    </div>
  );
}
