'use server';

import { z } from 'zod';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { savePublication, updatePublicationPdf, getPublicationBySlug } from '@/lib/data-admin';
import { buildPrintHtml, generateAndStorePdf } from '@/lib/pdf/render-reflexion';
import type { Publication } from '@/lib/data-types';

const publicationSchema = z.object({
  slug: z.string().optional(),
  title: z.string().min(3, 'Le titre est requis.'),
  author: z.string().min(1, "L'auteur est requis."),
  description: z.string().min(10, 'Le résumé est trop court.'),
  content: z.string().min(20, 'Le contenu est trop court.'),
  coverImage: z.object({
    src: z.string().min(1, 'La couverture est requise.'),
    alt: z.string().min(1, "La description de l'image est requise."),
  }),
  pdfUrl: z.string().url().optional().or(z.literal('')),
  fileSize: z.number().optional(),
  status: z.enum(['published', 'draft']),
});

type SaveResult = {
  publication: Publication;
  pdfGenerated: boolean;
  warning?: string;
};

export async function savePublicationAction(data: unknown): Promise<SaveResult> {
  const session = (await cookies()).get('session')?.value;
  const admin = await requireAdmin(session);
  if (!admin) {
    throw new Error('Non autorisé');
  }

  const parsed = publicationSchema.parse(data);
  const manualPdf = Boolean(parsed.pdfUrl && parsed.pdfUrl.length > 0);

  const publication = await savePublication({
    slug: parsed.slug,
    title: parsed.title,
    author: parsed.author,
    description: parsed.description,
    content: parsed.content,
    coverImage: parsed.coverImage,
    pdfUrl: manualPdf ? parsed.pdfUrl : '',
    fileSize: parsed.fileSize,
    status: parsed.status,
  });

  let pdfGenerated = manualPdf;
  let warning: string | undefined;

  // Auto-generate the PDF from the content unless a manual PDF was provided.
  // A failure never blocks the save: the fiche exists and a PDF can be added later.
  if (!manualPdf) {
    try {
      const html = await buildPrintHtml(publication);
      const { url, size } = await generateAndStorePdf(publication.slug, html);
      await updatePublicationPdf(publication.slug, url, size);
      publication.pdfUrl = url;
      publication.fileSize = size;
      pdfGenerated = true;
    } catch (error) {
      console.error('[savePublicationAction] PDF generation failed:', error);
      warning = "Fiche enregistrée, mais le PDF n'a pas pu être généré. Réessayez, ou déposez un PDF manuellement.";
    }
  }

  revalidatePath('/reflexions');
  revalidatePath('/admin/reflexions');
  return { publication, pdfGenerated, warning };
}

export async function getReflexion(slug: string): Promise<Publication | null> {
  const session = (await cookies()).get('session')?.value;
  const admin = await requireAdmin(session);
  if (!admin) {
    throw new Error('Non autorisé');
  }
  return getPublicationBySlug(slug);
}
