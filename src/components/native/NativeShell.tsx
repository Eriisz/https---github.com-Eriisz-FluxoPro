'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { initNativeShell, isNative, listenNativeNavigation } from '@/lib/native';

/** Inicializa a casca nativa (splash, status bar, deep link, botão voltar). Na web, não faz nada. */
export function NativeShell() {
  const router = useRouter();

  useEffect(() => {
    if (!isNative()) return;
    void initNativeShell();
    let cleanup: (() => void) | undefined;
    void listenNativeNavigation({
      onDeepLink: (url) => {
        try {
          const parsed = new URL(url);
          const path = parsed.protocol === 'fluxopro:'
            ? `/${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, '') || '/'
            : parsed.pathname;
          router.push(path || '/');
        } catch { /* link inválido é ignorado */ }
      },
      onBackButton: () => false,
    }).then((remove) => { cleanup = remove; });
    return () => cleanup?.();
  }, [router]);

  return null;
}
