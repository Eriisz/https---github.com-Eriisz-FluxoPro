import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { NativeShell } from '@/components/native/NativeShell';
import { AppLayout } from '@/components/layout/AppLayout';
import { FirebaseClientProvider } from '@/firebase';
import { DataProvider } from '@/context/DataContext';
import { AppearanceProvider } from '@/context/AppearanceContext';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata: Metadata = {
  metadataBase: new URL('https://https-githubcom-eriisz-fluxopro.vercel.app'),
  title: {
    default: 'FluxoPro — Seu dinheiro em fluxo',
    template: '%s | FluxoPro',
  },
  description:
    'Inteligência financeira pessoal sem conectar sua conta bancária: score de saúde financeira, valor seguro para gastar, fôlego de caixa, cenários de 12 meses e próximas ações.',
  applicationName: 'FluxoPro',
  keywords: ['finanças pessoais', 'orçamento', 'metas financeiras', 'cartão de crédito', 'score financeiro', 'FluxoPro'],
  authors: [{ name: 'FluxoPro' }],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'FluxoPro',
    title: 'FluxoPro — Seu dinheiro em fluxo',
    description:
      'Saiba quanto pode gastar, quanto fôlego você tem e qual é a próxima melhor ação com seu dinheiro.',
    url: '/comercial',
  },
  twitter: {
    card: 'summary',
    title: 'FluxoPro — Seu dinheiro em fluxo',
    description:
      'Score financeiro, valor seguro para gastar, cenários e próximas ações — sem Open Finance.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f2e7' },
    { media: '(prefers-color-scheme: dark)', color: '#14100a' },
  ],
};

const applyTheme = `
  (function() {
    const root = document.documentElement;
    const theme = localStorage.getItem('theme');
    const dark = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
    root.dataset.palette = localStorage.getItem('palette') || 'gold';
    root.dataset.colorblind = localStorage.getItem('colorblind') === '1' ? 'on' : 'off';
    delete root.dataset.density;
    localStorage.removeItem('compact');
  })()
`;


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyTheme }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Figtree:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <AppearanceProvider>
            <DataProvider>
              <AppLayout>
                {children}
              </AppLayout>
            </DataProvider>
          </AppearanceProvider>
          <Toaster />
          <NativeShell />
        </FirebaseClientProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
