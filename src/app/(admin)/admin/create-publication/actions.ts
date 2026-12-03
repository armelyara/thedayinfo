'use server';

import { z } from 'zod';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { savePublication } from '@/lib/data-admin';
import type { Publication } from '@/lib/data-types';

const publicationSchema = z.object({
  title: z.string().min(3, 'Le titre est requis.'),
  author: z.string().min(1, "L'auteur est requis."),
  description: z.string().min(10, 'La description est trop courte.'),
  coverImage: z.object({
    src: z.string().min(1, 'La couverture est requise.'),
    alt: z.string().min(1, "La description de l'image est requise."),
  }),
  pdfUrl: z.string().url('Le PDF est requis.'),
  fileSize: z.number().optional(),
  status: z.enum(['published', 'draft']),
});

export async function savePublicationAction(data: unknown): Promise<Publication> {
  const session = (await cookies()).get('session')?.value;
  const admin = await requireAdmin(session);
  if (!admin) {
    throw new Error('Non autorisé');
  }

  const parsed = publicationSchema.parse(data);
  const publication = await savePublication(parsed);

  revalidatePath('/reflexions');
  revalidatePath('/admin/reflexions');
  return publication;
}
