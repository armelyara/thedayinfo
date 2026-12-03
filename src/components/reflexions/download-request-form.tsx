'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Download, CheckCircle2 } from 'lucide-react';

type Props = {
  slug: string;
};

export function DownloadRequestForm({ slug }: Props) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent || !ageConfirmed) {
      toast({
        title: 'Confirmation requise',
        description: 'Merci de cocher les deux cases avant de continuer.',
        variant: 'destructive',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/reflexions/${slug}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: name || undefined, consent, ageConfirmed }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Une erreur est survenue.');
      }
      setDone(true);
    } catch (err) {
      toast({
        title: 'Envoi impossible',
        description: err instanceof Error ? err.message : 'Réessayez plus tard.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-border/60 bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-primary" />
        <p className="font-medium">Vérifiez votre boîte mail.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Le lien de téléchargement vient de vous être envoyé.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border/60 bg-card p-6">
      <div className="space-y-2">
        <Label htmlFor="dl-email">Votre email</Label>
        <Input
          id="dl-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dl-name">Votre nom (facultatif)</Label>
        <Input id="dl-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <label htmlFor="dl-consent" className="flex items-start gap-2 text-sm text-muted-foreground">
        <input
          id="dl-consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span>
          J&apos;accepte de recevoir le document et la newsletter, et la politique de confidentialité.
        </span>
      </label>
      <label htmlFor="dl-age" className="flex items-start gap-2 text-sm text-muted-foreground">
        <input
          id="dl-age"
          type="checkbox"
          checked={ageConfirmed}
          onChange={(e) => setAgeConfirmed(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span>Je confirme avoir au moins 15 ans.</span>
      </label>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        <Download className="mr-2 h-4 w-4" />
        {isSubmitting ? 'Envoi en cours...' : 'Recevoir le PDF par email'}
      </Button>
    </form>
  );
}
