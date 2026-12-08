# Integração Muse ↔ FluxoPro

Rota segura que permite ao Muse automatizar o FluxoPro da Eris, sem mexer
na interface do app e sem expor a conta dela.

> **O que ela NÃO faz:** não move dinheiro, não paga Pix nem boleto e não
> acessa conta de banco. O FluxoPro é uma ferramenta de organização, não uma
> instituição financeira. A rota só lê e registra lançamentos no Firestore
> do próprio FluxoPro.

## Como funciona

```
Muse --(POST, header x-muse-api-key)--> /api/muse (Vercel)
        --(Firebase Admin SDK, conta de serviço)--> Firestore
        users/{MUSE_USER_ID}/transactions, accounts, categories, budgets, goals
```

- Autenticação: header `x-muse-api-key` comparado com a env `MUSE_API_KEY`.
  Sem a chave, a resposta é `401` e nada é lido nem escrito.
- Escopo: tudo fica restrito a um único usuário, `MUSE_USER_ID`. O Admin SDK
  ignora as `firestore.rules`, por isso essa trava existe no código
  (`src/lib/muse-admin.ts`).
- Sem `MUSE_API_KEY` configurada, a rota responde `503`.
- A rota é dinâmica (`force-dynamic`, runtime Node.js) e segue o padrão das
  rotas existentes (`/api/insights`, `/api/search`, `/api/market`).

## Ações

Todas usam `POST /api/muse` com JSON. `month` é `YYYY-MM` (padrão: mês atual).

### 1. `summary` — ver saldo e gastos

```json
{ "action": "summary", "month": "2026-12" }
```

Resposta (resumo):

```json
{
  "ok": true, "engine": "fluxopro-muse-v1",
  "month": "2026-12",
  "income": 12800, "expenses": 6385, "net": 6415,
  "pendingExpenses": 285, "pendingIncome": 1200,
  "byCategory": [{ "category": "Moradia", "total": 3085 }],
  "accounts": [{ "id": "...", "name": "Conta principal", "type": "ContaCorrente", "balance": 18500, "limit": null }],
  "budgets": [{ "id": "...", "limit": 6500, "category": "Geral", "spent": 6385, "remaining": 115, "percent": 98.2 }],
  "goals": [{ "id": "...", "name": "Reserva de emergência", "targetAmount": 30000, "currentAmount": 18750, "progress": 62.5, "remaining": 11250, "isComplete": false }],
  "insights": { "healthScore": 68, "savingsRate": 50.1, "topCategory": { "name": "Moradia", "total": 3085 }, "alerts": [] },
  "forecast": { "startingBalance": 18500, "endingBalance": 21000, "lowestBalance": 17200, "lowestDate": "...", "totalInflows": 0, "totalOutflows": 0, "horizonDays": 90, "nextDays": [] },
  "upcomingInvoices": [{ "account": "Cartão principal", "month": "2026-12", "dueDate": "2026-12-28", "total": 900, "paid": 0, "remaining": 900, "state": "open" }],
  "transactionsCount": 8
}
```

Os cálculos reutilizam o motor do app (`buildInsights`, `buildCashFlowForecast`,
`buildCardInvoices`, `accountBalance`), então o resumo bate com o painel.

### 2. `list_transactions` — listar lançamentos

```json
{ "action": "list_transactions", "month": "2026-12", "type": "expense", "category": "Alimentação", "limit": 20 }
```

Filtros opcionais: `month`, `type` (`income`/`expense`), `status`
(`PAID`/`PENDING`/`RECEIVED`/`LATE`), `category` (nome ou id), `account`
(nome ou id), `query` (texto livre), `limit` (1–200, padrão 50).
Sem `month`, lista de todos os períodos. Cada transação vem com
`categoryName` e `accountName`.

### 3. `add_transaction` — lançar gasto/receita por texto

```json
{
  "action": "add_transaction",
  "description": "Mercado",
  "amount": 150.75,
  "type": "expense",
  "category": "Alimentação",
  "account": "Conta principal",
  "date": "2026-12-08",
  "frequency": "single"
}
```

- `amount` aceita número (`150.75`) ou string em reais (`"150,75"`).
- `category` e `account` aceitam nome ou id. Se a categoria não existir,
  a resposta é `404` com `availableCategories` — a rota não cria categorias
  sozinha. Sem `account`, usa a primeira `ContaCorrente`.
- `date` aceita `YYYY-MM-DD` ou ISO; sem ela, usa hoje.
- `status` é opcional: cartão fica `PENDING`, receita fica `RECEIVED`,
  o resto fica `PAID` (mesma regra do formulário do app).
- `frequency`: `single` (padrão), `installment` (com `installments`, 1–120)
  ou `recurring` (cria 24 repetições, como no app). Parcelas usam
  `buildTransactions` + `prepareCardTransaction`, ou seja, a mesma lógica de
  centavos e de fatura de cartão do app — compra de cartão exige os dias de
  fechamento/vencimento configurados e só aceita despesa.
- `value` é gravado negativo para despesa, como no resto do app.

Resposta: `created` (quantidade de lançamentos), `groupId` (quando há
parcelas/recorrência), `total` e a lista de transações criadas.

### 4. `goals` — listar metas

```json
{ "action": "goals" }
```

Resposta: metas com `progress`, `remaining` e `isComplete`, mais
`monthlySavingsTarget: 200` e `savingsActiveFrom: "2027-01"`.

### 5. `add_goal_contribution` — registrar aporte na meta (R$ 200/mês)

```json
{ "action": "add_goal_contribution", "goal": "Reserva de emergência", "amount": 200 }
```

Soma o valor ao `currentAmount` da meta, dentro de uma transação do
Firestore (protege contra aportes concorrentes). Rejeita valor que
ultrapasse o alvo da meta. É assim que o aporte mensal de R$ 200 é
confirmado no app.

### 6. `alerts` — alertas de orçamento, faturas e metas

```json
{ "action": "alerts", "month": "2026-12" }
```

Resposta: `reminders` (vencimentos e faturas, mesma lógica da tela de
Lembretes), `budgetAlerts` (orçamento ≥ 80% ou estourado), `urgent`
e o alerta da meta de economia de R$ 200/mês (ativo a partir de
`2027-01`, indicando a meta e o progresso).

## Erros

| Código | Quando |
| --- | --- |
| 400 | JSON inválido, ação desconhecida ou parâmetros inválidos (a resposta traz `details`). |
| 401 | Header `x-muse-api-key` ausente ou diferente de `MUSE_API_KEY`. |
| 404 | Categoria, conta ou meta informada não existe (a resposta lista as disponíveis). |
| 500 | Falha no Firebase Admin (ex.: chave da conta de serviço inválida). |
| 503 | `MUSE_API_KEY` não configurada no ambiente. |

## Variáveis de ambiente (Vercel)

| Variável | O que é |
| --- | --- |
| `MUSE_API_KEY` | Chave secreta inventada por você (ex.: gere uma senha longa e aleatória). Só o Muse e o Vercel conhecem. |
| `MUSE_USER_ID` | UID da Eris no Firebase Auth (ver abaixo como descobrir). |
| `FIREBASE_PROJECT_ID` | `studio-5354773054-cb6a7` |
| `FIREBASE_CLIENT_EMAIL` | E-mail da conta de serviço (vem do JSON gerado no Firebase). |
| `FIREBASE_PRIVATE_KEY` | Chave privada da conta de serviço (vem do JSON; no Vercel, cole com `\n` literais no lugar das quebras de linha). |

Nenhuma delas vai para o código nem para o Git. O `.gitignore` já ignora
`.env*` e `*.pem`.

## Passo a passo para ligar a integração

### 1. Descobrir o UID da Eris (MUSE_USER_ID)

No Firebase Console, projeto `studio-5354773054-cb6a7`:
Authentication → Users → clique na conta dela (login por celular). O `UID`
é o valor de `MUSE_USER_ID`.

### 2. Gerar a conta de serviço do Firebase

No Firebase Console, no mesmo projeto:
Configurações do projeto (engrenagem) → Contas de serviço →
"Gerar nova chave privada" → confirme. Baixe o JSON e guarde-o fora do
repositório. Dele, copie `project_id`, `client_email` e `private_key`.

> A conta de serviço tem acesso total ao Firestore do projeto. Trate o JSON
> como uma senha: não suba para o Git, não mande por chat e não compartilhe.

### 3. Criar a chave do Muse (MUSE_API_KEY)

Invente uma senha longa e aleatória (ex.: 32 caracteres) e guarde-a no
cofre de senhas. Ela será a `MUSE_API_KEY` no Vercel e a chave que o Muse
envia no header `x-muse-api-key`.

### 4. Adicionar as variáveis no Vercel

Vercel → projeto `https-github.com-eriisz-fluxopro` → Settings →
Environment Variables → adicione as 5 variáveis acima, marcando
Production (e Preview, se quiser testar em preview). Salve.

### 5. Publicar o código

Faça merge da branch com esta rota para `main` (via pull request). O Vercel
faz deploy automático a partir do `main`. Depois do deploy, a rota está em
`https://https-githubcom-eriisz-fluxopro.vercel.app/api/muse`.

## Como testar localmente (sem expor a chave)

```bash
cd fluxopro-muse-integration
npm ci
npm run typecheck
npm run build
```

Para testar a rota com o servidor local, crie um `.env.local` (ignorado pelo
Git) com as 5 variáveis e rode:

```bash
npm run start -- -p 3100
```

Em outro terminal, sem colar a chave no comando, use a variável de ambiente:

```bash
export MUSE_API_KEY='sua-chave-aqui'
curl -s -X POST http://localhost:3100/api/muse \
  -H 'Content-Type: application/json' \
  -H "x-muse-api-key: $MUSE_API_KEY" \
  -d '{"action":"summary","month":"2026-12"}'
```

Testes já feitos nesta máquina (sem credenciais reais):
- `GET /api/muse` → `200`, descreve as ações.
- `POST` sem chave ou com chave errada (com `MUSE_API_KEY` configurada) → `401 Chave inválida.`
- `POST` com chave certa e conta de serviço inválida → `500 Failed to parse private key.` (prova que a trava da chave passa antes de qualquer acesso ao Firestore).
- `POST` com ação inválida → `400` com detalhes.
- `npm run typecheck` → passou. `npm run build` → passou (`/api/muse` listado como rota dinâmica). `npm run verify:product` → passou.

## Arquivos desta integração

- `src/app/api/muse/route.ts` — a rota (ações, validação com zod, cálculos).
- `src/lib/muse-admin.ts` — Admin SDK, leitura das env vars e validação da chave.
- `package.json` / `package-lock.json` — adicionado `firebase-admin@^14.5.1`
  (Node ≥ 22, compatível com o Node 22.x do Vercel e o Next 15 do app).
- `docs/muse-integration.md` — este documento.

## Testes realizados (08/12/2026, antes de abrir o PR)

Revisão linha a linha da rota e do `muse-admin.ts`, `npm run typecheck`
(passou) e `npm run build` (passou; `/api/muse` como rota dinâmica ƒ,
140 B). Verificações do repo: `verify:expenses`, `verify:goals`,
`verify:integrity` e `verify:product` — todas passaram, sem regressões.

Simulação HTTP com dados fictícios de dezembro/2026 (conta principal,
cartão, 6 categorias, orçamentos e meta Reserva de emergência):

| Teste | Resultado |
| --- | --- |
| `GET /api/muse` | 200, lista as 6 ações |
| `POST` sem chave | 401 "Chave inválida." |
| `POST` chave errada | 401 "Chave inválida." |
| `POST` sem `MUSE_API_KEY` no servidor | 503 "Integração Muse não configurada: falta MUSE_API_KEY." |
| `POST` ação inválida | 400 "Parâmetros inválidos." |
| `POST` chave certa + chave privada inválida | 500 "Failed to parse private key." (trava da chave passa antes do Firestore) |
| `summary` 2026-12 | receitas R$ 14.000, despesas R$ 6.085, saldo R$ 7.915, Moradia R$ 3.085, orçamento geral 93,6%, meta 62,5%, score 68, previsão 90 dias |
| `list_transactions` dez, despesa | total 6; busca "mercado" retorna 1 |
| `add_transaction` "Mercado", "150,75", Alimentação | criado 1, total R$ 150,75, valor −150,75, PAID; resumo passa a R$ 6.235,75 e Alimentação a 110,1% |
| `goals` | meta R$ 18.750 de R$ 30.000 (62,5%), `monthlySavingsTarget: 200`, `savingsActiveFrom: "2027-01"` |
| `add_goal_contribution` R$ 200 na meta | `currentAmount` R$ 18.950, progresso 63,17% |
| `alerts` 2026-12 | "Orçamento mensal próximo do limite", "Alimentação estourado", 3 lembretes (2 urgentes) |
| `alerts` 2027-01 | alerta "Meta de economia de R$ 200/mês" presente |
| `add_transaction` categoria inexistente | 404, lista as categorias disponíveis |
| `add_goal_contribution` meta inexistente | 404, lista as metas disponíveis |
| `add_goal_contribution` R$ 20.000 (acima do restante) | 400 "O aporte excede o valor restante da meta." |
| `add_transaction` data inválida | 400 "Data inválida. Use YYYY-MM-DD ou ISO." |
| `add_transaction` sem descrição | 400 |
| `add_transaction` parcelado no cartão R$ 900/3 | criados 3, `groupId` presente, parcelas 1/3, 2/3 e 3/3 de R$ 300, PENDING |

Limite da simulação: as 6 ações foram testadas com um Firestore em
memória (o emulador gRPC do Firebase não conecta neste sandbox: o canal
gRPC para 127.0.0.1:8180 fica em TRANSIENT_FAILURE e a API REST do
emulador devolve 503). A camada testada é a rota completa — validação,
cálculos do motor do app, escrita em lote e transação de aporte — só a
camada de rede do Firestore real ficou fora. Antes de usar em produção,
teste a rota no deploy com a conta de serviço real e os dados da Eris.

## Limites conhecidos

- `loadUserData` lê até 5000 transações por chamada; volume suficiente para
  uso pessoal, mas vale paginar se o histórico crescer muito.
- O alerta mensal de R$ 200 lembra do aporte, mas a confirmação dele depende
  de `add_goal_contribution` ser chamado (pelo Muse) ou do aporte ser
  registrado no app — o Firestore não guarda histórico de contribuições.
- A rota não envia notificações por conta própria; os alertas são consultados
  pelo Muse (ex.: verificação semanal agendada) e repassados à Eris.
