'use client';

import { useEffect, useState } from 'react';
import { BellRing, Fingerprint, Share2, Smartphone } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  biometricAvailable,
  hapticTap,
  isNative,
  registerPush,
  scheduleDueReminders,
  shareText,
  verifyBiometric,
} from '@/lib/native';

/**
 * Recursos reais do aplicativo no celular. Fora do app nativo, mostra só
 * o convite discreto; dentro dele, cada botão chama a ponte nativa.
 */
export function NativeAppCard() {
  const { toast } = useToast();
  const [native, setNative] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const inApp = isNative();
    setNative(inApp);
    if (inApp) void biometricAvailable().then(setHasBiometric);
  }, []);

  const activateNotifications = async () => {
    setBusy('notifications');
    try {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
      tomorrow.setHours(9, 0, 0, 0);
      const scheduled = await scheduleDueReminders([{
        id: 9001,
        title: 'FluxoPro',
        body: 'Lembretes de vencimento ativados neste aparelho.',
        at: tomorrow.toISOString(),
      }]);
      const pushToken = await registerPush();
      await hapticTap();
      toast({
        title: scheduled > 0 || pushToken ? 'Notificações ativadas' : 'Permissão não concedida',
        description: scheduled > 0 || pushToken
          ? 'Você receberá lembretes de vencimento neste aparelho.'
          : 'Ative as notificações do FluxoPro nas configurações do Android.',
      });
    } finally {
      setBusy(null);
    }
  };

  const testBiometric = async () => {
    setBusy('biometric');
    try {
      const ok = await verifyBiometric('Confirme sua identidade para proteger o FluxoPro');
      toast({
        title: ok ? 'Biometria confirmada' : 'Biometria não confirmada',
        description: ok
          ? 'Este aparelho pode proteger o acesso ao FluxoPro.'
          : 'Nenhuma alteração foi feita na sua conta.',
      });
    } finally {
      setBusy(null);
    }
  };

  const shareApp = async () => {
    setBusy('share');
    try {
      const shared = await shareText(
        'FluxoPro',
        'Conheça o FluxoPro: score financeiro, metas e valor seguro para gastar, sem conectar seu banco.',
        'https://https-githubcom-eriisz-fluxopro.vercel.app/comercial',
      );
      if (!shared) {
        toast({ title: 'Compartilhamento indisponível neste aparelho' });
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="luxury-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-primary" />
          Aplicativo no celular
        </CardTitle>
        <CardDescription>
          {native
            ? 'Recursos deste aparelho: lembretes de vencimento, biometria e compartilhamento.'
            : 'No aplicativo Android, você recebe lembretes de vencimento, desbloqueio por biometria e foto de comprovantes.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {native && (
          <>
            <Button onClick={activateNotifications} disabled={busy !== null}>
              <BellRing className="mr-2 h-4 w-4" />
              {busy === 'notifications' ? 'Ativando...' : 'Ativar notificações'}
            </Button>
            {hasBiometric && (
              <Button variant="outline" onClick={testBiometric} disabled={busy !== null}>
                <Fingerprint className="mr-2 h-4 w-4" />
                {busy === 'biometric' ? 'Aguardando...' : 'Testar biometria'}
              </Button>
            )}
          </>
        )}
        <Button variant="outline" onClick={shareApp} disabled={busy !== null}>
          <Share2 className="mr-2 h-4 w-4" />
          Compartilhar o FluxoPro
        </Button>
      </CardContent>
    </Card>
  );
}
