// src/app/admin/create-project/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { saveProject } from '@/lib/data-admin';
import { ProjectSchema } from '@/lib/validation-schemas';
import type { Project } from '@/lib/data-types';

type ProjectData = Omit<Project, 'slug' | 'createdAt' | 'updatedAt'>;

export async function saveProjectAction(data: ProjectData): Promise<Project> {
  const validatedData = ProjectSchema.parse(data);
  try {
    const savedProject = await saveProject(validatedData);
    revalidatePath('/projets');
    revalidatePath('/');
    revalidatePath('/admin/projects');
    return savedProject;
  } catch (error) {
    console.error('Error saving project:', error);
    throw new Error('Erreur serveur lors de la sauvegarde du projet.');
  }
}