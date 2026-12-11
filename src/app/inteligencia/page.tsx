'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  CreditCard,
  Gauge,
  LineChart,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Target,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { useData } from '@/context/DataContext';
import {
  buildCommercialIntelligence,
  simulateCommercial,
} from '@/lib/commercial-engine';
import { formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function InteligenciaPage() {
  const { accounts, categories, budgets, goals, allTransactions, isBalanceVisible } = useData();
  const [incomeChange, setIncomeChange] = useState(0);
  const [expenseCut, setExpenseCut] = useState(0);
  const [extraContribution, setExtraContribution] = useState(200);

  const input = useMemo(
    () => ({ accounts, categories, budgets, goals, transactions: allTransactions }),
    [accounts, categories, budgets, goals, allTransactions],
  );
  const intelligence = useMemo(() => buildCommercialIntelligence(input), [input]);
  const simulation = useMemo(
    () =>
      simulateCommercial(input, {
        incomeChangePercent: incomeChange,
        expenseCutPercent: expenseCut,
        extraMonthlyContribution: extraContribution,
      }),
    [input, incomeChange, expenseCut, extraContribution],
  );
  const money = (value: number) => (isBalanceVisible ? formatCurrency(value) : '•••••');
  const percent = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

  if (!intelligence.hasData) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Inteligência financeira" />
        <EmptyState
          icon={<BrainCircuit className="h-7 w-7" aria-hidden="true" />}
          title="Sua inteligência começa com o primeiro lançamento"
          description="Importe um extrato em CSV ou registre receitas e despesas para ver score, valor seguro para gastar, fôlego, cenários e próximas ações."
        />
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connections">
              Importar extrato
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/demo">Ver como funciona na demonstração</Link>
          </Button>
        </div>
      </div>
    );
  }

  const goal = intelligence.goalAcceleration;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inteligência financeira" />
      <p className="-mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Diagnóstico comercial dos seus números: score explicado, valor seguro para gastar,
        fôlego, pressão de cartão, recorrências, anomalias, cenários e a próxima melhor ação.
      </p>

      {/* Score + comando */}
      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]" aria-label="Score e comando financeiro">
        <Card className="luxury-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
                <Gauge className="h-5 w-5 text-primary" aria-hidden="true" />
                Score de saúde
              </h2>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {intelligence.scoreLabel}
              </span>
            </div>
            <p className="mt-5 font-headline text-7xl font-bold leading-none">
              {intelligence.score}
              <span className="ml-2 text-lg font-medium text-muted-foreground">/ 100</span>
            </p>
            <Progress value={intelligence.score} className="mt-4" aria-label={`Score ${intelligence.score} de 100`} />
            <ul className="mt-6 space-y-3">
              {intelligence.factors.map((factor) => (
                <li key={factor.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{factor.label}</span>
                    <span className="text-muted-foreground">
                      {factor.score}/{factor.max} · {factor.status}
                    </span>
                  </div>
                  <Progress value={(factor.score / factor.max) * 100} className="mt-1 h-1.5" />
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{factor.detail}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Metric
              label="Seguro para gastar"
              value={money(intelligence.safeToSpend)}
              hint={`até o fim do mês · ${money(intelligence.safeToSpendPerDay)} por dia`}
            />
            <Metric
              label="Fôlego de caixa"
              value={`${intelligence.runwayMonths.toLocaleString('pt-BR')} meses`}
              hint={`saldo líquido de ${money(intelligence.liquidBalance)}`}
            />
            <Metric
              label="Renda média"
              value={money(intelligence.avgMonthlyIncome)}
              hint={`despesas médias de ${money(intelligence.avgMonthlyExpenses)}`}
            />
            <Metric
              label="Taxa de poupança"
              value={percent(intelligence.savingsRatePercent)}
              hint={`excedente médio de ${money(intelligence.avgMonthlyNet)}/mês`}
            />
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
                Próximas melhores ações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {intelligence.nextActions.map((action, index) => (
                  <li key={`${action.title}-${index}`}>
                    <Link
                      href={action.href}
                      className="flex gap-3 rounded-xl border border-primary/10 bg-background/60 p-4 transition hover:border-primary/30"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {index + 1}
                      </span>
                      <span>
                        <span className="block font-semibold">{action.title}</span>
                        <span className="mt-0.5 block text-sm leading-6 text-muted-foreground">
                          {action.detail}
                        </span>
                        {action.impactAmount ? (
                          <span className="mt-1 block text-xs font-medium text-primary">
                            Impacto estimado: {money(action.impactAmount)}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Cartão, compromissos e 50/30/20 */}
      <section className="grid gap-4 lg:grid-cols-3" aria-label="Cartão, compromissos e equilíbrio">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />
              Pressão de cartão
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-3xl font-bold">{money(intelligence.cardDebt)}</p>
            <p className="text-muted-foreground">
              em faturas e parcelas em aberto · pressão {intelligence.cardPressureLevel} (
              {percent(intelligence.cardPressurePercent)} da renda média)
            </p>
            <Progress value={Math.min(100, intelligence.cardUtilizationPercent)} />
            <p className="text-xs text-muted-foreground">
              Uso do limite: {percent(intelligence.cardUtilizationPercent)} de {money(intelligence.cardLimit)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" />
              Compromissos futuros
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-3xl font-bold">{money(intelligence.futureCommitments)}</p>
            <p className="text-muted-foreground">
              em aberto a partir deste mês · {money(intelligence.commitmentsNext30Days)} nos
              próximos 30 dias
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Pendentes totais: {money(intelligence.pendingExpenses)}
              {intelligence.lateAmount > 0
                ? ` · vencidos: ${money(intelligence.lateAmount)}`
                : ' · nenhum valor vencido'}
              {intelligence.pendingIncome > 0
                ? ` · receitas a receber: ${money(intelligence.pendingIncome)}`
                : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wallet className="h-5 w-5 text-primary" aria-hidden="true" />
              Equilíbrio 50/30/20
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              ['Essenciais', intelligence.rule503020.needsPercent, intelligence.rule503020.needsAmount, 'meta 50%'],
              ['Desejos', intelligence.rule503020.wantsPercent, intelligence.rule503020.wantsAmount, 'meta 30%'],
              ['Poupança', intelligence.rule503020.savingsPercent, intelligence.rule503020.savingsAmount, 'meta 20%'],
            ].map(([label, value, amount, target]) => (
              <div key={label as string}>
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground">
                    {percent(value as number)} · {money(amount as number)} · {target}
                  </span>
                </div>
                <Progress value={Math.min(100, value as number)} className="mt-1 h-1.5" />
              </div>
            ))}
            <p className="text-xs leading-5 text-muted-foreground">{intelligence.rule503020.diagnosis}</p>
          </CardContent>
        </Card>
      </section>

      {/* Cenários + simulador */}
      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]" aria-label="Cenários e simulador">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <LineChart className="h-5 w-5 text-primary" aria-hidden="true" />
              Cenários de 12 meses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3">
              {intelligence.scenarios.map((scenario) => (
                <div
                  key={scenario.key}
                  className={cn(
                    'rounded-xl border p-4',
                    scenario.key === 'base'
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-primary/10 bg-background/60',
                  )}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {scenario.label}
                  </p>
                  <p className="mt-1 text-xl font-bold">{money(scenario.endingBalance)}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    saldo em 12 meses · fluxo de {money(scenario.monthlyNet)}/mês
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex h-28 items-end gap-1" aria-hidden="true">
              {intelligence.scenarios[1].points.map((point) => {
                const values = intelligence.scenarios.flatMap((s) => s.points.map((p) => p.balance));
                const max = Math.max(...values, 1);
                const height = Math.max(4, Math.min(100, (Math.max(0, point.balance) / max) * 100));
                return (
                  <div key={point.month} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t bg-primary/70" style={{ height: `${height}%` }} />
                    <span className="text-[9px] text-muted-foreground">{point.label.split(' ')[0]}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Barras do cenário base, mês a mês. Cenários são estimativas a partir das suas médias
              recentes, não promessas de resultado.
            </p>
          </CardContent>
        </Card>

        <Card className="luxury-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <SlidersHorizontal className="h-5 w-5 text-primary" aria-hidden="true" />
              Simulador “e se…”
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              {
                label: 'Variação de renda',
                value: incomeChange,
                set: setIncomeChange,
                min: -30,
                max: 50,
                format: (v: number) => `${v > 0 ? '+' : ''}${v}%`,
              },
              {
                label: 'Corte de despesas',
                value: expenseCut,
                set: setExpenseCut,
                min: 0,
                max: 40,
                format: (v: number) => `${v}%`,
              },
              {
                label: 'Aporte extra mensal na meta',
                value: extraContribution,
                set: setExtraContribution,
                min: 0,
                max: 3000,
                step: 50,
                format: (v: number) => money(v),
              },
            ].map((control) => (
              <div key={control.label}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <label htmlFor={`sim-${control.label}`} className="font-medium">
                    {control.label}
                  </label>
                  <span className="font-bold text-primary">{control.format(control.value)}</span>
                </div>
                <input
                  id={`sim-${control.label}`}
                  type="range"
                  min={control.min}
                  max={control.max}
                  step={control.step || 1}
                  value={control.value}
                  onChange={(event) => control.set(Number(event.target.value))}
                  className="mt-2 w-full accent-[hsl(var(--primary))]"
                />
              </div>
            ))}
            <dl className="grid grid-cols-2 gap-3">
              <Metric label="Fluxo mensal simulado" value={money(simulation.monthlyNet)} />
              <Metric label="Saldo em 12 meses" value={money(simulation.endingBalance12m)} />
              {simulation.goal ? (
                <>
                  <Metric
                    label={`Meta: ${simulation.goal.goalName}`}
                    value={money(simulation.goal.projected12m)}
                    hint={`${percent(simulation.goal.projectedProgressPercent)} do alvo em 12 meses`}
                  />
                  <Metric
                    label="Tempo até a meta"
                    value={
                      simulation.goal.monthsToGoal === null
                        ? '—'
                        : `${simulation.goal.monthsToGoal} meses`
                    }
                    hint={`aportes extras somam ${money(simulation.totalExtraContributed)}`}
                  />
                </>
              ) : null}
            </dl>
          </CardContent>
        </Card>
      </section>

      {/* Recorrências, anomalias e drift */}
      <section className="grid gap-4 lg:grid-cols-3" aria-label="Recorrências, anomalias e categorias">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Repeat className="h-5 w-5 text-primary" aria-hidden="true" />
              Assinaturas e recorrências
            </CardTitle>
          </CardHeader>
          <CardContent>
            {intelligence.recurrences.length ? (
              <>
                <p className="mb-4 text-sm text-muted-foreground">
                  Recorrências detectadas somam{' '}
                  <strong className="text-foreground">{money(intelligence.subscriptionsMonthlyTotal)}/mês</strong>{' '}
                  fora parcelas.
                </p>
                <ul className="space-y-3">
                  {intelligence.recurrences.slice(0, 6).map((recurrence) => (
                    <li
                      key={`${recurrence.description}-${recurrence.amount}`}
                      className="rounded-xl border border-primary/10 bg-background/60 p-3.5 text-sm"
                    >
                      <div className="flex justify-between gap-3">
                        <span className="font-semibold">{recurrence.description}</span>
                        <span className="font-bold">{money(recurrence.monthlyCost)}/mês</span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {recurrence.kind} · {recurrence.categoryName} · {money(recurrence.annualCost)}/ano ·
                        confiança {recurrence.confidence}%
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Nenhuma recorrência forte detectada ainda. Com três meses de histórico, assinaturas
                e cobranças repetidas aparecem aqui.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TriangleAlert className="h-5 w-5 text-primary" aria-hidden="true" />
              Anomalias do mês
            </CardTitle>
          </CardHeader>
          <CardContent>
            {intelligence.anomalies.length ? (
              <ul className="space-y-3">
                {intelligence.anomalies.map((anomaly) => (
                  <li
                    key={`${anomaly.description}-${anomaly.date}`}
                    className="rounded-xl border border-primary/10 bg-background/60 p-3.5 text-sm"
                  >
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{anomaly.description}</span>
                      <span className="font-bold">{money(anomaly.amount)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {anomaly.ratio.toLocaleString('pt-BR')}x o típico de {money(anomaly.typicalAmount)} ·{' '}
                      {money(anomaly.excess)} acima do padrão · severidade {anomaly.severity}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Nenhum gasto fora do padrão neste mês. Quando algo fugir muito do histórico da
                mesma descrição, ele aparece aqui.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <LineChart className="h-5 w-5 text-primary" aria-hidden="true" />
              Categorias em movimento
            </CardTitle>
          </CardHeader>
          <CardContent>
            {intelligence.categoryDrift.length ? (
              <ul className="space-y-3">
                {intelligence.categoryDrift.slice(0, 6).map((drift) => (
                  <li
                    key={drift.categoryId}
                    className="rounded-xl border border-primary/10 bg-background/60 p-3.5 text-sm"
                  >
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{drift.categoryName}</span>
                      <span className={cn('font-bold', drift.status === 'subiu' ? 'text-destructive' : 'text-primary')}>
                        {drift.changePercent > 0 ? '+' : ''}
                        {percent(drift.changePercent)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {money(drift.current)} neste mês contra média histórica de{' '}
                      {money(drift.historicalAverage)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Categorias estáveis contra a média histórica. Altas e quedas relevantes aparecem
                aqui automaticamente.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Meta */}
      {goal ? (
        <section aria-label="Plano de aceleração de meta">
          <Card className="luxury-card">
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
                    <Target className="h-5 w-5 text-primary" aria-hidden="true" />
                    Aceleração: {goal.goalName}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {money(goal.currentAmount)} de {money(goal.targetAmount)} · faltam{' '}
                    {money(goal.remaining)}
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href="/goals">
                    Abrir metas
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <Progress value={goal.progressPercent} className="mt-5" aria-label={`Meta em ${goal.progressPercent}%`} />
              <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Metric label="Progresso" value={percent(goal.progressPercent)} />
                <Metric
                  label="Aporte para o prazo"
                  value={goal.monthlyNeeded ? `${money(goal.monthlyNeeded)}/mês` : 'Sem prazo'}
                  hint={goal.monthsToTargetDate ? `${goal.monthsToTargetDate} meses até a data alvo` : undefined}
                />
                <Metric label="Aporte sugerido" value={`${money(goal.suggestedMonthly)}/mês`} />
                <Metric
                  label="Chegada no ritmo sugerido"
                  value={
                    goal.projectedMonthsAtSuggested === null
                      ? '—'
                      : `${goal.projectedMonthsAtSuggested} meses`
                  }
                />
              </dl>
            </CardContent>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
