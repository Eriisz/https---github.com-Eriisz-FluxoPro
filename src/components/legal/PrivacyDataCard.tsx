'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { Download, FileSpreadsheet, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { User as UserProfile } from '@/lib/definitions';
import {
  buildDataExport,
  buildLegalAcceptance,
  LEGAL_VERSIONS,
  LOCAL_STORAGE_KEYS,
  needsLegalAcceptance,
  transactionsToCsv,
  USER_DATA_COLLECTIONS,
  type UserDataCollection,
} from '@/lib/legal';

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PrivacyDataCard({ userProfile }: { userProfile?: UserProfile | null }) {
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');

  const acceptance = userProfile?.legalAcceptance;
  const pendingAcceptance = needsLegalAcceptance(acceptance);
  const consents = userProfile?.consents ?? {};

  async function fetchAllData() {
    if (!user) throw new Error('Você precisa estar logado.');
    const profileSnap = await getDoc(doc(firestore, `users/${user.uid}`));
    const collections = {} as Record<UserDataCollection, Array<Record<string, unknown>>>;
    for (const name of USER_DATA_COLLECTIONS) {
      const snap = await getDocs(collection(firestore, `users/${user.uid}/${name}`));
      collections[name] = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
    return {
      profile: profileSnap.exists() ? { ...profileSnap.data(), id: profileSnap.id } : null,
      collections,
    };
  }

  async function handleExportJson() {
    setBusy('json');
    try {
      const { profile, collections } = await fetchAllData();
      const data = buildDataExport({ profile, collections });
      download(
        JSON.stringify(data, null, 2),
        `fluxopro-meus-dados-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json',
      );
      toast({ title: 'Exportação pronta', description: 'JSON completo da sua conta baixado.' });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Falha ao exportar',
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleExportCsv() {
    setBusy('csv');
    try {
      const { collections } = await fetchAllData();
      const csv = transactionsToCsv(
        collections.transactions,
        collections.accounts,
        collections.categories,
      );
      download(
        csv,
        `fluxopro-lancamentos-${new Date().toISOString().slice(0, 10)}.csv`,
        'text/csv;charset=utf-8',
      );
      toast({ title: 'Exportação pronta', description: 'CSV de lançamentos baixado.' });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Falha ao exportar',
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleAcceptCurrent() {
    if (!user) return;
    setBusy('accept');
    try {
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        { legalAcceptance: buildLegalAcceptance('settings') },
        { merge: true },
      );
      toast({ title: 'Aceite registrado', description: 'Versões atuais dos documentos registradas na sua conta.' });
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível registrar', description: 'Tente novamente.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleConsent(key: 'notifications' | 'productCommunications', value: boolean) {
    if (!user) return;
    setBusy(key);
    try {
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        {
          consents: {
            ...consents,
            [key]: value,
            [`${key}UpdatedAt`]: new Date().toISOString(),
          },
        },
        { merge: true },
      );
      toast({
        title: value ? 'Consentimento ativado' : 'Consentimento revogado',
        description: value
          ? 'Você pode desligar quando quiser aqui em Ajustes.'
          : 'Não usaremos mais esse consentimento opcional.',
      });
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível salvar', description: 'Tente novamente.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleDeleteAccount() {
    if (!user || !auth.currentUser) return;
    if (confirmText.trim().toUpperCase() !== 'EXCLUIR' || !password) return;
    setBusy('delete');
    try {
      // Reautenticação recente é exigida pelo Firebase para excluir o login.
      const email = auth.currentUser.email ?? `${userProfile?.phoneNumber ?? ''}@fluxopro.com`;
      const credential = EmailAuthProvider.credential(email, password);
      await reauthenticateWithCredential(auth.currentUser, credential);

      // Apaga todas as subcoleções do usuário em lotes (limite de 500/lote).
      for (const name of USER_DATA_COLLECTIONS) {
        const snap = await getDocs(collection(firestore, `users/${user.uid}/${name}`));
        for (let i = 0; i < snap.docs.length; i += 400) {
          const batch = writeBatch(firestore);
          snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
      await deleteDoc(doc(firestore, `users/${user.uid}`));
      await deleteUser(auth.currentUser);

      try {
        LOCAL_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
        localStorage.removeItem(`fluxopro:reminders:${user.uid}`);
        document.cookie = 'sidebar_state=; path=/; max-age=0';
      } catch {
        /* armazenamento local indisponível */
      }
      setDeleteOpen(false);
      router.push('/excluir-conta?excluida=1');
    } catch (error) {
      let description = 'Não foi possível excluir agora. Tente novamente.';
      if (error instanceof FirebaseError) {
        if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          description = 'Senha incorreta. Confira e tente de novo — nada foi apagado.';
        } else if (error.code === 'auth/requires-recent-login') {
          description =
            'Por segurança, saia da conta, entre novamente e repita a exclusão logo em seguida.';
        } else if (error.code === 'auth/too-many-requests') {
          description = 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
        }
      }
      toast({ variant: 'destructive', title: 'Exclusão não concluída', description });
    } finally {
      setBusy(null);
      setPassword('');
    }
  }

  return (
    <Card className="luxury-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          Privacidade e seus dados
        </CardTitle>
        <CardDescription>
          Seus direitos pela LGPD, sem burocracia: exportar, revogar consentimentos opcionais
          e excluir a conta.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm leading-6">
          {acceptance && !pendingAcceptance ? (
            <p>
              Você aceitou os Termos v{acceptance.termsVersion} e a Privacidade v
              {acceptance.privacyVersion} em{' '}
              {new Date(acceptance.acceptedAt).toLocaleString('pt-BR')}.
            </p>
          ) : (
            <>
              <p>
                {acceptance
                  ? `Você aceitou versões anteriores (Termos v${acceptance.termsVersion}, Privacidade v${acceptance.privacyVersion}). As versões atuais são Termos v${LEGAL_VERSIONS.terms} e Privacidade v${LEGAL_VERSIONS.privacy}.`
                  : `Ainda não há aceite registrado das versões atuais (Termos v${LEGAL_VERSIONS.terms}, Privacidade v${LEGAL_VERSIONS.privacy}).`}
              </p>
              <Button className="mt-3" onClick={handleAcceptCurrent} disabled={busy === 'accept'}>
                {busy === 'accept' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Ler e aceitar versões atuais
              </Button>
            </>
          )}
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/termos" className="font-medium text-primary underline underline-offset-4">Termos de uso</Link>
            <Link href="/privacidade" className="font-medium text-primary underline underline-offset-4">Privacidade (LGPD)</Link>
            <Link href="/cookies" className="font-medium text-primary underline underline-offset-4">Cookies</Link>
            <Link href="/excluir-conta" className="font-medium text-primary underline underline-offset-4">Excluir minha conta</Link>
          </p>
        </div>

        <div>
          <h3 className="font-semibold">Exportar meus dados</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            JSON com perfil, contas, categorias, orçamentos, metas e lançamentos; CSV só com
            os lançamentos, para planilha.
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <Button onClick={handleExportJson} disabled={busy !== null} variant="secondary">
              {busy === 'json' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Baixar JSON completo
            </Button>
            <Button onClick={handleExportCsv} disabled={busy !== null} variant="secondary">
              {busy === 'csv' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileSpreadsheet className="mr-2 h-4 w-4" />}
              Baixar CSV de lançamentos
            </Button>
          </div>
        </div>

        <div className="grid gap-4">
          <h3 className="font-semibold">Consentimentos opcionais</h3>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Notificações e lembretes</p>
              <p className="text-sm text-muted-foreground">
                Avisos de vencimento e lembretes no app. A permissão do aparelho também pode
                ser revogada nas configurações do Android.
              </p>
            </div>
            <Switch
              checked={consents.notifications === true}
              disabled={busy !== null}
              onCheckedChange={(value) => void handleConsent('notifications', value)}
              aria-label="Consentimento para notificações e lembretes"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Comunicações sobre o produto</p>
              <p className="text-sm text-muted-foreground">
                Novidades e melhorias do FluxoPro. Sem publicidade de terceiros.
              </p>
            </div>
            <Switch
              checked={consents.productCommunications === true}
              disabled={busy !== null}
              onCheckedChange={(value) => void handleConsent('productCommunications', value)}
              aria-label="Consentimento para comunicações sobre o produto"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <h3 className="font-semibold text-destructive">Excluir minha conta</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Apaga seu perfil, contas, categorias, orçamentos, metas, lançamentos e seu acesso
            de login. É irreversível — exporte antes se quiser guardar uma cópia. Assinaturas
            em lojas de aplicativos precisam ser canceladas também na loja.
          </p>
          <Button
            variant="destructive"
            className="mt-3"
            onClick={() => setDeleteOpen(true)}
            disabled={busy !== null}
          >
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Excluir conta e dados
          </Button>
        </div>
      </CardContent>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (busy !== 'delete') {
            setDeleteOpen(open);
            if (!open) {
              setConfirmText('');
              setPassword('');
            }
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir conta definitivamente?</AlertDialogTitle>
            <AlertDialogDescription>
              Serão apagados seu perfil, contas, categorias, orçamentos, metas, lançamentos e
              seu login. Não há como desfazer. Para confirmar, digite EXCLUIR e informe sua
              senha.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="delete-confirm">Digite EXCLUIR</Label>
              <Input
                id="delete-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
                placeholder="EXCLUIR"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="delete-password">Sua senha</Label>
              <PasswordInput
                id="delete-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy === 'delete'}>Cancelar</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={
                busy === 'delete' ||
                confirmText.trim().toUpperCase() !== 'EXCLUIR' ||
                !password
              }
              onClick={() => void handleDeleteAccount()}
            >
              {busy === 'delete' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Excluir definitivamente
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
