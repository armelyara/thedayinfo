'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Upload, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUpload } from '@/components/ui/image-upload';
import { RichTextEditor } from '@/components/rich-text-editor';
import { useToast } from '@/hooks/use-toast';
import { initializeFirebaseClient } from '@/lib/firebase-client';
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { savePublicationAction } from './actions';

export default function CreatePublicationPage() {
  const { toast } = useToast();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('Armel Yara');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [cover, setCover] = useState<{ src: string; alt: string } | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadPdf = async (file: File): Promise<{ url: string; size: number }> => {
    const app = await initializeFirebaseClient();
    const storage = getStorage(app);
    const path = `publications/uploads/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')}`;
    const task = uploadBytesResumable(storageRef(storage, path), file, { contentType: 'application/pdf' });
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (snap) => setProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
        reject,
        async () => resolve({ url: await getDownloadURL(task.snapshot.ref), size: file.size })
      );
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !author || !description || !content || !cover?.src) {
      toast({ title: 'Champs manquants', description: 'Titre, auteur, résumé, contenu et couverture sont requis.', variant: 'destructive' });
      return;
    }
    setIsSaving(true);
    try {
      // Optional manual PDF overrides the automatic generation.
      let manualPdf: { url: string; size: number } | null = null;
      if (pdfFile) {
        manualPdf = await uploadPdf(pdfFile);
      }

      const result = await savePublicationAction({
        title,
        author,
        description,
        content,
        coverImage: { src: cover.src, alt: title },
        pdfUrl: manualPdf?.url ?? '',
        fileSize: manualPdf?.size,
        status,
      });

      if (result.warning) {
        toast({ title: 'Enregistré avec un avertissement', description: result.warning });
      } else {
        toast({ title: 'Publication enregistrée', description: `/reflexions/${result.publication.slug}` });
      }
      router.push('/admin/reflexions');
    } catch (err) {
      toast({
        title: 'Enregistrement impossible',
        description: err instanceof Error ? err.message : 'Réessayez plus tard.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Link href="/admin/reflexions" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Retour aux Réflexions
      </Link>

      <h1 className="mb-6 text-2xl font-bold">Nouvelle Réflexion</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title">Titre</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="author">Auteur</Label>
          <Input id="author" value={author} onChange={(e) => setAuthor(e.target.value)} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Résumé (accroche affichée sur la page)</Label>
          <Textarea id="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required />
        </div>

        <div className="space-y-2">
          <Label>Contenu de la Réflexion</Label>
          <p className="text-sm text-muted-foreground">
            Le PDF téléchargeable est généré automatiquement à partir de ce contenu.
          </p>
          <RichTextEditor value={content} onChange={setContent} placeholder="Écrivez votre Réflexion..." />
        </div>

        <div className="space-y-2">
          <Label>Couverture</Label>
          <ImageUpload onImageSelect={(img) => setCover(img)} currentImage={cover?.src} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pdf">PDF manuel (facultatif — remplace la génération automatique)</Label>
          <label
            htmlFor="pdf"
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border/60 p-4 text-sm text-muted-foreground hover:border-primary/50"
          >
            {pdfFile ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {pdfFile ? pdfFile.name : 'Choisir un PDF (optionnel)'}
          </label>
          <input
            id="pdf"
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Statut</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as 'published' | 'draft')}>
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="published">Publié</SelectItem>
              <SelectItem value="draft">Brouillon</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" className="w-full" disabled={isSaving}>
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? (progress > 0 && progress < 100 ? `Téléversement ${progress}%` : 'Enregistrement et génération du PDF...') : 'Enregistrer'}
        </Button>
      </form>
    </div>
  );
}
