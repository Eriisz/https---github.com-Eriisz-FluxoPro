import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage } from '@/components/commercial/PublicChrome';

export const metadata: Metadata = {
  title: 'Termos de uso',
  description:
    'Termos de uso do FluxoPro: ferramenta de organização e inteligência financeira que não move dinheiro, não paga contas e não acessa seu banco.',
};

const sections: Array<[string, string[]]> = [
  [
    'O serviço',
    [
      'O FluxoPro oferece organização financeira pessoal: contas, cartões, categorias, orçamentos, metas, lembretes, importação manual de extratos em CSV e indicadores de inteligência financeira, como score, valor seguro para gastar, fôlego de caixa, cenários e próximas ações.',
      'O FluxoPro não é instituição financeira, não custodia valores, não executa pagamentos, Pix, transferências ou investimentos e não acessa sua conta bancária. Toda operação com seu dinheiro acontece fora do app, nos canais do seu banco, por sua iniciativa.',
    ],
  ],
  [
    'Sua conta',
    [
      'Você é responsável pelas informações cadastradas, pela guarda da sua senha e pelas atividades realizadas na sua conta. Avise-nos se suspeitar de acesso indevido.',
      'Você pode encerrar sua conta e solicitar a exclusão dos dados associados, conforme a página de privacidade.',
    ],
  ],
  [
    'Dados e importação manual',
    [
      'Os indicadores dependem da qualidade do que você registra ou importa. Lançamentos incompletos, duplicados ou desatualizados geram análises imprecisas — confira extratos importados antes de decidir.',
      'Ao importar arquivos, você declara que tem direito de usar aquelas informações no app.',
    ],
  ],
  [
    'Planos e cobrança',
    [
      'Os planos e preços vigentes são os exibidos na página de planos. Quando a cobrança estiver ativa para a sua conta, condições de renovação, cancelamento e reembolso serão apresentadas antes da contratação, sem cobrança escondida.',
      'Recursos de planos pagos podem evoluir; mudanças relevantes serão comunicadas com antecedência razoável.',
    ],
  ],
  [
    'Limites das recomendações',
    [
      'Score, cenários, simulações e próximas ações são estimativas educacionais baseadas nos seus registros e em premissas simplificadas. Eles não são recomendação personalizada de investimento, crédito ou endividamento, nem garantia de resultado.',
      'Decisões financeiras são suas. Para situações complexas — dívidas relevantes, investimentos, impostos — considere orientação profissional habilitada.',
    ],
  ],
  [
    'Uso aceitável',
    [
      'Não use o FluxoPro para atividades ilícitas, para acessar dados de terceiros sem autorização, para sobrecarregar ou tentar comprometer a segurança do serviço, nem para revender o acesso sem autorização.',
    ],
  ],
  [
    'Disponibilidade e mudanças',
    [
      'Trabalhamos para manter o serviço disponível e seguro, mas podem ocorrer manutenções, falhas de provedores e mudanças de funcionalidades. Sempre que possível, avisaremos com antecedência e preservaremos a exportação dos seus dados.',
    ],
  ],
  [
    'Privacidade',
    [
      'O tratamento de dados pessoais segue a página de privacidade, em conformidade com a Lei Geral de Proteção de Dados (LGPD).',
    ],
  ],
];

export default function TermosPage() {
  return (
    <PublicPage>
      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Legal</p>
        <h1 className="mt-4 font-headline text-5xl font-bold tracking-tight">Termos de uso</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          O acordo em linguagem direta: o FluxoPro organiza e analisa; quem move o dinheiro é
          você, no seu banco.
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
          Veja também a página de{' '}
          <Link href="/privacidade" className="font-medium text-primary underline underline-offset-4">Privacidade</Link>{' '}
          e os <Link href="/planos" className="font-medium text-primary underline underline-offset-4">Planos</Link>.
        </p>
      </article>
    </PublicPage>
  );
}
