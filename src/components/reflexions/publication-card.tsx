import Link from 'next/link';
import Image from 'next/image';
import type { Publication } from '@/lib/data-types';

export function PublicationCard({ publication }: { publication: Publication }) {
  return (
    <Link
      href={`/reflexions/${publication.slug}`}
      className="group block overflow-hidden rounded-xl border border-border/60 bg-card transition-all hover:border-primary/50 hover:shadow-lg"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {publication.coverImage?.src ? (
          <Image
            src={publication.coverImage.src}
            alt={publication.coverImage.alt || publication.title}
            fill
            sizes="(max-width: 768px) 50vw, 300px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : null}
      </div>
      <div className="p-4">
        <h3 className="font-semibold leading-tight group-hover:text-primary">{publication.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{publication.author}</p>
      </div>
    </Link>
  );
}
