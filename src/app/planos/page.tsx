import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, Minus, ShieldCheck } from 'lucide-react';
import { PublicPage } from '@/components/commercial/PublicChrome';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Planos',
  description:
    'Planos FluxoPro Essencial, Pro e Família: organização financeira, inteligência completa, cenários e metas para a casa inteira.',
};

type Plan = {
  name: string;
  price: string;
  period: string;
  description: string;
  highlighted?: boolean;
  features: string[];
};

const plans: Plan[] = [
  {
    name: 'Essencial',
    price: 'R$ 0',
    period: 'para começar',
    description: 'Para sair da planilha e enxergar o mês com clareza.',
    features: [
      'Contas, cartões e categorias',
      'Lançamentos manuais ilimitados',
      'Orçamentos e metas',
      'Lembretes de vencimento',
      'Importação de extrato em CSV',
      'Demonstração e painel do mês',
    ],
  },
  {
    name: 'Pro',
    price: 'R$ 19,90',
    period: 'por mês',
    description: 'A inteligência completa para decidir melhor todo mês.',
    highlighted: true,
    features: [
      'Tudo do Essencial',
      'Score de saúde financeira explicado',
      'Valor seguro para gastar e fôlego de caixa',
      'Detecção de assinaturas, anomalias e desvios',
      'Cenários de 12 meses e simulador interativo',
      'Próximas melhores ações priorizadas',
      'Regra 50/30/20 adaptada à sua renda',
    ],
  },
  {
    name: 'Família',
    price: 'R$ 34,90',
    period: 'por mês, até 5 pessoas',
    description: 'Para organizar a casa inteira sem perder a privacidade de cada um.',
    features: [
      'Tudo do Pro para até 5 pessoas',
      'Metas compartilhadas da casa',
      'Visão consolidada de compromissos',
      'Orçamentos por pessoa e da família',
      'Prioridade em novidades do produto',
    ],
  },
];

const comparison: Array<[string, boolean, boolean, boolean]> = [
  ['Contas, cartões, categorias e metas', true, true, true],
  ['Importação manual em CSV', true, true, true],
  ['Orçamentos e lembretes', true, true, true],
  ['Score de saúde financeira', false, true, true],
  ['Valor seguro para gastar e fôlego', false, true, true],
  ['Assinaturas, anomalias e desvios', false, true, true],
  ['Cenários e simulador de 12 meses', false, true, true],
  ['Até 5 pessoas com metas da casa', false, false, true],
];

function Cell({ included, label }: { included: boolean; label: string }) {
  return included ? (
    <span className="inline-flex items-center justify-center text-primary" aria-label={`${label}: incluído`}>
      <Check className="h-5 w-5" aria-hidden="true" />
    </span>
  ) : (
    <span className="inline-flex items-center justify-center text-muted-foreground/50" aria-label={`${label}: não incluído`}>
      <Minus className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

export default function PlanosPage() {
  return (
    <PublicPage>
      <section className="mx-auto w-full max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Planos FluxoPro</p>
          <h1 className="mt-4 font-headline text-5xl font-bold tracking-tight">
            Clareza que cabe no seu mês.
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Comece grátis, evolua para a inteligência completa quando quiser e traga a família
            quando a organização virar projeto da casa.
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={cn(
                'relative h-full',
                plan.highlighted && 'border-primary/50 shadow-xl ring-1 ring-primary/30',
              )}
            >
              {plan.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                  Mais escolhido
                </span>
              ) : null}
              <CardContent className="flex h-full flex-col p-7">
                <h2 className="font-headline text-2xl font-bold">{plan.name}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{plan.description}</p>
                <p className="mt-5">
                  <span className="font-headline text-4xl font-bold">{plan.price}</span>{' '}
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 space-y-2">
                  <Button asChild className="w-full" variant={plan.highlighted ? 'default' : 'outline'}>
                    <Link href="/signup">
                      Começar no {plan.name}
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" className="w-full">
                    <Link href="/demo">Ver demonstração antes</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="mx-auto mt-8 flex max-w-3xl items-start justify-center gap-2 text-center text-sm leading-6 text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          Nenhum plano pede senha de banco ou conexão automática com sua conta. Você importa
          extratos em CSV e lança o dia a dia quando quiser.
        </p>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <h2 className="text-center font-headline text-3xl font-bold">Compare os recursos</h2>
        <div className="mt-8 overflow-x-auto rounded-2xl border border-primary/10 bg-card">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">Comparação de recursos entre os planos Essencial, Pro e Família</caption>
            <thead>
              <tr className="border-b border-primary/10 text-left">
                <th scope="col" className="p-4 font-semibold">Recurso</th>
                <th scope="col" className="p-4 text-center font-semibold">Essencial</th>
                <th scope="col" className="p-4 text-center font-semibold text-primary">Pro</th>
                <th scope="col" className="p-4 text-center font-semibold">Família</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(([label, essencial, pro, familia]) => (
                <tr key={label} className="border-b border-primary/5 last:border-0">
                  <th scope="row" className="p-4 text-left font-normal">{label}</th>
                  <td className="p-4 text-center"><Cell included={essencial} label={`Essencial — ${label}`} /></td>
                  <td className="p-4 text-center"><Cell included={pro} label={`Pro — ${label}`} /></td>
                  <td className="p-4 text-center"><Cell included={familia} label={`Família — ${label}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-10 text-center">
          <Button asChild size="lg">
            <Link href="/signup">
              Criar conta e começar
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </PublicPage>
  );
}
