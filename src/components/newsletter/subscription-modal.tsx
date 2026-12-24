'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Mail, CheckCircle, ShieldCheck } from 'lucide-react';

// Same sentinel slug as in the API routes — the modal verifies the visitor's
// email through the shared OTP endpoints without tying the flow to a Reflexion.
const SUBSCRIBE_SLUG = '_subscribe';

type Step = 'email' | 'code' | 'success';

/**
 * Two-step email verification modal used across the site anywhere a visitor
 * gives their email (newsletter signup, "sign up to comment", etc.). The
 * reader always goes through the OTP dance, so every record in the
 * `subscribers` collection has a verified email. The separate newsletter
 * opt-in checkbox is strict opt-in: unticked by default, stored as
 * `newsletterOptIn` on the subscriber.
 */
export function SubscriptionModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const resetAll = () => {
    setStep('email');
    setEmail('');
    setConsent(false);
    setAgeOk(false);
    setNewsletterOptIn(false);
    setCode('');
  };

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !consent || !ageOk) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/reflexions/${SUBSCRIBE_SLUG}/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), consent, ageConfirmed: ageOk }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Envoi du code impossible.');
      }
      setStep('code');
      toast({ title: 'Code envoyé', description: 'Vérifiez votre boîte mail.' });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: err instanceof Error ? err.message : 'Réessayez plus tard.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/reflexions/${SUBSCRIBE_SLUG}/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code, newsletterOptIn }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Code invalide.');
      }
      // Keep the verified email in localStorage so the comment form can
      // pre-fill it without an extra server round-trip. The authoritative
      // identity remains the server-signed VISITOR_COOKIE just set above.
      try { localStorage.setItem('subscriber-email', email.trim().toLowerCase()); } catch { /* storage may be disabled */ }
      setStep('success');
      setTimeout(() => {
        setIsOpen(false);
        resetAll();
      }, 1800);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Vérification impossible',
        description: err instanceof Error ? err.message : 'Réessayez.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetAll(); }}>
      <DialogTrigger asChild>
        <Button>
          <Mail className="w-4 h-4 mr-2" />
          S&apos;abonner
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        {step === 'email' && (
          <>
            <DialogHeader>
              <DialogTitle>Vérifiez votre email</DialogTitle>
              <DialogDescription>
                Nous vous envoyons un code à 6 chiffres pour confirmer votre adresse. Cette vérification
                permet ensuite de commenter les articles et de télécharger les Réflexions.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={requestCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subscribe-email">Adresse email</Label>
                <Input
                  id="subscribe-email"
                  type="email"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="space-y-2 text-sm">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    disabled={isSubmitting}
                    required
                  />
                  <span>
                    J&apos;accepte le traitement de mon email conformément à la{' '}
                    <a href="/politique-confidentialite" target="_blank" className="underline">politique de confidentialité</a>.
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={ageOk}
                    onChange={(e) => setAgeOk(e.target.checked)}
                    disabled={isSubmitting}
                    required
                  />
                  <span>Je confirme avoir au moins 15 ans.</span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={newsletterOptIn}
                    onChange={(e) => setNewsletterOptIn(e.target.checked)}
                    disabled={isSubmitting}
                  />
                  <span>Recevoir les nouveaux articles par email (facultatif).</span>
                </label>
              </div>

              <DialogFooter>
                <Button type="submit" disabled={isSubmitting || !consent || !ageOk || !email.trim()}>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  {isSubmitting ? 'Envoi...' : 'Recevoir mon code'}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}

        {step === 'code' && (
          <>
            <DialogHeader>
              <DialogTitle>Entrez votre code</DialogTitle>
              <DialogDescription>
                Un code à 6 chiffres a été envoyé à <strong>{email}</strong>. Il expire dans 10 minutes.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={verifyCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subscribe-code">Code de vérification</Label>
                <Input
                  id="subscribe-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                />
              </div>

              <DialogFooter className="gap-2">
                <Button type="button" variant="ghost" onClick={() => setStep('email')} disabled={isSubmitting}>
                  Modifier l&apos;email
                </Button>
                <Button type="submit" disabled={isSubmitting || code.length !== 6}>
                  {isSubmitting ? 'Vérification...' : 'Valider'}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}

        {step === 'success' && (
          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            <CheckCircle className="w-16 h-16 text-green-500" />
            <div className="text-center space-y-2">
              <h3 className="text-lg font-medium">Email vérifié !</h3>
              <p className="text-muted-foreground">
                {newsletterOptIn
                  ? 'Vous recevrez les nouveaux articles par email et pourrez commenter.'
                  : 'Vous pouvez maintenant commenter les articles.'}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
