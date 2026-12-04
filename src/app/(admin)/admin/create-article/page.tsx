
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { looksLikeHtmlContent } from '@/lib/content-utils';
import { ArticleFormFields } from '@/components/admin/article-form-fields';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { Save, Send, Clock, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useAutoSave } from '@/hooks/use-auto-save';
import { SaveStatus } from '@/components/admin/save-status';
import { saveDraftActionServer, saveArticleAction } from './action';
import { savePublicationAction, getReflexion } from '../create-publication/actions';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import type { Draft, Article } from '@/lib/data-types';

const formSchema = z.object({
  title: z.string().min(10, { message: 'Le titre doit comporter au moins 10 caractères.' }),
  author: z.string().min(2, { message: "L'auteur doit comporter au moins 2 caractères." }),
  category: z.string({ required_error: 'Veuillez sélectionner une catégorie.' }),
  content: z.string().min(100, { message: 'Le contenu doit comporter au moins 100 caractères.' }),
  // Image is optional — HTML-mode articles embed their own visuals
  image: z.object({
    src: z.string().optional().default(''),
    alt: z.string().optional().default(''),
  }).optional().default({ src: '', alt: '' }),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  scheduledFor: z.date().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function CreateArticlePage() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [lastSaved, setLastSaved] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(true);
  const [currentDraftId, setCurrentDraftId] = useState<string>();
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [editingReflexionSlug, setEditingReflexionSlug] = useState<string>();
  const [htmlMode, setHtmlMode] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('article_html_mode') === 'true'
  );

  const toggleHtmlMode = () => {
    setHtmlMode((v) => {
      const next = !v;
      localStorage.setItem('article_html_mode', String(next));
      return next;
    });
  };
  // Synchronous mirror of currentDraftId — React state updates are async, so two
  // saves fired before the first response returns would both see id=undefined
  // and create duplicate drafts. The ref is updated immediately on save success.
  const currentDraftIdRef = useRef<string | undefined>(undefined);
  const inFlightRef = useRef(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      author: 'Armel Yara',
      content: '',
      image: { src: '', alt: '' },
    },
  });

  const watchedValues = form.watch();
  const scheduledDate = form.watch('scheduledFor');
  const isReflexion = watchedValues.category === 'Réflexion';

  const onSave = useCallback(async (data: FormData) => {
    if (!data.title) return;
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    setIsSaving(true);
    setHasUnsavedChanges(true);
    try {
      const id = currentDraftIdRef.current;
      const draftData: Partial<Draft> = {
        id,
        title: data.title,
        author: data.author,
        category: data.category,
        content: data.content,
        image: data.image?.src ? { src: data.image.src, alt: data.image.alt } : undefined,
        seoTitle: data.seoTitle,
        metaDescription: data.metaDescription,
        scheduledFor: data.scheduledFor ? data.scheduledFor.toISOString() : null,
        createdAt: id ? undefined : new Date().toISOString(),
      };

      const savedDraft = await saveDraftActionServer(draftData);

      if (!id) {
        currentDraftIdRef.current = savedDraft.id;
        setCurrentDraftId(savedDraft.id);
        localStorage.setItem('current_editing_draft_id', savedDraft.id);
      }

      setLastSaved(savedDraft.lastSaved);
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      setIsSaving(false);
      inFlightRef.current = false;
    }
  }, []);

  useAutoSave(watchedValues, onSave, { delay: 30000 });

  useEffect(() => {
    const restoreLastSession = async () => {
      try {
        // Edit mode: a ?reflexion=<slug> param loads an existing Réflexion into
        // the editor instead of restoring a blog draft.
        const editSlug = searchParams.get('reflexion');
        if (editSlug) {
          const pub = await getReflexion(editSlug);
          if (pub) {
            form.reset({
              title: pub.title,
              author: pub.author,
              category: 'Réflexion',
              content: pub.content || '',
              image: pub.coverImage || { src: '', alt: '' },
              metaDescription: pub.description || '',
            });
            if (looksLikeHtmlContent(pub.content || '')) {
              setHtmlMode(true);
              localStorage.setItem('article_html_mode', 'true');
            }
            setEditingReflexionSlug(editSlug);
            setHasUnsavedChanges(false);
            toast({ title: 'Réflexion chargée', description: 'Modifiez puis republiez pour régénérer le PDF.' });
          }
          return;
        }

        const sessionDraftId = localStorage.getItem('current_editing_draft_id');

        if (sessionDraftId) {
          const { getDraft } = await import('./action');
          const draft = await getDraft(sessionDraftId);

          if (draft) {
            form.reset({
              title: draft.title || '',
              author: draft.author || 'Armel Yara',
              category: draft.category || '',
              content: draft.content || '',
              image: draft.image || { src: '', alt: '' },
              scheduledFor: draft.scheduledFor ? new Date(draft.scheduledFor) : undefined,
            });

            // Auto-restore HTML mode if the content contains script/style tags
            if (looksLikeHtmlContent(draft.content || '')) {
              setHtmlMode(true);
              localStorage.setItem('article_html_mode', 'true');
            }

            currentDraftIdRef.current = draft.id;
            setCurrentDraftId(draft.id);
            setLastSaved(draft.lastSaved);
            setHasUnsavedChanges(false);

            toast({
              title: 'Session restaurée',
              description: 'Vous pouvez continuer votre article là où vous vous êtes arrêté.',
            });

            return;
          }
        }

        const allBackupKeys = Object.keys(localStorage)
          .filter(key => key.startsWith('draft_backup_'));

        if (allBackupKeys.length > 0) {
          let mostRecentBackup: any = null;
          let mostRecentKey = '';
          let mostRecentTimestamp = 0;

          for (const key of allBackupKeys) {
            try {
              const backup = localStorage.getItem(key);
              if (backup) {
                const parsed = JSON.parse(backup);
                if (parsed.timestamp > mostRecentTimestamp) {
                  mostRecentTimestamp = parsed.timestamp;
                  mostRecentBackup = parsed.data;
                  mostRecentKey = key;
                }
              }
            } catch (e) {
              console.error('Failed to parse backup:', e);
            }
          }

          // Check if the backup is recent (< 24h)
          const isRecent = Date.now() - mostRecentTimestamp < 24 * 60 * 60 * 1000;

          if (isRecent && mostRecentBackup) {
            const shouldRestore = window.confirm(
              'Un brouillon non sauvegardé a été trouvé. Voulez-vous le restaurer ?'
            );

            if (shouldRestore) {
              form.reset({
                title: mostRecentBackup.title || '',
                author: mostRecentBackup.author || 'Armel Yara',
                category: mostRecentBackup.category || '',
                content: mostRecentBackup.content || '',
                image: mostRecentBackup.image || { src: '', alt: '' },
                scheduledFor: mostRecentBackup.scheduledFor ? new Date(mostRecentBackup.scheduledFor) : undefined,
              });

              // Auto-restore HTML mode if content looks like raw HTML
              if (looksLikeHtmlContent(mostRecentBackup.content || '')) {
                setHtmlMode(true);
                localStorage.setItem('article_html_mode', 'true');
              }

              if (mostRecentBackup.id) {
                currentDraftIdRef.current = mostRecentBackup.id;
                setCurrentDraftId(mostRecentBackup.id);
              }

              toast({
                title: 'Brouillon restauré',
                description: 'Votre contenu non sauvegardé a été récupéré.',
              });
            }

            // Clean up the backup after processing
            localStorage.removeItem(mostRecentKey);
          }
        }
      } catch (error) {
        console.error('Failed to restore last session:', error);
      }
    };

    restoreLastSession();
  }, [form, toast]);

  const executeSaveAction = async (actionType: 'draft' | 'publish' | 'schedule') => {
    setIsSaving(true);
    setShowPublishConfirm(false);

    let isValid = true;
    if (actionType === 'publish' || actionType === 'schedule') {
      isValid = await form.trigger();
    }

    if (!isValid) {
      toast({
        variant: 'destructive',
        title: 'Champs invalides',
        description: 'Veuillez corriger les erreurs avant de continuer.',
      });
      setIsSaving(false);
      return;
    }

    // For draft, only minimal validation is needed
    const values = form.getValues();
    if (actionType === 'draft' && !values.title) {
      toast({
        variant: 'destructive',
        title: 'Titre manquant',
        description: 'Un titre est requis pour sauvegarder un brouillon.',
      });
      setIsSaving(false);
      return;
    }

    // Réflexion: a separate pillar, not a blog article. Publishing sends the
    // content to the PDF microservice and stores it in the publications section.
    if (values.category === 'Réflexion' && actionType !== 'draft') {
      if (actionType === 'schedule') {
        toast({ variant: 'destructive', title: 'Non disponible', description: "La programmation n'est pas disponible pour les Réflexions." });
        setIsSaving(false);
        return;
      }
      if (!values.image?.src) {
        toast({ variant: 'destructive', title: 'Couverture requise', description: 'Ajoutez une image de couverture pour la Réflexion.' });
        setIsSaving(false);
        return;
      }
      if (!values.metaDescription || values.metaDescription.trim().length < 10) {
        toast({ variant: 'destructive', title: 'Résumé requis', description: 'Renseignez la méta-description : elle sert de résumé sur la page.' });
        setIsSaving(false);
        return;
      }
      try {
        const result = await savePublicationAction({
          slug: editingReflexionSlug,
          title: values.title,
          author: values.author,
          description: values.metaDescription,
          content: values.content,
          coverImage: { src: values.image.src, alt: values.image.alt || values.title },
          status: 'published',
        });
        setHasUnsavedChanges(false);
        localStorage.removeItem('current_editing_draft_id');
        localStorage.removeItem('article_html_mode');
        toast(
          result.warning
            ? { title: 'Réflexion enregistrée', description: result.warning }
            : { title: editingReflexionSlug ? 'Réflexion mise à jour' : 'Réflexion publiée', description: 'Le PDF a été régénéré.' }
        );
        router.push('/admin/reflexions');
      } catch (error) {
        toast({ variant: 'destructive', title: 'Erreur', description: error instanceof Error ? error.message : 'Publication impossible.' });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    try {
      const articleData = {
        id: currentDraftId,
        ...values,
        scheduledFor: values.scheduledFor?.toISOString(),
        actionType,
      };

      const result = await saveArticleAction(articleData);

      setHasUnsavedChanges(false);

      if (result.status === 'draft') {
        toast({ title: 'Brouillon sauvegardé', description: 'Votre article a été sauvegardé en tant que brouillon.' });
        setCurrentDraftId(result.id);
        // Keep article_html_mode — user will restore this draft and edit it in the same mode
        localStorage.setItem('current_editing_draft_id', result.id);
        router.push('/admin/drafts');
      } else if (result.status === 'scheduled') {
        toast({ title: 'Article programmé', description: 'Votre article a été programmé avec succès.' });
        setCurrentDraftId(result.id);
        localStorage.removeItem('current_editing_draft_id');
        localStorage.removeItem('article_html_mode'); // Clear — article is done on this page
        router.push('/admin/drafts');
      } else if (result.status === 'published' && 'slug' in result) {
        toast({ title: 'Article publié !', description: 'Votre article est maintenant en ligne.' });
        localStorage.removeItem('current_editing_draft_id');
        localStorage.removeItem('article_html_mode'); // Clear — article is done
        router.push(`/blog/${result.slug}`);
      }

    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erreur de sauvegarde',
        description: error instanceof Error ? error.message : 'Impossible de sauvegarder l\'article.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <Link
          href="/admin"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-4 transition-colors"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour au Tableau de Bord
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-headline font-bold">Écrire un Nouvel Article</h1>
            <p className="text-muted-foreground mt-2">
              Votre contenu est automatiquement sauvegardé en brouillon pendant l'écriture.
            </p>
          </div>

          <div className="text-right">
            <SaveStatus
              lastSaved={lastSaved}
              isSaving={isSaving}
              hasUnsavedChanges={hasUnsavedChanges}
            />
          </div>
        </div>
      </header>

      {showPublishConfirm && (
        <Alert className="mb-6 border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-500/30">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{isReflexion ? 'Cette action publiera la Réflexion et générera le PDF téléchargeable.' : "Cette action publiera l'article immédiatement et enverra un email à tous vos abonnés."}</span>
            <div className="flex gap-2 ml-4">
              <Button size="sm" variant="outline" onClick={() => setShowPublishConfirm(false)}>
                Annuler
              </Button>
              <Button size="sm" onClick={() => executeSaveAction('publish')} disabled={isSaving}>
                {isSaving ? 'Publication...' : 'Confirmer Publication'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {isReflexion && (
        <Alert className="mb-6 border-primary/30">
          <AlertDescription>
            Mode Réflexion : à la publication, le contenu devient un PDF téléchargeable publié dans la section Réflexions. Pas d'email aux abonnés, pas d'article de blog. La couverture et la méta-description (résumé) sont requises.
          </AlertDescription>
        </Alert>
      )}

      <main>
        <Form {...form}>
          <form onSubmit={(e) => { e.preventDefault(); }} className="space-y-8">
            <ArticleFormFields
              form={form}
              htmlMode={htmlMode}
              toggleHtmlMode={toggleHtmlMode}
              contentPlaceholder="Racontez votre histoire avec style..."
              scheduleDescription="Laisser vide pour publier maintenant ou sauvegarder en brouillon."
              isReflexion={isReflexion}
            />

            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => executeSaveAction('draft')}
                disabled={isSaving}
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Sauvegarde...' : 'Sauvegarder en brouillon'}
              </Button>

              {scheduledDate ? (
                <Button
                  type="button"
                  onClick={() => executeSaveAction('schedule')}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isSaving}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  {isSaving ? 'Programmation...' : 'Programmer'}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => setShowPublishConfirm(true)}
                  disabled={isSaving}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Publier Maintenant
                </Button>
              )}
            </div>

          </form>
        </Form>
      </main>
    </div>
  );
}

