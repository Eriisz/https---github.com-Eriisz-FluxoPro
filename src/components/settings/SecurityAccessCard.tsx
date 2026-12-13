'use client';

import React, { useEffect, useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  EmailAuthProvider,
  RecaptchaVerifier,
  linkWithPhoneNumber,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  type ConfirmationResult,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { KeyRound, Loader2, MailCheck, MessageSquareText, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { User as UserProfile } from '@/lib/definitions';
import {
  PRODUCTION_URL,
  authErrorMessage,
  isLegacyAuthEmail,
  isValidEmail,
  normalizeEmail,
  normalizePhoneBR,
} from '@/lib/auth-recovery';

const RESEND_SECONDS = 60;

/**
 * Segurança e acesso: e-mail real de recuperação (migração de contas antigas
 * com e-mail fictício) e celular verificado por SMS vinculado à conta.
 */
export function SecurityAccessCard({ userProfile }: { userProfile?: UserProfile | null }) {
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const authEmail = auth.currentUser?.email ?? user?.email ?? null;
  const hasRealEmail = !!authEmail && !isLegacyAuthEmail(authEmail);
  const linkedPhone =
    auth.currentUser?.phoneNumber ??
    user?.providerData?.find((provider) => provider.providerId === 'phone')?.phoneNumber ??
    userProfile?.verifiedPhoneNumber ??
    null;

  const [recoveryEmail, setRecoveryEmail] = useState(userProfile?.recoveryEmail ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);

  const [phone, setPhone] = useState(userProfile?.phoneNumber ?? '');
  const [code, setCode] = useState('');
  const [phoneStep, setPhoneStep] = useState<'phone' | 'code' | 'done'>(
    linkedPhone ? 'done' : 'phone',
  );
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (linkedPhone) setPhoneStep('done');
  }, [linkedPhone]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  useEffect(
    () => () => {
      verifierRef.current?.clear();
      verifierRef.current = null;
    },
    [],
  );

  async function handleAddRecoveryEmail(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !auth.currentUser) return;
    if (!isValidEmail(recoveryEmail)) {
      toast({
        variant: 'destructive',
        title: 'E-mail inválido',
        description: 'Informe um e-mail real que você acessa.',
      });
      return;
    }
    if (!currentPassword) {
      toast({
        variant: 'destructive',
        title: 'Confirme sua senha',
        description: 'Informe a senha atual para proteger a troca de e-mail.',
      });
      return;
    }
    setEmailBusy(true);
    try {
      const currentEmail = auth.currentUser.email;
      if (!currentEmail) throw new Error('Conta sem e-mail de acesso.');
      const credential = EmailAuthProvider.credential(currentEmail, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      const target = normalizeEmail(recoveryEmail);
      await verifyBeforeUpdateEmail(auth.currentUser, target, {
        url: `${PRODUCTION_URL}/login`,
        handleCodeInApp: false,
      });
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        {
          recoveryEmail: target,
          recoveryEmailPendingSince: new Date().toISOString(),
        },
        { merge: true },
      );
      setEmailSentTo(target);
      toast({
        title: 'Confirme pelo e-mail',
        description: `Enviamos um link para ${target}. Depois de confirmar, esse passa a ser seu e-mail de login e recuperação.`,
      });
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : undefined;
      toast({
        variant: 'destructive',
        title: 'Não foi possível adicionar o e-mail',
        description: authErrorMessage(code, 'link'),
      });
    } finally {
      setEmailBusy(false);
      setCurrentPassword('');
    }
  }

  function getVerifier(): RecaptchaVerifier {
    verifierRef.current?.clear();
    const verifier = new RecaptchaVerifier(auth, 'recaptcha-link-phone', {
      size: 'invisible',
    });
    verifierRef.current = verifier;
    return verifier;
  }

  async function handleSendLinkCode(event?: React.FormEvent) {
    event?.preventDefault();
    if (!auth.currentUser) return;
    const e164 = normalizePhoneBR(phone);
    if (!e164) {
      setPhoneError('Informe um celular brasileiro válido com DDD.');
      return;
    }
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      confirmationRef.current = await linkWithPhoneNumber(
        auth.currentUser,
        e164,
        getVerifier(),
      );
      setPhoneStep('code');
      setResendIn(RESEND_SECONDS);
      toast({
        title: 'Código enviado',
        description: 'Digite o código de 6 dígitos recebido por SMS.',
      });
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : undefined;
      setPhoneError(authErrorMessage(code, 'link'));
    } finally {
      setPhoneBusy(false);
    }
  }

  async function handleConfirmLinkCode(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !confirmationRef.current || code.trim().length !== 6) {
      setPhoneError('Digite o código de 6 dígitos recebido por SMS.');
      return;
    }
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      const credential = await confirmationRef.current.confirm(code.trim());
      const verified = credential.user.phoneNumber ?? normalizePhoneBR(phone);
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        {
          verifiedPhoneNumber: verified,
          phoneVerifiedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      setPhoneStep('done');
      setCode('');
      toast({
        title: 'Celular vinculado!',
        description: 'Agora você pode recuperar o acesso por SMS.',
      });
    } catch (error) {
      const errorCode = error instanceof FirebaseError ? error.code : undefined;
      setPhoneError(authErrorMessage(errorCode, 'link'));
    } finally {
      setPhoneBusy(false);
    }
  }

  return (
    <Card className="luxury-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
          Segurança e acesso
        </CardTitle>
        <CardDescription>
          E-mail e celular verificados para você recuperar a conta se esquecer a senha.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-8">
        <section className="grid gap-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <MailCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            E-mail de recuperação
          </h3>
          {hasRealEmail ? (
            <p className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm leading-6">
              Seu e-mail de login e recuperação é <strong>{authEmail}</strong>. Se esquecer
              a senha, use “Esqueci minha senha” na tela de login.
            </p>
          ) : (
            <>
              <p className="text-sm leading-6 text-muted-foreground">
                Sua conta antiga usa só o celular para entrar e ainda não tem e-mail de
                recuperação. Adicione um e-mail real: enviaremos um link de confirmação e,
                depois de confirmar, ele passa a ser seu e-mail de login e recuperação.
              </p>
              {emailSentTo ? (
                <p role="status" className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm leading-6">
                  Link enviado para <strong>{emailSentTo}</strong>. Abra o e-mail, confirme
                  e depois entre com esse e-mail e sua senha atual.
                </p>
              ) : (
                <form onSubmit={handleAddRecoveryEmail} className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-email-input">E-mail real</Label>
                    <Input
                      id="recovery-email-input"
                      type="email"
                      placeholder="voce@exemplo.com"
                      required
                      value={recoveryEmail}
                      onChange={(event) => setRecoveryEmail(event.target.value)}
                      autoComplete="email"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-current-password">Senha atual</Label>
                    <PasswordInput
                      id="recovery-current-password"
                      required
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />
                  </div>
                  <Button type="submit" disabled={emailBusy} className="w-fit">
                    {emailBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Enviar link de confirmação
                  </Button>
                </form>
              )}
            </>
          )}
        </section>

        <section className="grid gap-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <MessageSquareText className="h-4 w-4 text-primary" aria-hidden="true" />
            Celular verificado (SMS)
          </h3>
          <div id="recaptcha-link-phone" />
          {phoneStep === 'done' && linkedPhone ? (
            <p className="flex items-start gap-2 rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm leading-6">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Celular <strong>{linkedPhone}</strong> vinculado e verificado. Você pode
                recuperar o acesso por SMS na tela de login.
              </span>
            </p>
          ) : (
            <>
              <p className="text-sm leading-6 text-muted-foreground">
                Vincule seu celular com um código por SMS para recuperar o acesso mesmo sem
                e-mail. O número fica ligado à sua conta no Firebase Authentication.
              </p>
              {phoneError && (
                <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3 text-sm leading-6 text-destructive">
                  {phoneError}
                </p>
              )}
              {phoneStep === 'phone' && (
                <form onSubmit={handleSendLinkCode} className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="link-phone-input">Celular com DDD</Label>
                    <Input
                      id="link-phone-input"
                      type="tel"
                      placeholder="(71) 99999-9999"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      autoComplete="tel"
                    />
                  </div>
                  <Button type="submit" disabled={phoneBusy} className="w-fit">
                    {phoneBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Enviar código por SMS
                  </Button>
                </form>
              )}
              {phoneStep === 'code' && (
                <form onSubmit={handleConfirmLinkCode} className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="link-phone-code">Código de 6 dígitos</Label>
                    <Input
                      id="link-phone-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={phoneBusy || code.length !== 6}>
                      {phoneBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Confirmar e vincular
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={phoneBusy || resendIn > 0}
                      onClick={() => void handleSendLinkCode()}
                    >
                      {resendIn > 0 ? `Reenviar em ${resendIn}s` : 'Reenviar código'}
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
