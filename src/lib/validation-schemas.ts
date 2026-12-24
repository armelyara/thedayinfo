/**
 * Centralized Zod validation schemas for API routes
 *
 * This file contains all validation schemas used across the application
 * to ensure consistent input validation and type safety.
 */

import { z } from 'zod';

// ============================================================================
// Authentication Schemas
// ============================================================================

export const LoginSchema = z.object({
  idToken: z
    .string()
    .min(100, 'Token invalide - trop court')
    .max(5000, 'Token invalide - trop long'),
});

// ============================================================================
// Subscriber Schemas
// ============================================================================

// Current privacy-policy version accepted at signup (proof of consent).
export const POLICY_VERSION = '2026-11-23';

export const SubscriberSchema = z.object({
  email: z
    .string()
    .email('Adresse email invalide')
    .toLowerCase()
    .trim(),
  name: z
    .string()
    .min(1, 'Le nom est requis')
    .max(100, 'Le nom est trop long')
    .trim()
    .optional(),
  // RGPD: explicit consent and minimum-age confirmation are mandatory to subscribe.
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Vous devez accepter la politique de confidentialité.' }),
  }),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Vous devez confirmer avoir au moins 15 ans.' }),
  }),
  // Strict opt-in to receive newsletter emails. Default false everywhere:
  // the box is unticked by default on every form that collects an email.
  newsletterOptIn: z.boolean().optional(),
  preferences: z
    .object({
      categories: z.array(z.string()).optional(),
      frequency: z.enum(['immediate', 'daily', 'weekly']).optional(),
    })
    .optional(),
});

// ============================================================================
// Publication download - OTP flow Schemas
// ============================================================================

// Step 1: request a one-time code. Email + mandatory RGPD consents only
// (no name is collected).
export const RequestCodeSchema = z.object({
  email: z.string().email('Adresse email invalide').toLowerCase().trim(),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Vous devez accepter la politique de confidentialité.' }),
  }),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Vous devez confirmer avoir au moins 15 ans.' }),
  }),
});

// Step 2: verify the 6-digit code emailed to the reader. The subscriber is
// always created/updated on success (verified email = subscriber). The
// optional `newsletterOptIn` controls only whether that subscriber will
// receive newsletter emails.
export const VerifyCodeSchema = z.object({
  email: z.string().email('Adresse email invalide').toLowerCase().trim(),
  code: z.string().regex(/^\d{6}$/, 'Code à 6 chiffres invalide'),
  newsletterOptIn: z.boolean().optional(),
});

// ============================================================================
// Comment Schemas
// ============================================================================

export const CommentSchema = z.object({
  id: z.number(),
  author: z
    .string()
    .min(1, 'Le nom est requis')
    .max(100, 'Le nom est trop long')
    .trim(),
  text: z
    .string()
    .min(1, 'Le commentaire ne peut pas être vide')
    .max(1000, 'Le commentaire est trop long (max 1000 caractères)')
    .trim(),
  avatar: z.string().refine(
    val => val === '' || val.startsWith('https://'),
    { message: 'Avatar doit être une URL HTTPS valide ou vide' }
  ),
  email: z.string().email('Email invalide').toLowerCase().trim(),
  parentId: z.number().nullable().optional(),
  likes: z.number().optional(),
});

// ============================================================================
// Draft/Article Schemas
// ============================================================================

export const ArticleImageSchema = z.object({
  src: z.string().url('URL d\'image invalide').refine(
    val => val.startsWith('https://'),
    { message: 'L\'URL de l\'image doit utiliser le protocole HTTPS' }
  ),
  alt: z.string().min(1, 'Le texte alternatif est requis'),
  aiHint: z.string().optional(),
});

export const DraftSchema = z.object({
  title: z
    .string()
    .min(1, 'Le titre est requis')
    .max(200, 'Le titre est trop long')
    .trim(),
  author: z
    .string()
    .min(1, 'L\'auteur est requis')
    .max(100, 'Le nom de l\'auteur est trop long')
    .trim(),
  category: z
    .string()
    .min(1, 'La catégorie est requise')
    .trim(),
  content: z
    .string()
    .min(1, 'Le contenu est requis'),
  image: ArticleImageSchema,
  seoTitle: z.string().max(70, 'Titre SEO trop long').optional(),
  metaDescription: z.string().max(200, 'Méta-description trop longue').optional(),
  scheduledFor: z
    .string()
    .datetime('Date de publication invalide')
    .optional()
    .nullable(),
  // Author's per-save choice on re-publication of an existing article:
  // whether to send the newsletter to opted-in subscribers.
  notifySubscribers: z.boolean().optional(),
});

// ============================================================================
// Helper function to validate and return errors
// ============================================================================

export function validateSchema<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
  try {
    const validated = schema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
      };
    }
    return { success: false, errors: ['Validation échouée'] };
  }
}

// ============================================================================
// Project Schemas
// ============================================================================

// Server-side schema — technologies arrive as an array (already split from the
// admin form's comma-separated input before reaching Server Actions / APIs).
export const ProjectSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  fullDescription: z.string(),
  image: z.object({
    src: z.string(),
    alt: z.string(),
  }),
  technologies: z.array(z.string()),
  status: z.enum(['en-cours', 'terminé', 'maintenance']),
  startDate: z.string(),
  endDate: z.string().optional(),
  githubUrl: z.string().optional(),
  demoUrl: z.string().optional(),
  blogArticleSlug: z.string().optional(),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  // Optional desktop download links — https only when set; empty string is tolerated for form round-trips.
  downloadMacUrl: z.string().url().startsWith('https://').optional().or(z.literal('')),
  downloadWinUrl: z.string().url().startsWith('https://').optional().or(z.literal('')),
  downloadVersion: z.string().optional(),
  // Free-form installation instructions shown on the project page under a
  // native <details> element. Line breaks are preserved via CSS whitespace-pre-line.
  installInstructions: z.string().optional(),
});

// Shared schema for the admin create/edit project forms. Differs from the
// server schema on two points: (1) `technologies` arrives as a comma-separated
// string from a text input, split to an array in onSubmit before calling the
// Server Action; (2) stricter min lengths help authors write usable copy.
export const ProjectFormSchema = ProjectSchema.extend({
  title: z.string().min(5, { message: 'Le titre doit comporter au moins 5 caractères.' }),
  description: z.string().min(20, { message: 'La description courte doit comporter au moins 20 caractères.' }),
  fullDescription: z.string().min(100, { message: 'La description complète doit comporter au moins 100 caractères.' }),
  image: z.object({
    src: z.string().min(1, "L'image est requise."),
    alt: z.string().min(1, "La description de l'image est requise."),
  }),
  technologies: z.string().min(1, 'Veuillez indiquer au moins une technologie.'),
  startDate: z.string().min(1, 'La date de début est requise.'),
  githubUrl: z.string().url({ message: 'Veuillez entrer une URL valide.' }).optional().or(z.literal('')),
  demoUrl: z.string().url({ message: 'Veuillez entrer une URL valide.' }).optional().or(z.literal('')),
  downloadMacUrl: z.string().url({ message: 'URL invalide.' }).startsWith('https://', { message: 'Doit être une URL HTTPS.' }).optional().or(z.literal('')),
  downloadWinUrl: z.string().url({ message: 'URL invalide.' }).startsWith('https://', { message: 'Doit être une URL HTTPS.' }).optional().or(z.literal('')),
});
