import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { LEGAL_CONFIG, LEGAL_VERSIONS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacidade (LGPD)',
  description:
    'Política de Privacidade do FluxoPro conforme a LGPD: quais dados são tratados, bases legais, operadores, direitos do titular, exportação e exclusão de conta.',
};

const controller = LEGAL_CONFIG.controllerName ?? 'a operadora do FluxoPro';
const dpo = LEGAL_CONFIG.dpoEmail
  ? `pelo e-mail ${LEGAL_CONFIG.dpoEmail}`
  : 'pelo canal do encarregado que será publicado nesta página antes do lançamento (campo a preencher em src/lib/legal.ts)';
const support = LEGAL_CONFIG.supportEmail
  ? `pelo e-mail ${LEGAL_CONFIG.supportEmail}`
  : 'pelos canais oficiais indicados no app';

const sections: LegalSection[] = [
  {
    title: 'Quem trata seus dados',
    paragraphs: [
      `O controlador dos dados pessoais tratados no FluxoPro é ${controller}${LEGAL_CONFIG.controllerDocument ? `, ${LEGAL_CONFIG.controllerDocument}` : ''}${LEGAL_CONFIG.controllerCity ? `, com sede em ${LEGAL_CONFIG.controllerCity}` : ''}, nos termos do art. 5º, VI, da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).`,
      `O encarregado pelo tratamento de dados pessoais (DPO, art. 41 da LGPD) pode ser contatado ${dpo}. Para assuntos gerais de suporte, fale conosco ${support}.`,
      'O FluxoPro é uma ferramenta de organização e inteligência financeira pessoal. Não é banco, não custodia valores, não move dinheiro, não paga Pix ou boleto e não acessa sua conta bancária. Nunca pedimos senha bancária, número completo de cartão ou CVV.',
    ],
  },
  {
    title: 'Dados que tratamos, por categoria',
    bullets: [
      'Dados de conta e identificação: nome informado no cadastro, e-mail real usado como login e canal de recuperação de senha, número de celular informado no perfil e, se você vincular, celular verificado por código SMS, identificador interno da conta e data de criação. Contas antigas criadas só com celular podem adicionar e-mail de recuperação e vincular o celular em Ajustes → Segurança e acesso. A senha é armazenada apenas de forma protegida pelo Firebase Authentication; não temos acesso à sua senha em texto puro.',
      'Dados financeiros registrados por você: contas e cartões que você cadastra (nome, tipo, saldo inicial, limite e dias de fechamento/vencimento), categorias, orçamentos, metas, compromissos agendados do calendário financeiro (descrição, valor, datas, recorrência, parcelas e lembretes) e lançamentos de receitas e despesas (descrição, valor, data, status e vínculos). São dados que você digita ou importa — não vêm do seu banco.',
      'Arquivos importados: extratos em CSV que você envia manualmente para conciliação. O conteúdo importado vira lançamentos na sua conta; você decide o que importar e pode apagar depois.',
      'Registros de aceite e consentimento: versões dos Termos, desta Política e da página de Cookies aceitas, data/hora e método do aceite, e suas escolhas opcionais (notificações e comunicações do produto), para comprovação legal.',
      'Dados técnicos e de uso: registros de acesso e de segurança gerados pela infraestrutura (como endereço IP, data/hora e eventos de autenticação nos provedores), preferências salvas no seu aparelho (tema, paleta, acessibilidade, visibilidade de saldos, buscas salvas e estado de lembretes) e, no site, métricas agregadas de desempenho de páginas da Vercel Speed Insights.',
      'Dados do aplicativo Android, quando você o usa: permissões que você concede (notificações, câmera para fotografar comprovantes), token de notificação push se você ativar notificações, e fotos de comprovantes que você escolher capturar. A biometria é processada pelo sistema do aparelho e não é coletada nem enviada ao FluxoPro.',
      'Dados de assinatura, quando a cobrança estiver ativa: plano contratado, status e identificadores de transação fornecidos pela loja de aplicativos ou provedor de pagamento. Não armazenamos número completo de cartão nem CVV.',
    ],
  },
  {
    title: 'Dados sensíveis e o que não coletamos',
    paragraphs: [
      'Não coletamos dados pessoais sensíveis (art. 5º, II, da LGPD) como origem racial ou étnica, convicção religiosa, opinião política, dados de saúde, vida sexual ou biometria. Se você escrever esse tipo de informação livremente em descrições de lançamentos, ela ficará registrada na sua conta como conteúdo seu — evite inserir dados sensíveis desnecessários.',
      'Não acessamos sua conta bancária, não usamos Open Finance nesta versão, não coletamos localização precisa, contatos, SMS ou chamadas, e não vendemos dados pessoais nem exibimos publicidade direcionada.',
    ],
  },
  {
    title: 'Finalidades e bases legais',
    bullets: [
      'Criar e operar sua conta, autenticar o login, enviar link de recuperação de senha por e-mail e código de verificação por SMS para o celular que você vincular, e exibir painel, histórico, faturas, orçamentos, metas, lembretes e inteligência financeira: execução de contrato (art. 7º, V) e segurança da conta.',
      'Calcular score, valor seguro, cenários, anomalias, recorrências e próximas ações dentro da sua própria conta: execução de contrato (art. 7º, V).',
      'Enviar notificações e lembretes que você ativou e comunicações sobre o produto que você autorizou: consentimento (art. 7º, I), revogável a qualquer momento em Ajustes.',
      'Manter segurança, prevenir fraude e abuso, registrar aceites e cumprir obrigações legais e regulatórias: cumprimento de obrigação legal (art. 7º, II), exercício regular de direitos (art. 7º, VI) e legítimo interesse (art. 7º, IX), com avaliação de impacto quando aplicável.',
      'Melhorar o produto com estatísticas agregadas e anonimizadas de desempenho: legítimo interesse (art. 7º, IX), sem identificar você.',
      'Processar assinaturas pagas, quando ativas, e cumprir obrigações fiscais: execução de contrato (art. 7º, V) e obrigação legal (art. 7º, II).',
    ],
  },
  {
    title: 'Compartilhamento e operadores',
    paragraphs: [
      'Não vendemos seus dados. Compartilhamos apenas o necessário com operadores que tratam dados em nosso nome, sob contrato e instruções nossas:',
    ],
    bullets: [
      'Google Firebase (Authentication, Firestore e, se ativado, Cloud Messaging para push): autenticação por e-mail/senha e por telefone (códigos SMS de verificação e recuperação), envio de e-mails de verificação/redefinição de senha, banco de dados da sua conta e entrega de notificações. Operadoras de telecomunicações entregam o SMS ao seu número.',
      'Vercel: hospedagem do site/aplicativo web e métricas agregadas de desempenho (Speed Insights).',
      'Google Play / App Store e provedor de pagamento, quando a cobrança estiver ativa: processamento de assinaturas e reembolsos conforme as regras da loja/provedor.',
      'Autoridades públicas, quando houver obrigação legal ou ordem válida, limitando o compartilhamento ao exigido.',
    ],
  },
  {
    title: 'Transferência internacional',
    paragraphs: [
      'A infraestrutura do Firebase (Google) e da Vercel pode armazenar e processar dados fora do Brasil, inclusive nos Estados Unidos. Essas transferências ocorrem com salvaguardas contratuais e medidas de segurança dos provedores, conforme os arts. 33 a 36 da LGPD. Ao usar o serviço, você está ciente dessa arquitetura; se não concordar, não crie conta e use apenas a demonstração com dados fictícios.',
    ],
  },
  {
    title: 'Retenção e eliminação',
    bullets: [
      'Dados da conta e registros financeiros: mantidos enquanto sua conta existir, para você usar o histórico e os indicadores.',
      'Ao excluir a conta, apagamos seu perfil, suas coleções de dados (contas, categorias, orçamentos, metas, lançamentos e compromissos agendados) e seu acesso de login, conforme a página de exclusão de conta. A exclusão é irreversível: exporte antes se quiser guardar uma cópia.',
      'Registros que a lei obriga a guardar (por exemplo, registros fiscais de assinaturas pagas e registros de acesso exigidos pelo Marco Civil da Internet) podem ser retidos pelo prazo legal, com acesso restrito, e depois eliminados ou anonimizados.',
      'Cópias de segurança da infraestrutura podem levar um ciclo adicional para expirar, sem uso para outras finalidades.',
      'Dados salvos apenas no seu aparelho (preferências e estado de lembretes) são apagados ao limpar os dados do app/navegador ou ao excluir a conta pelo mesmo aparelho.',
    ],
  },
  {
    title: 'Segurança',
    paragraphs: [
      'Adotamos medidas técnicas e administrativas proporcionais ao risco: transporte criptografado (HTTPS/TLS), autenticação pelo Firebase, regras de acesso que restringem cada usuário aos próprios registros, princípio do menor privilégio e não coleta de credenciais bancárias.',
      'Nenhum sistema é inviolável. Use senha exclusiva, proteja seu aparelho e avise-nos se suspeitar de acesso indevido. Como o FluxoPro não se conecta ao seu banco, uma senha vazada do FluxoPro não dá acesso à sua conta bancária — mas pode expor o histórico que você registrou.',
    ],
  },
  {
    title: 'Seus direitos como titular (art. 18 da LGPD)',
    paragraphs: [
      'Você pode exercer, a qualquer momento e gratuitamente, os direitos de confirmação e acesso, correção, anonimização/bloqueio/eliminação de dados desnecessários ou tratados em desconformidade, portabilidade, eliminação de dados tratados com consentimento, informação sobre compartilhamentos, informação sobre a possibilidade de não consentir e revogação do consentimento.',
    ],
    bullets: [
      'Acessar e corrigir: seus dados estão visíveis no app; nome do perfil pode ser corrigido em Ajustes → Perfil. E-mail de recuperação e celular verificado podem ser adicionados em Ajustes → Segurança e acesso; para trocar e-mail ou celular já verificados, fale com o suporte por segurança.',
      'Exportar (portabilidade): em Ajustes → Privacidade e seus dados, baixe o JSON completo da conta e o CSV de lançamentos, gerados a partir dos seus dados reais.',
      'Excluir: em Ajustes → Privacidade e seus dados → Excluir conta, ou pelas instruções públicas da página de exclusão de conta.',
      'Revogar consentimentos opcionais: notificações e comunicações do produto podem ser desligadas em Ajustes → Privacidade e seus dados; a revogação não afeta tratamentos anteriores lícitos.',
      `Outros pedidos: fale com o encarregado ${dpo}. Podemos pedir confirmação de identidade para proteger sua conta. Responderemos nos prazos da LGPD e da ANPD.`,
      'Você também pode peticionar à Autoridade Nacional de Proteção de Dados (ANPD) e aos órgãos de defesa do consumidor.',
    ],
  },
  {
    title: 'Decisões automatizadas e score (art. 20 da LGPD)',
    paragraphs: [
      'O score de saúde financeira, o valor seguro para gastar, cenários e próximas ações são calculados automaticamente a partir dos seus registros, com fatores explicados na área de Inteligência. Eles são estimativas educacionais, não produzem efeitos jurídicos automáticos sobre você e não são compartilhados com bancos, bureaus de crédito ou empregadores.',
      'Você pode pedir revisão e explicação desses cálculos e corrigir os dados de entrada a qualquer momento; ao corrigir os registros, os indicadores são recalculados.',
    ],
  },
  {
    title: 'Cookies e armazenamento local',
    paragraphs: [
      'Usamos apenas armazenamento essencial de autenticação e preferências e medição agregada de desempenho, sem cookies de publicidade ou rastreamento entre sites. Detalhes na página de Cookies e armazenamento local.',
    ],
  },
  {
    title: 'Crianças e adolescentes',
    paragraphs: [
      'O FluxoPro não é direcionado a crianças. O uso por menores de 18 anos deve ocorrer com assistência ou representação dos pais ou responsáveis, no melhor interesse do menor e conforme o art. 14 da LGPD. Se identificarmos conta de criança sem o consentimento adequado, poderemos suspendê-la e apagar os dados.',
    ],
  },
  {
    title: 'Incidentes de segurança',
    paragraphs: [
      'Se ocorrer incidente de segurança que possa acarretar risco ou dano relevante aos titulares, comunicaremos a ANPD e os titulares afetados em prazo razoável, conforme o art. 48 da LGPD, informando a natureza dos dados, as medidas adotadas e orientações de proteção.',
    ],
  },
  {
    title: 'Alterações desta Política',
    paragraphs: [
      'Podemos atualizar esta Política para refletir mudanças do produto, da lei ou de operadores. Mudanças relevantes serão comunicadas no app ou por canal oficial antes da vigência, com nova versão registrada no histórico desta página e, quando necessário, novo aceite ou consentimento.',
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <LegalPage
      title="Privacidade e proteção de dados"
      intro="Em linguagem simples: seus dados financeiros são seus. O FluxoPro só trabalha com o que você registra ou importa manualmente — sem senha de banco e sem conexão automática com sua conta."
      version={LEGAL_VERSIONS.privacy}
      sections={sections}
    />
  );
}
