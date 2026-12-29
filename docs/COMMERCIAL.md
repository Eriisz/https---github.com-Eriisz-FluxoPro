# FluxoPro Comercial — versão de lançamento

**Posicionamento:** FluxoPro — *Seu dinheiro em fluxo.*
Inteligência financeira pessoal para quem quer clareza sem entregar a senha do banco:
score de saúde financeira explicado, valor seguro para gastar, fôlego de caixa, detecção de
assinaturas/anomalias/desvios, cenários de 12 meses, simulador “e se…” e próximas melhores
ações priorizadas.

## Público

- Pessoas físicas que hoje usam planilha ou app de lançamentos e querem decidir melhor.
- Quem usa cartão de crédito e quer antecipar faturas e parcelas sem susto.
- Famílias que querem metas e compromissos da casa em um só lugar.
- Quem não quer (ou ainda não pode) conectar a conta bancária via Open Finance.

## O que foi implementado nesta versão

### Identidade radical
- Nova marca própria em SVG (`src/components/brand/FluxoProLogo.tsx`): um “F” formado por
  duas correntes de fluxo ascendentes sobre fundo escuro premium, com gradiente dourado.
  Legível em tamanho pequeno, sem depender de fonte.
- Logo aplicado no menu lateral (desktop), cabeçalho mobile, login, cadastro, demonstração
  e páginas públicas, com assinatura “Seu dinheiro em fluxo”.
- Favicon/ícone do app coerente (`src/app/icon.svg`).
- Metadata comercial no layout raiz: título com template, descrição, OpenGraph, Twitter
  Card, keywords e `themeColor` claro/escuro.
- Manifest PWA (`src/app/manifest.ts`): nome, descrição, cores, ícone e atalhos para
  Painel e Inteligência.

### Páginas públicas (sem login)
- `/comercial` — landing page completa: hero com prévia do comando financeiro,
  funcionalidades, como funciona sem Open Finance, planos resumidos, FAQ e CTAs para
  cadastro e demonstração.
- `/planos` — Essencial, Pro e Família com preços e tabela comparativa.
- `/privacidade` — tratamento de dados em linguagem simples, LGPD, sem inventar CNPJ,
  endereço ou certificações.
- `/termos` — limites do serviço: não move dinheiro, não paga Pix/boleto, não acessa banco;
  recomendações são estimativas educacionais.

### Motor de inteligência (`src/lib/commercial-engine.ts`)
Puro, determinístico e sem Firebase. A partir de contas, categorias, orçamentos, metas e
transações, calcula com segurança para dados vazios/inválidos:

- Score de saúde financeira 0–100 com 6 fatores explicados (poupança, fôlego, cartão,
  orçamento, pagamentos em dia e metas).
- Valor seguro para gastar até o fim do mês e por dia.
- Runway/fôlego em meses.
- Pressão de cartão (dívida, uso de limite, % da renda) e compromissos futuros/30 dias.
- Recorrências e assinaturas prováveis (descrição + valor repetidos em meses distintos),
  com custo mensal/anual e confiança.
- Anomalias de gasto por descrição contra o histórico.
- Drift de categorias contra a média histórica.
- Regra 50/30/20 adaptada com diagnóstico.
- Cenários de 12 meses (conservador, base, otimista) e simulador parametrizável
  (variação de renda %, corte de despesas %, aporte extra mensal) com impacto na meta.
- Próximas melhores ações priorizadas, com impacto estimado e destino no app.
- Plano de aceleração da meta principal (aporte para o prazo, aporte sugerido, chegada).

### Área de inteligência e dashboard
- Nova área autenticada `/inteligencia` (menu lateral e mobile): score e fatores, comando
  financeiro, próximas ações, cartão, compromissos, 50/30/20, cenários, simulador
  interativo com sliders, assinaturas/recorrências, anomalias, categorias em movimento e
  aceleração de meta. Respeita a visibilidade de saldos e tem estado vazio elegante.
- Faixa de comando comercial no dashboard ligando para `/inteligencia`, com score, valor
  seguro, fôlego e próxima ação.
- Demonstração enriquecida com assinaturas/recorrências (streaming, academia, internet) e
  uma anomalia plausível de transporte no mês atual, mantendo os números coerentes.

## Planos e preços (página pública)

| Plano | Preço | Para quem |
| --- | --- | --- |
| Essencial | R$ 0 | Sair da planilha: contas, cartões, categorias, orçamentos, metas, lembretes e importação CSV. |
| Pro | R$ 19,90/mês | Inteligência completa: score, valor seguro, fôlego, assinaturas/anomalias/desvios, cenários, simulador e próximas ações. |
| Família | R$ 34,90/mês | Tudo do Pro para até 5 pessoas, metas da casa e visão consolidada. |

> A cobrança real (checkout, assinaturas, cancelamento, reembolso e notas) é etapa de
> lançamento e **não** está fingida no produto: os CTAs levam ao cadastro/demonstração.
> Antes de cobrar, conectar um provedor de pagamento e revisar os textos de planos/termos.

## Deliberadamente fora desta versão

- **Open Finance / conexão bancária automática** — caminho atual é lançamento manual e
  importação de extrato em CSV enviada pela própria pessoa. Nenhuma página promete
  conexão automática com banco.
- **Cobrança real** — ver nota acima.
- **Movimentação de dinheiro** — o FluxoPro não paga Pix/boleto, não transfere e não
  investe. Isso é limite permanente do posicionamento, não pendência.

## Checklist de lançamento

- [ ] Domínio próprio + HTTPS e `metadataBase` atualizado para o domínio final.
- [ ] Provedor de cobrança (checkout, webhooks, cancelamento, reembolso, impostos/notas).
- [ ] Gate de recursos por plano no servidor (não só na interface).
- [x] Canal de suporte por e-mail definido (eriisz188@gmail.com); página de ajuda ainda pendente.
- [ ] Revisão jurídica de privacidade/termos com dados reais da empresa operadora.
- [x] LGPD operacional: páginas completas `/termos`, `/privacidade`, `/cookies`
      e `/excluir-conta` (versões em `src/lib/legal.ts`), aceite separado e
      registrado no cadastro, aviso de aceite para contas antigas, exportação
      JSON completo + CSV de lançamentos, revogação de consentimentos opcionais
      e exclusão real de conta/dados em Ajustes → Privacidade e seus dados.
- [x] `LEGAL_CONFIG` em `src/lib/legal.ts` preenchido e publicado em
      12/12/2026 com autorização da operadora: controlador Eris
      (Salvador/BA, documento não divulgado) e eriisz188@gmail.com como
      suporte e canal do encarregado/DPO. Páginas legais no ar em
      `/termos`, `/privacidade`, `/cookies` e `/excluir-conta`.
- [ ] Analytics de produto e funil (landing → demo → cadastro → primeiro extrato).
- [ ] PWA: ícones PNG 192/512 (incl. maskable), screenshots e teste de instalação.
- [ ] Lojas de aplicativo, se for o canal escolhido (empacotamento e políticas).
- [x] Recuperação de acesso: mostrar/ocultar senha em todos os campos;
      cadastro novo com e-mail real (login e recuperação), login por e-mail ou
      celular (contas antigas), página `/recuperar-senha` com abas E-mail
      (`sendPasswordResetEmail`, resposta genérica) e SMS (Firebase Phone
      Auth: vincular celular verificado em Ajustes → Segurança e acesso e
      redefinir senha após OTP). Contas antigas adicionam e-mail de
      recuperação com `verifyBeforeUpdateEmail` após reautenticação.
- [ ] **Ativar SMS no Firebase Console (passo da operadora):** Authentication
      → Sign-in method → ativar **Phone**; em Authentication → Settings →
      SMS region policy, permitir Brasil (+55); se o console exigir, migrar o
      projeto para o plano **Blaze** (SMS tem custo por mensagem fora da cota
      gratuita); cadastrar números de teste em Authentication → Sign-in
      method → Phone → Phone numbers for testing para validar sem custo;
      confirmar em Authentication → Settings → Authorized domains o domínio
      de produção (`https-githubcom-eriisz-fluxopro.vercel.app`) para links de
      redefinição/verificação. Sem isso, a aba SMS mostra aviso honesto de
      não ativado (erro `auth/operation-not-allowed`/`auth/billing-not-enabled`)
      e a recuperação por e-mail continua funcionando.
- [ ] Variáveis de produção do Firebase e da integração `/api/muse` configuradas no
      ambiente de deploy (fora do código, sem segredos no repositório).
- [ ] Monitoramento de erros e performance em produção.

## Como rodar e testar

```bash
npm install
npm run dev            # desenvolvimento
npm run verify:commercial   # simulações do motor comercial (4 personas)
npm run verify:legal        # aceite versionado e exportação JSON/CSV
npm run verify:auth         # recuperação e-mail/SMS, E.164, olho na senha
npm run verify:calendar     # calendário financeiro: projeção diária, recorrências, parcelas, baixa sem duplicar
npm run verify:expenses
npm run verify:goals
npm run verify:integrity
npm run verify:product
npm run typecheck
npm run build
```

As simulações de `scripts/verify-commercial.mjs` são determinísticas e cobrem orçamento
apertado, renda alta poupadora (com anomalia e drift), pressão de cartão/dívida e
dados vazios/inválidos, com asserções sobre score, valor seguro, runway, recorrências,
anomalias, cenários e simulador.

## Calendário financeiro (29/12/2026)

Rota `/calendario` com grade do mês, saldo previsto ao fim de cada dia
(folga/aperto), painel do dia, resumo do mês, próximos 7 dias e olho para
esconder valores. Sem Open Finance: os dados entram por lançamentos,
pendências, faturas de cartão e **compromissos agendados** cadastrados
manualmente (coleção `commitments`: descrição, valor, entrada/saída, data,
categoria, conta/cartão, recorrência semanal/mensal/anual, parcelas,
lembrete 0/1/3/7 dias e observação). Baixar uma ocorrência ("Paguei"/"Recebi")
cria o lançamento real vinculado e marca a ocorrência no mesmo lote, sem
dupla contagem; desfazer apaga o lançamento e reabre a ocorrência.
Recorrências detectadas pela inteligência são sugeridas, nunca criadas
automaticamente. Motor puro em `src/lib/calendar-engine.ts` (dias civis
America/Bahia, dia 31 preso ao fim do mês, fatura sai uma vez no vencimento).
Lembretes viram notificação local no app Android via ponte nativa; na web,
o alerta fica dentro do app (próximos 7 dias + resumo no painel).
Exportação LGPD, backup/restauração e exclusão de conta cobrem a coleção;
regras do Firestore restringem `commitments` ao dono (publicar as regras no
Firebase Console/CLI junto do deploy web).
