'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import type { Article, Draft } from '@/lib/data-types';
import { updateItemAction } from './actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Save, Send, Clock } from 'lucide-react';
import { looksLikeHtmlContent } from '@/lib/content-utils';
import { ArticleFormFields } from '@/components/admin/article-form-fields';
import { Label } from '@/components/ui/label';
import { useState } from 'react';

const formSchema = z.object({
  title: z.string().min(10, {
    message: 'Le titre doit comporter au moins 10 caractères.',
  }),
  author: z.string().min(2, {
    message: "L'auteur doit comporter au moins 2 caractères.",
  }),
  category: z.string({
    required_error: 'Veuillez sélectionner une catégorie.',
  }),
  content: z.string().min(100, {
    message: 'Le contenu doit comporter au moins 100 caractères.',
  }),
  // Image is optional — HTML-mode articles embed their own visuals
  image: z.object({
    src: z.string().optional().default(''),
    alt: z.string().optional().default(''),
  }).optional().default({ src: '', alt: '' }),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  scheduledFor: z.date().optional().nullable(),
});

type EditArticleFormProps = {
  item: Article | Draft;
  isDraft: boolean;
};

export default function EditArticleForm({ item, isDraft }: EditArticleFormProps) {
  const { toast } = useToast();
  const router = useRouter();

  // "Editing an already-published article" covers either a plain Article or a
  // Draft that was spawned from one (originalArticleSlug is set). Only in that
  // case does the author get to choose whether this re-publication notifies
  // subscribers — a brand new draft is always a new article and always emails.
  const isEditingExistingArticle =
    !isDraft || !!(item as Draft).originalArticleSlug;
  // Unticked by default. Pre-filled from the draft when a previously-scheduled
  // re-publication captured a choice.
  const [notifySubscribers, setNotifySubscribers] = useState<boolean>(
    isDraft ? (item as Draft).notifySubscribers === true : false,
  );

  // Initialize htmlMode: check localStorage first, then auto-detect from content
  const [htmlMode, setHtmlMode] = useState(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('article_html_mode') === 'true') return true;
    return looksLikeHtmlContent(item.content || '');
  });

  const toggleHtmlMode = () => {
    setHtmlMode((v) => {
      const next = !v;
      localStorage.setItem('article_html_mode', String(next));
      return next;
    });
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: item.title,
      author: item.author,
      category: item.category,
      content: item.content,
      image: {
        src: item.image?.src || '',
        alt: item.image?.alt || '',
      },
      seoTitle: item.seoTitle || '',
      metaDescription: item.metaDescription || '',
      scheduledFor: item.scheduledFor ? new Date(item.scheduledFor) : null,
    },
  });

  const scheduledDate = form.watch('scheduledFor');
  const { isSubmitting } = form.formState;

  async function handleAction(actionType: 'draft' | 'publish' | 'schedule') {
    const isValid = await form.trigger();
    if (!isValid) {
      toast({
        variant: 'destructive',
        title: 'Champs invalides',
        description: 'Veuillez corriger les erreurs avant de continuer.',
      });
      return;
    }

    const values = form.getValues();
    const idOrSlug = isDraft ? (item as Draft).id : (item as Article).slug;
    const originalArticleSlug = isDraft ? (item as Draft).originalArticleSlug : (item as Article).slug;


    try {
      const submissionValues = {
        ...values,
        scheduledFor: values.scheduledFor ? values.scheduledFor.toISOString() : undefined,
      };

      const result = await updateItemAction(
        idOrSlug,
        submissionValues,
        actionType,
        isDraft,
        originalArticleSlug,
        // Only meaningful when editing an existing article; otherwise ignored
        // server-side (the create path always emails).
        isEditingExistingArticle ? notifySubscribers : undefined,
      );

      let successMessage = '';
      let redirectUrl = '/admin';

      if (result.status === 'draft') {
        successMessage = 'Brouillon mis à jour !';
        redirectUrl = '/admin/drafts';
      } else if (result.status === 'scheduled') {
        successMessage = 'Article programmé avec succès !';
        redirectUrl = '/admin/drafts';
      } else if (result.status === 'published') {
        successMessage = 'Article mis à jour et publié !';
        redirectUrl = `/blog/${(result as Article).slug}`;
      }

      toast({
        title: 'Succès !',
        description: successMessage,
      });
      router.push(redirectUrl);
    } catch (error) {
      console.error("Update failed:", error);
      toast({
        variant: 'destructive',
        title: 'Oh oh ! Quelque chose s\'est mal passé.',
        description: error instanceof Error ? error.message : 'Un problème est survenu avec votre demande.',
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-8">
        <ArticleFormFields
          form={form}
          htmlMode={htmlMode}
          toggleHtmlMode={toggleHtmlMode}
          contentPlaceholder="Modifiez le contenu de votre article..."
          scheduleDescription="Si une date est définie, l'article sera sauvegardé comme brouillon programmé."
        />

        {/* Opt-in to notify: only for re-publications of an existing article. */}
        {isEditingExistingArticle && (
          <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-muted/30 p-3">
            <input
              id="notify-subscribers"
              type="checkbox"
              checked={notifySubscribers}
              onChange={(e) => setNotifySubscribers(e.target.checked)}
              disabled={isSubmitting}
              className="mt-1 h-4 w-4 shrink-0"
            />
            <Label htmlFor="notify-subscribers" className="text-sm font-normal leading-snug text-foreground">
              Prévenir les abonnés
              <span className="block text-xs text-muted-foreground">
                Envoie un email aux abonnés opt-in lors de cette re-publication. Si c&apos;est une programmation,
                le choix est appliqué à l&apos;heure programmée.
              </span>
            </Label>
          </div>
        )}

        <div className="flex gap-4 items-center">
          <Button variant="outline" onClick={() => handleAction('draft')} disabled={isSubmitting}>
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? 'Sauvegarde...' : 'Sauvegarder en brouillon'}
          </Button>

          {scheduledDate ? (
            <Button onClick={() => handleAction('schedule')} className="bg-blue-600 hover:bg-blue-700" disabled={isSubmitting}>
              <Clock className="h-4 w-4 mr-2" />
              {isSubmitting ? 'Mise à jour...' : 'Mettre à jour la programmation'}
            </Button>
          ) : (
            <>
              {/* Le bouton principal : Met à jour si publié, Publie si brouillon */}
              <Button onClick={() => handleAction('publish')} disabled={isSubmitting}>
                <Send className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Publication...' : (isDraft ? "Publier Maintenant" : "Mettre à jour et Publier")}
              </Button>
            </>
          )}

          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
            Annuler
          </Button>
        </div>
      </form>
    </Form>
  );
}