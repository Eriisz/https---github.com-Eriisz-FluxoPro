import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage } from '@/components/commercial/PublicChrome';

export const metadata: Metadata = {
  title: 'Privacidade',
  description:
    'Como o FluxoPro trata seus dados: sem senha bancária, sem conexão automática com seu banco, com importação manual e direitos garantidos pela LGPD.',
};

const sections: Array<[string, string[]]> = [
  [
    'O que o FluxoPro é — e o que ele não é',
    [
      'O FluxoPro é uma ferramenta de organização e inteligência financeira pessoal. Ele analisa as informações que você registra para calcular score, valor seguro para gastar, fôlego de caixa, cenários e próximas ações.',
      'O FluxoPro não é um banco, não guarda seu dinheiro, não move valores, não paga Pix ou boleto e não acessa sua conta bancária. Nenhuma operação financeira é executada pelo app.',
    ],
  ],
  [
    'Dados que você fornece',
    [
      'Dados de conta: nome e número de celular usados no cadastro e no login.',
      'Dados financeiros que você registra: contas e cartões cadastrados por você (nome, tipo, limite e dias de fechamento/vencimento), categorias, orçamentos, metas e lançamentos de receitas e despesas.',
      'Arquivos que você envia: extratos em CSV importados manualmente por você para conciliação. Você decide o que importar e pode apagar lançamentos depois.',
      'Nunca pedimos senha do seu banco, número completo de cartão, CVV ou credenciais de instituições financeiras.',
    ],
  ],
  [
    'Como usamos seus dados',
    [
      'Para operar sua conta e exibir painel, histórico, faturas, orçamentos, metas e lembretes.',
      'Para calcular os indicadores de inteligência financeira dentro da sua própria conta.',
      'Para manter segurança, prevenir abuso e melhorar o produto de forma agregada, sem vender seus dados pessoais.',
    ],
  ],
  [
    'Onde os dados ficam',
    [
      'Os dados da conta são armazenados em infraestrutura Firebase (Google), com regras de acesso que restringem cada usuário aos próprios registros. A demonstração pública usa apenas dados fictícios e não grava informações suas.',
    ],
  ],
  [
    'Compartilhamento',
    [
      'Não vendemos seus dados. O compartilhamento se limita aos provedores de infraestrutura necessários para operar o serviço (como hospedagem e banco de dados) e a obrigações legais, quando aplicáveis.',
    ],
  ],
  [
    'Seus direitos (LGPD)',
    [
      'Você pode acessar, corrigir e exportar seus dados dentro do app, além de solicitar a exclusão da conta e dos dados associados.',
      'Você também pode pedir informações sobre o tratamento dos seus dados e revogar consentimentos, observadas as obrigações legais de retenção quando existirem.',
    ],
  ],
  [
    'Segurança e boas práticas',
    [
      'Use uma senha exclusiva para o FluxoPro e não compartilhe seu acesso. Como o app não se conecta ao seu banco, um vazamento de senha do FluxoPro não dá acesso à sua conta bancária — mas pode expor seu histórico financeiro registrado, então proteja bem seu login.',
    ],
  ],
  [
    'Alterações nesta política',
    [
      'Se esta política mudar de forma relevante, avisaremos no app ou por canal oficial antes da vigência da nova versão.',
    ],
  ],
];

export default function PrivacidadePage() {
  return (
    <PublicPage>
      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Legal</p>
        <h1 className="mt-4 font-headline text-5xl font-bold tracking-tight">Privacidade</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          Em linguagem simples: seus dados financeiros são seus. O FluxoPro só trabalha com o que
          você registra ou importa manualmente — sem senha de banco e sem conexão automática com
          sua conta.
        </p>
        <div className="mt-12 space-y-10">
          {sections.map(([title, paragraphs]) => (
            <section key={title}>
              <h2 className="font-headline text-2xl font-bold">{title}</h2>
              {paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 leading-7 text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
        <p className="mt-12 rounded-2xl border border-primary/15 bg-primary/5 p-5 text-sm leading-6">
          Veja também os <Link href="/termos" className="font-medium text-primary underline underline-offset-4">Termos de uso</Link>{' '}
          para entender os limites do serviço e suas responsabilidades ao usar o FluxoPro.
        </p>
      </article>
    </PublicPage>
  );
}
