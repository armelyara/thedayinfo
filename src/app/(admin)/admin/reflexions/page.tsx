import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, PlusCircle, ExternalLink, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAdminPublications } from '@/lib/data-admin';

export const dynamic = 'force-dynamic';

export default async function AdminReflexionsPage() {
  const publications = await getAdminPublications();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Link href="/admin" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Tableau de bord
      </Link>

      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Réflexions</h1>
        <Link href="/admin/create-article">
          <Button className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            Nouvelle Réflexion
          </Button>
        </Link>
      </div>

      {publications.length === 0 ? (
        <p className="text-muted-foreground">Aucune publication pour le moment.</p>
      ) : (
        <ul className="space-y-3">
          {publications.map((p) => (
            <li key={p.slug} className="flex items-center gap-4 rounded-lg border border-border/60 p-3">
              <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded bg-muted">
                {p.coverImage?.src ? (
                  <Image src={p.coverImage.src} alt={p.coverImage.alt || p.title} fill sizes="48px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  {p.status === 'published' ? 'Publié' : 'Brouillon'} · {p.author}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={`/admin/create-article?reflexion=${p.slug}`}
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  <Pencil className="h-3.5 w-3.5" /> Modifier
                </Link>
                <Link
                  href={`/reflexions/${p.slug}`}
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                  target="_blank"
                >
                  Voir <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
