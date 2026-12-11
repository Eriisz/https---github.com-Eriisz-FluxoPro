import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FluxoPro — Seu dinheiro em fluxo',
    short_name: 'FluxoPro',
    description:
      'Inteligência financeira pessoal: score de saúde, valor seguro para gastar, fôlego de caixa, cenários e próximas ações. Sem conectar sua conta bancária.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'pt-BR',
    background_color: '#14100a',
    theme_color: '#14100a',
    categories: ['finance', 'productivity'],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
    shortcuts: [
      {
        name: 'Inteligência financeira',
        short_name: 'Inteligência',
        description: 'Score, valor seguro para gastar e próximas ações',
        url: '/inteligencia',
      },
      {
        name: 'Painel',
        short_name: 'Painel',
        description: 'Resumo financeiro do mês',
        url: '/',
      },
    ],
  };
}
