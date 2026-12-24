'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Download, Mail, ShieldCheck } from 'lucide-react';

type Props = {
  slug: string;
};

export function DownloadRequestForm({ slug }: Props) {
  const { toast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  // Independent, off-by-default opt-in. Subscribing to the newsletter is
  // never coupled to the download — the reader gets the PDF either way. The
  // choice is persisted on the resulting subscriber record.
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestCode = async (e: React.FormEvent) => {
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
      const res = await fetch(`/api/reflexions/${slug}/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consent, ageConfirmed }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Une erreur est survenue.');
      }
      setStep('code');
      toast({ title: 'Code envoyé', description: 'Vérifiez votre boîte mail.' });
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

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/reflexions/${slug}/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newsletterOptIn }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Code invalide.');
      }
      // Verified: trigger the download now, then refresh so the page shows the
      // direct download button (the signed cookie is set) on this and future visits.
      window.location.href = `/api/reflexions/${slug}/file`;
      setTimeout(() => router.refresh(), 1500);
    } catch (err) {
      toast({
        title: 'Vérification impossible',
        description: err instanceof Error ? err.message : 'Réessayez.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'code') {
    return (
      <form onSubmit={verifyCode} className="space-y-4 rounded-xl border border-border/60 bg-card p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Mail className="h-4 w-4 shrink-0" />
          <span>Un code à 6 chiffres a été envoyé à {email}.</span>
        </div>
        <div className="space-y-2">
          <Label htmlFor="dl-code">Code de vérification</Label>
          <Input
            id="dl-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
          />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting || code.length !== 6}>
          <Download className="mr-2 h-4 w-4" />
          {isSubmitting ? 'Vérification...' : 'Vérifier et télécharger'}
        </Button>
        <button
          type="button"
          onClick={() => setStep('email')}
          className="w-full text-center text-sm text-muted-foreground underline"
        >
          Modifier l&apos;adresse email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={requestCode} className="space-y-4 rounded-xl border border-border/60 bg-card p-6">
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
      <label htmlFor="dl-consent" className="flex items-start gap-2 text-sm text-muted-foreground">
        <input
          id="dl-consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span>
          J&apos;accepte de recevoir le document par email et la politique de confidentialité.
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
      <label htmlFor="dl-newsletter" className="flex items-start gap-2 text-sm text-muted-foreground">
        <input
          id="dl-newsletter"
          type="checkbox"
          checked={newsletterOptIn}
          onChange={(e) => setNewsletterOptIn(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span>Recevoir les nouveaux articles par email (facultatif).</span>
      </label>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        <ShieldCheck className="mr-2 h-4 w-4" />
        {isSubmitting ? 'Envoi...' : 'Recevoir mon code'}
      </Button>
    </form>
  );
}
