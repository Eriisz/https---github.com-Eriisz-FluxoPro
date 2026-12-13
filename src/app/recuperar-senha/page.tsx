'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  RecaptchaVerifier,
  deleteUser,
  sendPasswordResetEmail,
  signInWithPhoneNumber,
  updatePassword,
  type ConfirmationResult,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { Loader2, Mail, MessageSquareText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { FluxoProLogo } from '@/components/brand/FluxoProLogo';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { useAuth } from '@/firebase';
import {
  GENERIC_EMAIL_RECOVERY_MESSAGE,
  GENERIC_SMS_RECOVERY_MESSAGE,
  PRODUCTION_URL,
  authErrorMessage,
  isPhoneProviderDisabled,
  isValidEmail,
  normalizeEmail,
  normalizePhoneBR,
  validateNewPassword,
} from '@/lib/auth-recovery';

const RESEND_SECONDS = 60;

export default function RecoverPasswordPage() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  // E-mail
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);

  // SMS
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [smsStep, setSmsStep] = useState<'phone' | 'code' | 'password'>('phone');
  const [smsBusy, setSmsBusy] = useState(false);
  const [smsInfo, setSmsInfo] = useState<string | null>(null);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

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

  async function handleEmailRecovery(event: React.FormEvent) {
    event.preventDefault();
    if (!isValidEmail(email)) {
      toast({
        variant: 'destructive',
        title: 'E-mail inválido',
        description: 'Informe o e-mail real cadastrado na sua conta.',
      });
      return;
    }
    setEmailBusy(true);
    try {
      await sendPasswordResetEmail(auth, normalizeEmail(email), {
        url: `${PRODUCTION_URL}/login`,
        handleCodeInApp: false,
      });
      setEmailSent(true);
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : undefined;
      if (code === 'auth/too-many-requests') {
        toast({
          variant: 'destructive',
          title: 'Aguarde um pouco',
          description: authErrorMessage(code, 'recovery'),
        });
      } else {
        // Resposta genérica: não revelar se o e-mail tem conta.
        setEmailSent(true);
      }
    } finally {
      setEmailBusy(false);
    }
  }

  function getVerifier(): RecaptchaVerifier {
    verifierRef.current?.clear();
    const verifier = new RecaptchaVerifier(auth, 'recaptcha-recovery', {
      size: 'invisible',
    });
    verifierRef.current = verifier;
    return verifier;
  }

  async function handleSendSms(event?: React.FormEvent) {
    event?.preventDefault();
    const e164 = normalizePhoneBR(phone);
    if (!e164) {
      setSmsError('Informe um celular brasileiro válido com DDD.');
      return;
    }
    setSmsBusy(true);
    setSmsError(null);
    setSmsInfo(null);
    try {
      confirmationRef.current = await signInWithPhoneNumber(auth, e164, getVerifier());
      setSmsStep('code');
      setResendIn(RESEND_SECONDS);
      setSmsInfo(GENERIC_SMS_RECOVERY_MESSAGE);
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : undefined;
      setSmsError(
        isPhoneProviderDisabled(code)
          ? authErrorMessage(code, 'recovery')
          : authErrorMessage(code, 'recovery'),
      );
    } finally {
      setSmsBusy(false);
    }
  }

  async function handleConfirmCode(event: React.FormEvent) {
    event.preventDefault();
    if (!confirmationRef.current || code.trim().length !== 6) {
      setSmsError('Digite o código de 6 dígitos recebido por SMS.');
      return;
    }
    setSmsBusy(true);
    setSmsError(null);
    try {
      const credential = await confirmationRef.current.confirm(code.trim());
      if (credential.user && (credential as { _tokenResponse?: { isNewUser?: boolean } })._tokenResponse?.isNewUser) {
        // O Firebase cria conta para número não vinculado; desfazemos para
        // não transformar recuperação em cadastro silencioso.
        await deleteUser(credential.user).catch(() => undefined);
        confirmationRef.current = null;
        setSmsStep('phone');
        setCode('');
        setSmsError(
          'Esse celular ainda não está vinculado a uma conta do FluxoPro. Entre com sua senha e vincule o celular em Ajustes → Segurança e acesso, ou recupere pelo e-mail.',
        );
        return;
      }
      setSmsStep('password');
      setSmsInfo('Código confirmado. Agora defina sua nova senha.');
    } catch (error) {
      const errorCode = error instanceof FirebaseError ? error.code : undefined;
      setSmsError(authErrorMessage(errorCode, 'recovery'));
    } finally {
      setSmsBusy(false);
    }
  }

  async function handleSetPassword(event: React.FormEvent) {
    event.preventDefault();
    const validation = validateNewPassword(newPassword, confirmPassword);
    if (validation) {
      setSmsError(validation);
      return;
    }
    if (!auth.currentUser) {
      setSmsError('Sua sessão expirou. Solicite um novo código.');
      setSmsStep('phone');
      return;
    }
    setSmsBusy(true);
    setSmsError(null);
    try {
      await updatePassword(auth.currentUser, newPassword);
      toast({
        title: 'Senha atualizada!',
        description: 'Você já está conectado com a nova senha.',
      });
      router.push('/');
    } catch (error) {
      const errorCode = error instanceof FirebaseError ? error.code : undefined;
      setSmsError(
        errorCode === 'auth/operation-not-allowed'
          ? 'Sua conta ainda não tem senha de e-mail definida. Você já está conectado pelo SMS: adicione um e-mail de recuperação em Ajustes → Segurança e acesso.'
          : authErrorMessage(errorCode, 'recovery'),
      );
    } finally {
      setSmsBusy(false);
      setNewPassword('');
      setConfirmPassword('');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="luxury-card animate-fluxo-enter mx-auto w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <FluxoProLogo showTagline markClassName="h-12 w-12" />
          </div>
          <CardTitle className="text-2xl">Recuperar acesso</CardTitle>
          <CardDescription>
            Receba um link por e-mail ou um código por SMS para definir uma nova senha.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="email">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="email">
                <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                E-mail
              </TabsTrigger>
              <TabsTrigger value="sms">
                <MessageSquareText className="mr-2 h-4 w-4" aria-hidden="true" />
                SMS
              </TabsTrigger>
            </TabsList>

            <TabsContent value="email" className="mt-4">
              {emailSent ? (
                <div className="grid gap-4">
                  <p role="status" className="rounded-md border border-primary/20 bg-primary/5 px-3 py-3 text-sm leading-6">
                    {GENERIC_EMAIL_RECOVERY_MESSAGE}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Contas antigas, criadas só com celular, precisam primeiro adicionar um
                    e-mail de recuperação em Ajustes → Segurança e acesso, já logadas. Se
                    você não consegue entrar, fale com o suporte.
                  </p>
                  <Button variant="secondary" onClick={() => setEmailSent(false)}>
                    Enviar para outro e-mail
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleEmailRecovery} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-email">E-mail da conta</Label>
                    <Input
                      id="recovery-email"
                      type="email"
                      placeholder="voce@exemplo.com"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={emailBusy}>
                    {emailBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      'Enviar link de recuperação'
                    )}
                  </Button>
                </form>
              )}
            </TabsContent>

            <TabsContent value="sms" className="mt-4">
              <div id="recaptcha-recovery" />
              {smsInfo && (
                <p role="status" className="mb-4 rounded-md border border-primary/20 bg-primary/5 px-3 py-3 text-sm leading-6">
                  {smsInfo}
                </p>
              )}
              {smsError && (
                <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3 text-sm leading-6 text-destructive">
                  {smsError}
                </p>
              )}

              {smsStep === 'phone' && (
                <form onSubmit={handleSendSms} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-phone">Celular vinculado à conta</Label>
                    <Input
                      id="recovery-phone"
                      type="tel"
                      placeholder="(71) 99999-9999"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      autoComplete="tel"
                    />
                    <p className="text-sm text-muted-foreground">
                      O SMS só funciona para celular já vinculado e verificado em
                      Ajustes → Segurança e acesso.
                    </p>
                  </div>
                  <Button type="submit" className="w-full" disabled={smsBusy}>
                    {smsBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando código...
                      </>
                    ) : (
                      'Enviar código por SMS'
                    )}
                  </Button>
                </form>
              )}

              {smsStep === 'code' && (
                <form onSubmit={handleConfirmCode} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-code">Código de 6 dígitos</Label>
                    <Input
                      id="recovery-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={smsBusy || code.length !== 6}>
                    {smsBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Confirmando...
                      </>
                    ) : (
                      'Confirmar código'
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={smsBusy || resendIn > 0}
                    onClick={() => void handleSendSms()}
                  >
                    {resendIn > 0 ? `Reenviar código em ${resendIn}s` : 'Reenviar código'}
                  </Button>
                </form>
              )}

              {smsStep === 'password' && (
                <form onSubmit={handleSetPassword} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-new-password">Nova senha</Label>
                    <PasswordInput
                      id="recovery-new-password"
                      required
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="recovery-confirm-password">Confirmar nova senha</Label>
                    <PasswordInput
                      id="recovery-confirm-password"
                      required
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={smsBusy}>
                    {smsBusy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      'Salvar nova senha e entrar'
                    )}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <div className="mt-5 text-center text-sm">
            Lembrou a senha?{' '}
            <Link href="/login" className="underline">
              Voltar para o login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
