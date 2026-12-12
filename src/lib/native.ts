/**
 * Ponte nativa do FluxoPro (Capacitor / Google Play).
 *
 * Na web tudo degrada sem erro: as funções retornam valores seguros e
 * nenhum plugin é carregado. No aplicativo Android, chamam os plugins
 * reais do aparelho. Imports são dinâmicos para não pesar nem quebrar
 * o SSR do Next.
 */

export type NativePlatform = 'android' | 'ios' | 'web';

type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

function capacitorGlobal(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap ?? null;
}

export function isNative(): boolean {
  try {
    return capacitorGlobal()?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

export function nativePlatform(): NativePlatform {
  const platform = capacitorGlobal()?.getPlatform?.();
  return platform === 'android' || platform === 'ios' ? platform : 'web';
}

async function load<T>(loader: () => Promise<T>): Promise<T | null> {
  if (!isNative()) return null;
  try {
    return await loader();
  } catch {
    return null;
  }
}

/** Esconde a splash e aplica a barra de status da marca. Chamar na abertura. */
export async function initNativeShell(): Promise<void> {
  const splash = await load(() => import('@capacitor/splash-screen'));
  const statusBar = await load(() => import('@capacitor/status-bar'));
  try {
    await statusBar?.StatusBar.setStyle({ style: statusBar.Style.Dark });
    await statusBar?.StatusBar.setBackgroundColor({ color: '#14100a' });
  } catch { /* barra de status é cosmética */ }
  try {
    await splash?.SplashScreen.hide();
  } catch { /* splash já escondida */ }
}

export async function hapticTap(): Promise<void> {
  const mod = await load(() => import('@capacitor/haptics'));
  try {
    await mod?.Haptics.impact({ style: mod.ImpactStyle.Light });
  } catch { /* sem vibração disponível */ }
}

export async function isOnline(): Promise<boolean> {
  const mod = await load(() => import('@capacitor/network'));
  if (!mod) return typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true;
  try {
    const status = await mod.Network.getStatus();
    return status.connected;
  } catch {
    return true;
  }
}

export type DueReminder = {
  id: number;
  title: string;
  body: string;
  /** Data/hora do aviso (ISO). Avisos no passado são ignorados. */
  at: string;
};

/**
 * Pede permissão de notificação e agenda lembretes locais de vencimento.
 * Retorna quantos foram agendados (0 na web ou sem permissão).
 */
export async function scheduleDueReminders(reminders: DueReminder[]): Promise<number> {
  const mod = await load(() => import('@capacitor/local-notifications'));
  if (!mod) return 0;
  const future = reminders.filter((r) => new Date(r.at).getTime() > Date.now());
  if (future.length === 0) return 0;
  try {
    const permission = await mod.LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') return 0;
    await mod.LocalNotifications.schedule({
      notifications: future.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        schedule: { at: new Date(r.at), allowWhileIdle: true },
        smallIcon: 'ic_stat_fluxopro',
        iconColor: '#c9971c',
      })),
    });
    return future.length;
  } catch {
    return 0;
  }
}

/**
 * Registra o aparelho para push (FCM) e devolve o token para gravação
 * futura na conta do usuário. Retorna null na web, sem permissão ou
 * enquanto o google-services.json não estiver no projeto Android.
 */
export async function registerPush(): Promise<string | null> {
  const mod = await load(() => import('@capacitor/push-notifications'));
  if (!mod) return null;
  try {
    const permission = await mod.PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return null;
    return await new Promise<string | null>((resolve) => {
      const timeout = setTimeout(() => resolve(null), 15000);
      void mod.PushNotifications.addListener('registration', (token) => {
        clearTimeout(timeout);
        resolve(token.value);
      });
      void mod.PushNotifications.addListener('registrationError', () => {
        clearTimeout(timeout);
        resolve(null);
      });
      void mod.PushNotifications.register();
    });
  } catch {
    return null;
  }
}

export async function biometricAvailable(): Promise<boolean> {
  const mod = await load(() => import('@capgo/capacitor-native-biometric'));
  if (!mod) return false;
  try {
    const result = await mod.NativeBiometric.isAvailable({ useFallback: true });
    return result.isAvailable;
  } catch {
    return false;
  }
}

/** Pede a biometria do aparelho. true = confirmado; false = negado/indisponível/web. */
export async function verifyBiometric(reason = 'Confirme para continuar no FluxoPro'): Promise<boolean> {
  const mod = await load(() => import('@capgo/capacitor-native-biometric'));
  if (!mod) return false;
  try {
    await mod.NativeBiometric.verifyIdentity({
      reason,
      title: 'FluxoPro',
      subtitle: 'Desbloqueio por biometria',
      description: reason,
      useFallback: true,
    });
    return true;
  } catch {
    return false;
  }
}

/** Foto de comprovante pela câmera/galeria do sistema. Retorna dataUrl ou null. */
export async function captureReceiptPhoto(): Promise<string | null> {
  const mod = await load(() => import('@capacitor/camera'));
  if (!mod) return null;
  try {
    const photo = await mod.Camera.getPhoto({
      quality: 80,
      allowEditing: false,
      resultType: mod.CameraResultType.DataUrl,
      source: mod.CameraSource.Prompt,
      promptLabelHeader: 'Comprovante',
      promptLabelPhoto: 'Escolher da galeria',
      promptLabelPicture: 'Tirar foto',
    });
    return photo.dataUrl ?? null;
  } catch {
    return null;
  }
}

/** Compartilha texto/link pela folha nativa; na web usa Web Share quando houver. */
export async function shareText(title: string, text: string, url?: string): Promise<boolean> {
  const mod = await load(() => import('@capacitor/share'));
  if (mod) {
    try {
      const can = await mod.Share.canShare();
      if (!can.value) return false;
      await mod.Share.share({ title, text, url, dialogTitle: title });
      return true;
    } catch {
      return false;
    }
  }
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Escuta deep links (fluxopro:// e https do domínio) e o botão voltar
 * do Android. Retorna função para remover os listeners.
 */
export async function listenNativeNavigation(handlers: {
  onDeepLink?: (url: string) => void;
  onBackButton?: () => boolean | void;
}): Promise<() => void> {
  const mod = await load(() => import('@capacitor/app'));
  if (!mod) return () => undefined;
  const handles: Array<{ remove: () => Promise<void> }> = [];
  try {
    if (handlers.onDeepLink) {
      handles.push(await mod.App.addListener('appUrlOpen', ({ url }) => handlers.onDeepLink?.(url)));
    }
    if (handlers.onBackButton) {
      handles.push(await mod.App.addListener('backButton', ({ canGoBack }) => {
        const handled = handlers.onBackButton?.();
        if (!handled && canGoBack) window.history.back();
        else if (!handled) void mod.App.exitApp();
      }));
    }
  } catch { /* listeners são melhoria progressiva */ }
  return () => {
    for (const handle of handles) void handle.remove();
  };
}
