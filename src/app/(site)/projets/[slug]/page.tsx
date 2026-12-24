// src/app/projets/[slug]/page.tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getProjectBySlug, getProjects } from '@/lib/data-admin';
import type { Project } from '@/lib/data-types';
import { Github, ExternalLink, Calendar, CheckCircle, Wrench, BookOpen, Download, Monitor } from 'lucide-react';
import { SanitizedContent } from '@/components/ui/sanitized-content';
import { cn } from '@/lib/utils';
import { SITE_URL, projectJsonLd } from '@/lib/seo';

// ISR — projects change rarely; serve each slug from the cache and
// revalidate every 10 min. `generateStaticParams` returns [] during build
// (Firebase Admin is not available), so no page is prerendered; the first
// runtime request fills the cache, subsequent ones hit it.
export const revalidate = 600;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const project = await getProjectBySlug(params.slug);

  if (!project) {
    return { title: 'Projet introuvable', robots: { index: false, follow: false } };
  }

  const url = `${SITE_URL}/projets/${project.slug}`;
  const seoTitle = project.seoTitle?.trim() || project.title;
  const description = project.metaDescription?.trim() || project.description;
  const images = project.image?.src ? [{ url: project.image.src, alt: project.image.alt || project.title }] : undefined;

  return {
    title: seoTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description,
      url,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: seoTitle,
      description,
      images: images?.map((i) => i.url),
    },
  };
}

/**
 * Builds a safe href for the associated blog article. `blogArticleSlug` should be a
 * bare slug, but historical data sometimes holds a full URL or a leading-slash path.
 * Guard against producing malformed links like `/blog/https://.../projets/...`.
 */
function blogArticleHref(value: string): string {
  const trimmed = value.trim();
  // Full URL (internal or external): use it as-is.
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Absolute internal path already pointing somewhere: use as-is.
  if (trimmed.startsWith('/')) return trimmed;
  // Otherwise treat it as a bare blog slug.
  return `/blog/${trimmed}`;
}

const statusConfig = {
  'terminé': { icon: CheckCircle, label: 'Terminé', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  'en-cours': { icon: Wrench, label: 'En cours', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  'maintenance': { icon: Wrench, label: 'Maintenance', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
};

export default async function ProjectDetailPage({ params }: { params: { slug: string } }) {
  let project;

  try {
    console.log('🎯 ProjectDetailPage: Starting to load project:', params.slug);
    project = await getProjectBySlug(params.slug);
    console.log('🎯 ProjectDetailPage: Project loaded:', project ? 'SUCCESS' : 'NULL');

    if (project) {
      console.log('🎯 ProjectDetailPage: Project title:', project.title);
      console.log('🎯 ProjectDetailPage: Project status:', project.status);
      console.log('🎯 ProjectDetailPage: Project image:', JSON.stringify(project.image));
    }
  } catch (error) {
    console.error('🎯 ProjectDetailPage: Error loading project:', error);
    console.error('🎯 ProjectDetailPage: Error details:', {
      name: (error as Error).name,
      message: (error as Error).message,
      stack: (error as Error).stack,
    });
    notFound();
  }

  if (!project) {
    console.log('🎯 ProjectDetailPage: Project not found, calling notFound()');
    notFound();
  }

  // Sécurisation du statut (fallback si le statut DB n'est pas dans la config)
  // On utilise 'maintenance' comme fallback par défaut ou 'en-cours'
  const statusKey = project.status as keyof typeof statusConfig;
  const config = statusConfig[statusKey] || {
    icon: Wrench,
    label: project.status || 'Inconnu',
    className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
  };

  const StatusIcon = config.icon;
  // Sécurisation de l'image
  const imageSrc = project.image?.src;
  const imageAlt = project.image?.alt || project.title;

  return (
    <article className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd(project)) }}
      />
      <header className="mb-8">
        <h1 className="text-4xl font-headline font-extrabold tracking-tight lg:text-5xl mb-4">
          {project.title}
        </h1>
        <p className="text-xl text-muted-foreground">{project.description}</p>
      </header>

      {imageSrc && (
        <div className="relative w-full aspect-square max-w-sm mx-auto mb-8 rounded-lg overflow-hidden shadow-lg bg-muted">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            className="object-contain"
            data-ai-hint={project.image?.aiHint}
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="md:col-span-2">
          {/* Fallback chaine vide pour éviter le crash */}
          <SanitizedContent content={project.fullDescription || ''} />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Infos Projet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center gap-2">
                <StatusIcon className={cn("h-4 w-4", config.className.split(' ').find(c => c.startsWith('text-')))} />
                <Badge variant="secondary" className={config.className}>
                  {config.label}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{project.startDate}{project.endDate ? ` - ${project.endDate}` : ''}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Technologies</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {project.technologies?.map(tech => (
                <Badge key={tech} variant="outline">{tech}</Badge>
              )) || <span className="text-muted-foreground italic">Aucune techno listée</span>}
            </CardContent>
          </Card>

          {/* Download card — rendered only when at least one platform URL is set. */}
          {(project.downloadMacUrl || project.downloadWinUrl) && (
            <div data-reveal>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">Télécharger</CardTitle>
                    {project.downloadVersion && (
                      <Badge variant="outline">{project.downloadVersion}</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {project.downloadMacUrl && (
                    <Button asChild className="w-full btn-glow-mac">
                      <a href={project.downloadMacUrl}>
                        <Download className="mr-2 h-4 w-4" /> Pour Mac
                      </a>
                    </Button>
                  )}
                  {project.downloadWinUrl && (
                    <Button asChild variant="outline" className="w-full">
                      <a href={project.downloadWinUrl}>
                        <Monitor className="mr-2 h-4 w-4" /> Pour Windows
                      </a>
                    </Button>
                  )}
                  {project.installInstructions && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        Comment installer&nbsp;?
                      </summary>
                      {/* Line breaks in the stored text are preserved via whitespace-pre-line. */}
                      <div className="mt-2 whitespace-pre-line text-muted-foreground">
                        {project.installInstructions}
                      </div>
                    </details>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Gratuit, fonctionne hors ligne. Développeurs&nbsp;: <code>pip install indice</code>
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="space-y-3">
            {project.githubUrl && (
              <Button asChild className="w-full">
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                  <Github className="mr-2 h-4 w-4" /> Voir sur GitHub
                </a>
              </Button>
            )}
            {project.demoUrl && (
              <Button asChild variant="secondary" className="w-full">
                <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" /> Voir la démo
                </a>
              </Button>
            )}
            {project.blogArticleSlug && (
              <Button asChild variant="outline" className="w-full">
                <Link href={blogArticleHref(project.blogArticleSlug)}>
                  <BookOpen className="mr-2 h-4 w-4" /> Lire l'article associé
                </Link>
              </Button>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}

// Générer les pages statiques pour chaque projet
export async function generateStaticParams() {
  // Skip static generation during build - Firebase Admin is not available
  if (process.env.IS_BUILD) {
    console.log('Skipping static params generation for projects during build');
    return [];
  }

  try {
    const projects = await getProjects();
    return projects.map((project) => ({
      slug: project.slug,
    }));
  } catch (error) {
    console.error('Error generating static params for projects:', error);
    return [];
  }
}
