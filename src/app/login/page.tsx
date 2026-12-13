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
import { initiateEmailSignIn } from '@/firebase/non-blocking-login';
import { useAuth } from '@/firebase';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { authErrorMessage, resolveLoginEmail } from '@/lib/auth-recovery';
import { FirebaseError } from 'firebase/app';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      // E-mail real (contas novas/migradas) ou celular (contas antigas,
      // cujo login no Firebase usa e-mail fictício @fluxopro.com).
      await initiateEmailSignIn(auth, resolveLoginEmail(identifier), password);
      toast({
        title: 'Login bem-sucedido!',
        description: 'Redirecionando para o painel...',
      });
      router.push('/');
    } catch (error: any) {
        const description =
          error instanceof FirebaseError
            ? authErrorMessage(error.code, 'login')
            : 'Ocorreu um erro desconhecido.';
      setError(description);
      toast({
        variant: 'destructive',
        title: 'Erro de Login',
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
          <CardTitle className="text-2xl">Login FluxoPro</CardTitle>
          <CardDescription>
            Digite seu e-mail ou celular e sua senha para acessar sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignIn} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="identifier">E-mail ou celular</Label>
              <Input
                id="identifier"
                type="text"
                inputMode="email"
                placeholder="voce@exemplo.com ou (71) 99999-9999"
                required
                value={identifier}
                onChange={(e) => { setIdentifier(e.target.value); setError(null); }}
                autoComplete="username"
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <Link
                  href="/recuperar-senha"
                  className="text-sm font-medium text-primary underline underline-offset-4"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <PasswordInput
                id="password"
                required
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            {error && (
              <p role="alert" className="animate-fluxo-shake rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Entrando...</>) : 'Login'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Não tem uma conta?{' '}
            <Link href="/signup" className="underline">
              Cadastre-se
            </Link>
          </div>
          <div className="mt-3 text-center text-sm text-muted-foreground">
            Quer conhecer antes?{' '}
            <Link href="/demo" className="font-medium text-primary underline underline-offset-4">
              Acesse a demonstração
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
