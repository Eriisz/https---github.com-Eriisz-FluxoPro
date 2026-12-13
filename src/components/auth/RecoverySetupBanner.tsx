'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import type { User as UserProfile } from '@/lib/definitions';
import { isLegacyAuthEmail } from '@/lib/auth-recovery';

/**
 * Contas antigas (login só por celular, e-mail fictício) são convidadas a
 * adicionar e-mail de recuperação e vincular o celular por SMS. Não bloqueia.
 */
export function RecoverySetupBanner({
  userProfile,
  isProfileLoading,
}: {
  userProfile?: UserProfile | null;
  isProfileLoading?: boolean;
}) {
  const { user } = useUser();
  const [dismissed, setDismissed] = useState(false);

  if (!user || isProfileLoading || dismissed) return null;
  const needsEmail = isLegacyAuthEmail(user.email) && !userProfile?.recoveryEmail;
  const needsPhone = !user.phoneNumber && !userProfile?.verifiedPhoneNumber;
  if (!needsEmail && !needsPhone) return null;

  return (
    <div
      className="mb-6 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5"
      role="region"
      aria-label="Recuperação de acesso"
    >
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="grid gap-3">
          <div>
            <p className="font-semibold">Proteja seu acesso</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {needsEmail
                ? 'Sua conta ainda não tem e-mail de recuperação. Adicione um e-mail real e vincule seu celular por SMS para conseguir redefinir a senha se esquecer.'
                : 'Vincule seu celular por SMS para também recuperar o acesso por código, além do e-mail.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/settings">Configurar em Ajustes</Link>
            </Button>
            <Button variant="ghost" onClick={() => setDismissed(true)}>
              Agora não
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
