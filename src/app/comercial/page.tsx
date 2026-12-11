import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  Check,
  CreditCard,
  FileUp,
  Gauge,
  LineChart,
  PiggyBank,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { FluxoProMark } from '@/components/brand/FluxoProLogo';
import { PublicPage } from '@/components/commercial/PublicChrome';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Inteligência financeira pessoal',
  description:
    'FluxoPro: score de saúde financeira, valor seguro para gastar, fôlego de caixa, detecção de assinaturas e cenários de 12 meses. Comece pela demonstração, sem conectar seu banco.',
};

const features = [
  {
    icon: Gauge,
    title: 'Score que se explica',
    text: 'Um número de 0 a 100 com os fatores por trás dele: poupança, fôlego, cartão, orçamento, pagamentos e metas.',
  },
  {
    icon: Wallet,
    title: 'Valor seguro para gastar',
    text: 'Quanto você ainda pode gastar até o fim do mês — e por dia — sem comprometer contas, faturas e reserva.',
  },
  {
    icon: CalendarClock,
    title: 'Fôlego de caixa',
    text: 'Quantos meses seu saldo cobre se a renda parar. O indicador que transforma ansiedade em plano.',
  },
  {
    icon: Repeat,
    title: 'Assinaturas sob controle',
    text: 'O FluxoPro detecta recorrências e assinaturas prováveis e mostra o custo mensal e anual de cada uma.',
  },
  {
    icon: TriangleAlert,
    title: 'Anomalias e desvios',
    text: 'Gasto fora do padrão e categoria que disparou contra a média histórica aparecem antes de virar problema.',
  },
  {
    icon: LineChart,
    title: 'Cenários de 12 meses',
    text: 'Projeções conservadora, base e otimista, com simulador de renda, corte de despesas e aporte extra.',
  },
  {
    icon: CreditCard,
    title: 'Cartão sem susto',
    text: 'Faturas, parcelas, limites e pressão do cartão sobre a renda, sempre visíveis e antecipados.',
  },
  {
    icon: Target,
    title: 'Metas com data e aporte',
    text: 'Quanto guardar por mês para chegar lá no prazo — e como acelerar sem apertar o caixa.',
  },
];

const faqs = [
  {
    question: 'Preciso conectar minha conta bancária?',
    answer:
      'Não. O FluxoPro funciona com lançamentos manuais e importação de extratos em CSV que você mesmo envia. Você mantém o controle total sobre o que entra no app, sem compartilhar senha de banco.',
  },
  {
    question: 'O FluxoPro move meu dinheiro ou paga contas?',
    answer:
      'Não. Ele é uma ferramenta de organização e inteligência: lê o que você registrou, calcula e recomenda. Pagamentos, Pix e transferências continuam acontecendo no seu banco, por você.',
  },
  {
    question: 'Como o score financeiro é calculado?',
    answer:
      'Ele combina capacidade de poupar, fôlego de caixa, pressão de cartão, aderência ao orçamento, pagamentos em dia e progresso em metas. Cada fator é exibido com sua pontuação, sem caixa-preta.',
  },
  {
    question: 'Posso testar antes de criar conta?',
    answer:
      'Sim. A demonstração usa dados fictícios e mostra painel, faturas e a inteligência comercial funcionando, sem gravar nada.',
  },
  {
    question: 'Meus dados ficam onde?',
    answer:
      'Na sua conta, em infraestrutura Firebase, com acesso restrito ao seu usuário. Você pode exportar seus dados e solicitar a exclusão da conta. Detalhes na página de privacidade.',
  },
];

export default function ComercialPage() {
  return (
    <PublicPage>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_420px_at_15%_-10%,hsl(var(--primary)/0.22),transparent_55%),radial-gradient(760px_380px_at_95%_0%,hsl(var(--primary)/0.14),transparent_50%)]"
        />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-24 lg:pt-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Inteligência financeira pessoal
            </p>
            <h1 className="mt-6 font-headline text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
              Seu dinheiro,
              <span className="block text-primary">em fluxo.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              O FluxoPro transforma lançamentos e extratos importados em decisões claras: quanto
              você pode gastar com segurança, quanto fôlego tem, onde o dinheiro está vazando e
              qual é a próxima melhor ação.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/signup">
                  Criar conta gratuita
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/demo">Ver demonstração</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {['Sem conectar seu banco', 'Sem senha bancária', 'Comece em minutos'].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Cartão de comando — prévia do produto */}
          <div className="relative" aria-label="Prévia do painel de inteligência do FluxoPro">
            <Card className="luxury-card overflow-hidden">
              <CardContent className="p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <FluxoProMark className="h-11 w-11" />
                    <div>
                      <p className="font-semibold">Comando financeiro</p>
                      <p className="text-xs text-muted-foreground">Atualizado com seus lançamentos</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    Saudável
                  </span>
                </div>
                <div className="mt-8 flex items-end gap-3">
                  <p className="font-headline text-7xl font-bold leading-none">82</p>
                  <div className="pb-1">
                    <p className="text-sm font-medium">Score de saúde</p>
                    <p className="text-xs text-muted-foreground">de 0 a 100, com fatores explicados</p>
                  </div>
                </div>
                <div
                  className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label="Barra de score em 82 de 100"
                >
                  <div className="h-full w-[82%] rounded-full bg-primary" />
                </div>
                <dl className="mt-8 grid grid-cols-2 gap-4">
                  {[
                    ['Seguro para gastar', 'R$ 1.840', 'até o fim do mês'],
                    ['Por dia', 'R$ 92', 'sem apertar o caixa'],
                    ['Fôlego', '5,4 meses', 'de despesas cobertas'],
                    ['Próxima ação', 'Aporte da meta', 'reserva de emergência'],
                  ].map(([label, value, hint]) => (
                    <div key={label} className="rounded-xl border border-primary/10 bg-background/60 p-4">
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
                      <dd className="mt-1 text-xl font-bold">{value}</dd>
                      <dd className="text-xs text-muted-foreground">{hint}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-6 flex items-start gap-2 rounded-xl bg-primary/10 p-4 text-sm leading-6">
                  <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  Assinaturas detectadas somam R$ 259/mês. Revisar duas delas libera R$ 1.900 por ano
                  para a sua meta.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="border-t border-primary/10 bg-card/40">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="font-headline text-4xl font-bold tracking-tight">
              Não é mais uma planilha. É um copiloto.
            </h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              Contas, cartões, categorias, orçamentos, metas e lembretes continuam aqui — agora
              com uma camada de inteligência que interpreta tudo e aponta o próximo passo.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card key={feature.title} className="h-full">
                <CardContent className="p-5">
                  <feature.icon className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h3 className="mt-4 font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-headline text-4xl font-bold tracking-tight">
              Comece sem Open Finance, sem fricção.
            </h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              Você não precisa autorizar acesso ao banco para ter clareza. Importe o extrato em
              CSV quando quiser atualizar, lance o dia a dia em segundos e deixe a inteligência
              trabalhar sobre os seus dados.
            </p>
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-sm leading-6">
                <strong>Privacidade por desenho:</strong> nenhuma senha bancária, nenhuma conexão
                automática com sua conta. O que entra no FluxoPro é o que você escolhe enviar.
              </p>
            </div>
          </div>
          <ol className="space-y-4">
            {[
              {
                icon: FileUp,
                title: '1. Traga seus dados',
                text: 'Importe extratos em CSV, cadastre contas e cartões ou comece pelos lançamentos manuais.',
              },
              {
                icon: BrainCircuit,
                title: '2. Receba o diagnóstico',
                text: 'Score, valor seguro para gastar, fôlego, assinaturas, anomalias e desvios por categoria.',
              },
              {
                icon: PiggyBank,
                title: '3. Execute a próxima ação',
                text: 'Ações priorizadas com impacto estimado: cortar, renegociar, aportar ou acelerar a meta.',
              },
              {
                icon: LineChart,
                title: '4. Simule antes de decidir',
                text: 'Teste aumento de renda, corte de despesas e aporte extra em cenários de 12 meses.',
              },
            ].map((step) => (
              <li key={step.title}>
                <Card>
                  <CardContent className="flex gap-4 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <step.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold">{step.title}</span>
                      <span className="mt-1 block text-sm leading-6 text-muted-foreground">{step.text}</span>
                    </span>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Planos resumidos */}
      <section className="border-t border-primary/10 bg-card/40">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-4xl font-bold tracking-tight">Planos para cada momento</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">
                Comece no Essencial, destrave a inteligência completa no Pro e organize a casa
                inteira no Família.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/planos">
                Comparar planos
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ['Essencial', 'R$ 0', 'Para sair da planilha e enxergar o mês.'],
              ['Pro', 'R$ 19,90/mês', 'Inteligência completa, cenários e simulador.'],
              ['Família', 'R$ 34,90/mês', 'Até 5 pessoas com metas e visão da casa.'],
            ].map(([name, price, text]) => (
              <Card key={name} className={name === 'Pro' ? 'border-primary/40 shadow-lg' : undefined}>
                <CardContent className="p-6">
                  <p className="font-semibold">{name}</p>
                  <p className="mt-2 font-headline text-3xl font-bold">{price}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="text-center font-headline text-4xl font-bold tracking-tight">Perguntas frequentes</h2>
        <div className="mt-10 space-y-4">
          {faqs.map((faq) => (
            <details key={faq.question} className="group rounded-2xl border border-primary/10 bg-card p-5">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                {faq.question}
              </summary>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-12 rounded-3xl bg-[#14100a] p-8 text-center text-[#f7f2e7] sm:p-12">
          <FluxoProMark className="mx-auto h-14 w-14" />
          <h2 className="mt-5 font-headline text-3xl font-bold sm:text-4xl">
            Veja seu dinheiro em fluxo hoje.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#f7f2e7]/75">
            Explore a demonstração com dados fictícios ou crie sua conta e importe o primeiro
            extrato em minutos.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">Criar conta</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-[#f7f2e7]/30 bg-transparent text-[#f7f2e7] hover:bg-[#f7f2e7]/10 hover:text-[#f7f2e7]"
            >
              <Link href="/demo">Abrir demonstração</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicPage>
  );
}
