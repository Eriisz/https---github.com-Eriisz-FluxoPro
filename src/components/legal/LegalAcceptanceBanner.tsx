'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { doc, setDoc } from 'firebase/firestore';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { User as UserProfile } from '@/lib/definitions';
import { buildLegalAcceptance, LEGAL_VERSIONS, needsLegalAcceptance } from '@/lib/legal';

/**
 * Contas criadas antes do registro de aceite (ou em versões antigas) veem
 * este aviso não bloqueante na próxima entrada. "Agora não" só adia nesta
 * sessão; o aceite continua pendente e visível em Ajustes.
 */
export function LegalAcceptanceBanner({
  userProfile,
  isProfileLoading,
}: {
  userProfile?: UserProfile | null;
  isProfileLoading?: boolean;
}) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [checked, setChecked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!user || isProfileLoading || dismissed) return null;
  if (!needsLegalAcceptance(userProfile?.legalAcceptance)) return null;

  async function handleAccept() {
    if (!user || !checked) return;
    setBusy(true);
    try {
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        { legalAcceptance: buildLegalAcceptance('in-app-banner') },
        { merge: true },
      );
      toast({ title: 'Aceite registrado', description: 'Obrigado por revisar os documentos.' });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Não foi possível registrar',
        description: 'Tente novamente ou aceite em Ajustes → Privacidade e seus dados.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5" role="region" aria-label="Aceite dos documentos legais">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="grid gap-3">
          <div>
            <p className="font-semibold">Atualizamos Termos e Privacidade</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Para continuar com tudo registrado, revise os{' '}
              <Link href="/termos" target="_blank" className="font-medium text-primary underline underline-offset-4">
                Termos de uso v{LEGAL_VERSIONS.terms}
              </Link>{' '}
              e a{' '}
              <Link href="/privacidade" target="_blank" className="font-medium text-primary underline underline-offset-4">
                Política de Privacidade v{LEGAL_VERSIONS.privacy}
              </Link>{' '}
              e confirme o aceite. Você pode exportar ou excluir seus dados em Ajustes a
              qualquer momento.
            </p>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={checked}
              onCheckedChange={(value) => setChecked(value === true)}
              aria-label="Aceitar Termos de uso e Política de Privacidade atualizados"
            />
            <span>Li e aceito os Termos de uso e a Política de Privacidade atualizados.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleAccept} disabled={!checked || busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Aceitar e registrar
            </Button>
            <Button variant="ghost" onClick={() => setDismissed(true)} disabled={busy}>
              Agora não
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
