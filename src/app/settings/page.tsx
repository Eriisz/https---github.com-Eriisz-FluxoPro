'use client';

import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfileForm } from '@/components/settings/ProfileForm';
import { ImportExport } from '@/components/settings/ImportExport';
import { useUser, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { User as UserProfile } from '@/lib/definitions';
import { ThemeSwitcher } from '@/components/settings/ThemeSwitcher';
import { CsvReconciliation } from '@/components/settings/CsvReconciliation';
import { NativeAppCard } from '@/components/native/NativeAppCard';
import { PageSkeleton } from '@/components/shared/PageSkeleton';
import { PrivacyDataCard } from '@/components/legal/PrivacyDataCard';
import { SecurityAccessCard } from '@/components/settings/SecurityAccessCard';
import Link from 'next/link';

export default function SettingsPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (user ? doc(firestore, `users/${user.uid}`) : null),
    [firestore, user]
  );

  const { data: userProfile, isLoading } = useDoc<UserProfile>(userDocRef);

  if (isLoading) {
    return <PageSkeleton title="Ajustes" />;
  }

  return (
    <div className="animate-fluxo-enter flex flex-col gap-8">
      <PageHeader title="Ajustes" />
      <div className="grid gap-6">
        <Card className="luxury-card">
            <CardHeader>
            <CardTitle>Perfil</CardTitle>
            <CardDescription>
                Gerencie as informações do seu perfil.
            </CardDescription>
            </CardHeader>
            <CardContent>
            <ProfileForm userProfile={userProfile} />
            </CardContent>
        </Card>
        
        <Card className="luxury-card">
            <CardHeader>
                <CardTitle>Aparência</CardTitle>
                <CardDescription>
                    Customize a aparência do aplicativo.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <ThemeSwitcher />
            </CardContent>
        </Card>

        <SecurityAccessCard userProfile={userProfile} />
        <PrivacyDataCard userProfile={userProfile} />
        <NativeAppCard />
        <ImportExport />
        <CsvReconciliation />
      </div>
      <footer className="text-center text-sm text-muted-foreground mt-8">
        FluxoPro — Seu dinheiro em fluxo. {' '}
        <Link href="/termos" className="underline underline-offset-4">Termos</Link>{' · '}
        <Link href="/privacidade" className="underline underline-offset-4">Privacidade</Link>{' · '}
        <Link href="/cookies" className="underline underline-offset-4">Cookies</Link>{' · '}
        <Link href="/excluir-conta" className="underline underline-offset-4">Excluir conta</Link>
      </footer>
    </div>
  );
}
