'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { FluxoProLogo } from '@/components/brand/FluxoProLogo';
import { useAuth } from '@/firebase';
import { initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { FirebaseError } from 'firebase/app';
import { Checkbox } from '@/components/ui/checkbox';
import { buildLegalAcceptance, LEGAL_VERSIONS } from '@/lib/legal';
import { PasswordInput } from '@/components/auth/PasswordInput';
import {
  authErrorMessage,
  isValidEmail,
  isValidPhoneBR,
  normalizeEmail,
  onlyDigits,
} from '@/lib/auth-recovery';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [wantsCommunications, setWantsCommunications] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      toast({
        variant: 'destructive',
        title: 'Erro de Cadastro',
        description: 'As senhas não coincidem.',
      });
      return;
    }
    if (!isValidEmail(email)) {
      setError('Informe um e-mail real válido. Ele será seu login e o canal de recuperação de senha.');
      return;
    }
    if (!isValidPhoneBR(phone)) {
      setError('Informe um celular brasileiro válido com DDD.');
      return;
    }
    if (!acceptedTerms || !acceptedPrivacy) {
      setError('Para criar a conta, aceite os Termos de uso e a Política de Privacidade.');
      return;
    }
    setIsSubmitting(true);
    try {
        // Contas novas usam e-mail real no Firebase Auth (login e
        // recuperação). O celular fica no perfil e pode ser verificado
        // por SMS depois, em Ajustes → Segurança e acesso.
        const realEmail = normalizeEmail(email);
        const userCredential = await initiateEmailSignUp(auth, realEmail, password);

        // The user object is available in the credential post-signup.
        if (userCredential && userCredential.user) {
            const user = userCredential.user;
            const userRef = doc(firestore, 'users', user.uid);
            await setDoc(userRef, {
                id: user.uid,
                userId: user.uid,
                name: name,
                email: realEmail,
                phoneNumber: onlyDigits(phone),
                createdAt: new Date().toISOString(),
                legalAcceptance: buildLegalAcceptance('signup-checkbox'),
                consents: {
                    productCommunications: wantsCommunications,
                    productCommunicationsUpdatedAt: new Date().toISOString(),
                },
            }, { merge: true });
        }
        

        toast({
            title: 'Cadastro realizado com sucesso!',
            description: 'Redirecionando para o login...',
        });
        router.push('/login');
    } catch (error: any) {
        const description =
          error instanceof FirebaseError
            ? authErrorMessage(error.code, 'signup')
            : 'Ocorreu um erro desconhecido. Tente novamente.';
        
        setError(description);
        toast({
            variant: 'destructive',
            title: 'Erro de Cadastro',
            description: description,
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="luxury-card animate-fluxo-enter mx-auto max-w-sm w-full">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center"><FluxoProLogo showTagline markClassName="h-12 w-12" /></div>
          <CardTitle className="text-2xl">Criar Conta FluxoPro</CardTitle>
          <CardDescription>
            Preencha seus dados para começar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nome Completo</Label>
              <Input
                id="name"
                type="text"
                placeholder="Seu nome"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="voce@exemplo.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              <p className="text-xs text-muted-foreground">
                Seu login e o canal para recuperar a senha se esquecer.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Celular</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Seu número de celular"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <PasswordInput
                id="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm-password">Confirmar Senha</Label>
              <PasswordInput
                id="confirm-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </div>
            <div className="grid gap-3 rounded-md border border-primary/15 bg-primary/5 p-3 text-sm">
              <label className="flex items-start gap-2">
                <Checkbox checked={acceptedTerms} onCheckedChange={(v) => setAcceptedTerms(v === true)} aria-label="Aceitar Termos de uso" />
                <span>Li e aceito os <Link href="/termos" target="_blank" className="font-medium text-primary underline underline-offset-4">Termos de uso</Link> (v{LEGAL_VERSIONS.terms}).</span>
              </label>
              <label className="flex items-start gap-2">
                <Checkbox checked={acceptedPrivacy} onCheckedChange={(v) => setAcceptedPrivacy(v === true)} aria-label="Aceitar Política de Privacidade" />
                <span>Li e aceito a <Link href="/privacidade" target="_blank" className="font-medium text-primary underline underline-offset-4">Política de Privacidade (LGPD)</Link> (v{LEGAL_VERSIONS.privacy}) e a página de <Link href="/cookies" target="_blank" className="font-medium text-primary underline underline-offset-4">Cookies</Link>.</span>
              </label>
              <label className="flex items-start gap-2 text-muted-foreground">
                <Checkbox checked={wantsCommunications} onCheckedChange={(v) => setWantsCommunications(v === true)} aria-label="Receber comunicações do produto (opcional)" />
                <span>Opcional: quero receber comunicações sobre novidades do FluxoPro. Posso revogar em Ajustes.</span>
              </label>
            </div>
            {error && (
              <p role="alert" className="animate-fluxo-shake rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting || !acceptedTerms || !acceptedPrivacy}>
              {isSubmitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Criando conta...</>) : 'Criar Conta'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Já tem uma conta?{' '}
            <Link href="/login" className="underline">
              Faça login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
