import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { LEGAL_VERSIONS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Cookies e armazenamento local',
  description:
    'Quais cookies e armazenamento local o FluxoPro usa: apenas itens essenciais de autenticação e preferências e medição agregada de desempenho, sem publicidade.',
};

const sections: LegalSection[] = [
  {
    title: 'Resumo honesto',
    paragraphs: [
      'O FluxoPro não usa cookies de publicidade, não rastreia você entre sites e não vende dados de navegação. Por isso não exibimos banner de consentimento teatral: o que existe é armazenamento essencial para o app funcionar e lembrar suas preferências, mais medição agregada de desempenho das páginas.',
      'Se um dia adicionarmos analytics de produto ou qualquer rastreamento não essencial, esta página será atualizada antes, com nova versão, e pediremos consentimento quando a lei exigir.',
    ],
  },
  {
    title: 'Armazenamento essencial de autenticação',
    bullets: [
      'Firebase Authentication: mantém sua sessão de login no navegador/aplicativo (armazenamento local/IndexedDB gerenciado pelo SDK do Firebase). Sem isso, você teria que entrar a cada página. É apagado ao sair da conta ou excluir a conta.',
      'Esses itens servem só para autenticar você na sua própria conta e não são usados para publicidade.',
    ],
  },
  {
    title: 'Preferências salvas no seu aparelho',
    paragraphs: [
      'Guardamos no armazenamento local do navegador (localStorage), apenas no seu aparelho:',
    ],
    bullets: [
      'theme, palette e colorblind: tema claro/escuro, paleta de cores e modo de acessibilidade para daltonismo.',
      'isBalanceVisible: se os saldos aparecem ou ficam ocultos.',
      'fluxopro-saved-searches: buscas recentes que você salvou na pesquisa do app.',
      'fluxopro:reminders:<sua conta>: estado dos lembretes que você marcou como vistos/concluídos.',
      'Cookie de estado da barra lateral (sidebar): lembra se o menu está aberto ou fechado, por até 7 dias.',
    ],
  },
  {
    title: 'Medição de desempenho',
    paragraphs: [
      'O site usa a Vercel Speed Insights para medir desempenho agregado das páginas (tempos de carregamento e métricas de experiência), sem identificar você individualmente e sem cookies de rastreamento publicitário. Esses dados ajudam a manter o FluxoPro rápido.',
      'Não usamos Google Analytics, pixels de redes sociais nem SDKs de anúncios nesta versão.',
    ],
  },
  {
    title: 'Aplicativo Android',
    paragraphs: [
      'No app Android, valem as mesmas regras: sessão de login e preferências ficam no aparelho, o backup automático do Android está desligado para o FluxoPro e permissões como notificações e câmera só são usadas se você conceder. A biometria é processada pelo sistema do aparelho e não gera cookie nem dado enviado ao FluxoPro.',
    ],
  },
  {
    title: 'Como apagar ou bloquear',
    bullets: [
      'Sair da conta encerra a sessão salva neste aparelho.',
      'Limpar dados do site/app nas configurações do navegador ou do Android apaga preferências e sessão locais; você precisará entrar novamente e suas preferências voltarão ao padrão.',
      'Bloquear todo o armazenamento local no navegador pode impedir o login e o funcionamento do app, porque a autenticação depende dele.',
      'Excluir a conta pelo app também limpa as chaves locais do FluxoPro neste aparelho.',
    ],
  },
  {
    title: 'Alterações',
    paragraphs: [
      'Mudanças relevantes nesta página geram nova versão no histórico abaixo e comunicação no app ou por canal oficial antes da vigência.',
    ],
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies e armazenamento local"
      intro="Só o essencial: sessão de login, suas preferências no aparelho e medição agregada de desempenho. Sem publicidade e sem rastreamento entre sites."
      version={LEGAL_VERSIONS.cookies}
      sections={sections}
    />
  );
}
