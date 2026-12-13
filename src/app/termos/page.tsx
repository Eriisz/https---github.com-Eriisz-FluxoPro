import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { LEGAL_CONFIG, LEGAL_VERSIONS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Termos de uso',
  description:
    'Termos de uso do FluxoPro: ferramenta de organização e inteligência financeira que não move dinheiro, não paga contas e não acessa seu banco.',
};

const controller = LEGAL_CONFIG.controllerName ?? 'a operadora do FluxoPro';
const support = LEGAL_CONFIG.supportEmail
  ? `pelo e-mail ${LEGAL_CONFIG.supportEmail}`
  : 'pelos canais oficiais indicados no app (canal de suporte a ser publicado nesta página antes do lançamento)';

const sections: LegalSection[] = [
  {
    title: 'O serviço e seus limites',
    paragraphs: [
      `Estes Termos regulam o uso do FluxoPro, oferecido por ${controller}. Ao criar uma conta ou usar o serviço, você concorda com estes Termos e com a Política de Privacidade.`,
      'O FluxoPro é uma ferramenta de organização e inteligência financeira pessoal: contas e cartões cadastrados por você, categorias, orçamentos, metas, lembretes, importação manual de extratos em CSV e indicadores como score de saúde financeira, valor seguro para gastar, fôlego de caixa (runway), cenários e próximas ações.',
      'O FluxoPro não é instituição financeira, instituição de pagamento, corretora ou consultoria de investimentos. Ele não custodia valores, não executa pagamentos, Pix, transferências, saques ou investimentos, não concede crédito e não acessa sua conta bancária. Toda operação com seu dinheiro acontece fora do app, nos canais da sua instituição financeira, por sua iniciativa.',
      'Nunca pedimos senha do seu banco, número completo de cartão, CVV ou credenciais de instituições financeiras. Se alguém pedir isso em nome do FluxoPro, desconfie e avise-nos.',
    ],
  },
  {
    title: 'Elegibilidade e idade',
    paragraphs: [
      'O FluxoPro é destinado a pessoas com 18 anos ou mais, ou emancipadas, com capacidade civil para contratar. Menores de idade só podem usar o serviço com assistência ou representação dos pais ou responsáveis legais, que respondem pelo uso e pelos dados inseridos, observada a LGPD (art. 14).',
      'Ao se cadastrar, você declara que as informações fornecidas são verdadeiras e que tem direito de registrar os dados financeiros que inserir ou importar.',
    ],
  },
  {
    title: 'Sua conta e segurança',
    bullets: [
      'Você é responsável pela guarda da sua senha, por usar uma senha exclusiva e pelas atividades realizadas na sua conta.',
      'Mantenha seu e-mail de recuperação e seu celular verificado atualizados e sob seu controle: quem tiver acesso ao seu e-mail ou receber o código SMS enviado ao seu número poderá redefinir a senha. Nunca compartilhe códigos de verificação — o FluxoPro nunca pede o código fora das telas oficiais do app/site.',
      'A recuperação por e-mail depende de e-mail real cadastrado/confirmado; a recuperação por SMS depende de celular previamente vinculado e verificado em Ajustes → Segurança e acesso e da disponibilidade do provedor de envio. Contas antigas criadas só com celular devem adicionar e-mail e/ou vincular o celular já logadas para usar a recuperação.',
      'Avise-nos imediatamente ' + support + ' se suspeitar de acesso indevido ou uso não autorizado.',
      'Podemos suspender ou encerrar contas com indícios de fraude, abuso ou violação destes Termos, com aviso quando isso não comprometer a segurança do serviço ou de terceiros.',
      'No aplicativo Android, o desbloqueio por biometria é opcional e processado pelo sistema do aparelho; o FluxoPro não recebe nem armazena sua biometria.',
    ],
  },
  {
    title: 'Dados que você registra e importa',
    paragraphs: [
      'Os indicadores dependem da qualidade do que você registra ou importa. Lançamentos incompletos, duplicados ou desatualizados geram análises imprecisas — confira extratos importados antes de decidir.',
      'Você mantém todos os direitos sobre o conteúdo que insere (lançamentos, descrições, arquivos importados). Você nos concede apenas a licença limitada e necessária para armazenar, processar e exibir esse conteúdo dentro da sua conta e gerar os indicadores do serviço.',
      'Você pode exportar seus dados a qualquer momento em Ajustes → Privacidade e seus dados (JSON completo e CSV de lançamentos) e excluir a conta conforme a página de exclusão de conta.',
    ],
  },
  {
    title: 'Planos, cobrança, renovação e cancelamento',
    paragraphs: [
      'Os planos vigentes e seus preços são os exibidos na página de planos (hoje: Essencial gratuito, Pro e Família mensais). Enquanto a cobrança de um plano não estiver ativa para a sua conta, nenhum valor será cobrado.',
      'Quando a cobrança estiver ativa, antes da contratação serão apresentados preço, periodicidade, forma de pagamento, renovação automática (se houver) e como cancelar, sem cobrança escondida. Assinaturas contratadas em lojas de aplicativos (Google Play/App Store) seguem também as regras da loja, inclusive renovação, cancelamento e reembolso pela própria loja.',
    ],
    bullets: [
      'Cancelamento: você pode cancelar a renovação a qualquer momento pelos canais indicados na contratação; o acesso pago permanece até o fim do período já pago, salvo regra diversa da loja de aplicativos.',
      'Direito de arrependimento: nas contratações fora do estabelecimento comercial, o Código de Defesa do Consumidor (art. 49) assegura desistência em até 7 dias corridos da contratação, com devolução dos valores pagos, observadas as regras da loja de aplicativos quando a compra for feita por ela.',
      'Reembolsos fora do arrependimento seguem a política apresentada na contratação e a legislação aplicável; períodos já utilizados não são reembolsados proporcionalmente, salvo disposição legal ou da loja.',
      'Mudanças de preço só valem para períodos futuros e serão comunicadas com antecedência razoável; você pode cancelar antes da renovação se não concordar.',
      'Recursos de cada plano podem evoluir. Se um recurso pago relevante for removido, avisaremos com antecedência razoável e você poderá cancelar a renovação.',
    ],
  },
  {
    title: 'Limites das recomendações e decisões automatizadas',
    paragraphs: [
      'Score, valor seguro, cenários, simulações, anomalias, recorrências e próximas ações são estimativas educacionais calculadas a partir dos seus registros e de premissas simplificadas. Não são recomendação personalizada de investimento, crédito ou endividamento, nem garantia de resultado.',
      'As decisões financeiras são suas. Para situações complexas — dívidas relevantes, investimentos, impostos — considere orientação profissional habilitada.',
      'Você pode pedir revisão das decisões automatizadas que afetem seus interesses, nos termos do art. 20 da LGPD, conforme a Política de Privacidade.',
    ],
  },
  {
    title: 'Uso aceitável',
    bullets: [
      'Não use o FluxoPro para atividades ilícitas, lavagem de dinheiro, fraude ou para registrar dados de terceiros sem autorização.',
      'Não tente acessar dados de outras pessoas, burlar limites de plano, sobrecarregar, atacar ou comprometer a segurança do serviço.',
      'Não revenda, sublicencie ou compartilhe comercialmente o acesso sem autorização escrita; contas do plano Família são para o núcleo familiar definido na contratação.',
      'Não use robôs ou raspagem automatizada fora das funcionalidades oferecidas, nem copie o serviço para criar produto concorrente a partir do nosso código ou conteúdo protegido.',
    ],
  },
  {
    title: 'Propriedade intelectual',
    paragraphs: [
      'O FluxoPro, sua marca, identidade visual, textos, código e o motor de inteligência financeira são protegidos por direitos de propriedade intelectual e pertencem à operadora ou a seus licenciadores. Estes Termos não transferem nenhum desses direitos a você, apenas o direito de usar o serviço conforme aqui previsto.',
      'Sugestões e feedbacks que você enviar podem ser usados para melhorar o produto, sem obrigação de remuneração, preservados os seus direitos sobre dados pessoais.',
    ],
  },
  {
    title: 'Disponibilidade e mudanças do serviço',
    paragraphs: [
      'Trabalhamos para manter o serviço disponível, seguro e atualizado, mas não garantimos disponibilidade ininterrupta: podem ocorrer manutenções, falhas de provedores (como Firebase/Google e Vercel), indisponibilidade de lojas de aplicativos e mudanças de funcionalidades.',
      'Sempre que possível, avisaremos manutenções e mudanças relevantes com antecedência razoável e preservaremos a exportação dos seus dados. Faça exportações periódicas se quiser uma cópia própria.',
    ],
  },
  {
    title: 'Responsabilidade',
    paragraphs: [
      'Respondemos pelos danos que causarmos por falha nossa na prestação do serviço, nos limites da legislação brasileira, em especial do Código de Defesa do Consumidor. Nada nestes Termos exclui ou limita responsabilidade que não possa ser excluída ou limitada por lei.',
      'Não respondemos por decisões financeiras tomadas a partir de estimativas do app, por dados incorretos inseridos ou importados por você, por operações realizadas na sua instituição financeira, nem por perdas decorrentes de compartilhamento da sua senha ou de aparelho comprometido.',
      'Se você usa o plano gratuito, o serviço é oferecido no estado em que se encontra, sem prejuízo dos seus direitos como consumidor e como titular de dados.',
    ],
  },
  {
    title: 'Encerramento da conta',
    paragraphs: [
      'Você pode encerrar sua conta a qualquer momento em Ajustes → Privacidade e seus dados → Excluir conta, ou seguindo as instruções da página pública de exclusão de conta. A exclusão apaga seu perfil e seus registros no FluxoPro e o acesso de login, conforme detalhado naquela página e na Política de Privacidade.',
      'Excluir a conta não cancela automaticamente assinaturas contratadas em lojas de aplicativos: cancele também na loja para não ser cobrado no próximo período.',
      'Podemos encerrar o serviço ou contas específicas em caso de violação grave destes Termos, exigência legal ou descontinuação do produto, com aviso prévio razoável e oportunidade de exportar seus dados, salvo impedimento legal ou de segurança.',
    ],
  },
  {
    title: 'Privacidade e LGPD',
    paragraphs: [
      'O tratamento de dados pessoais segue a Política de Privacidade, a página de Cookies e armazenamento local e a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Em caso de conflito entre estes Termos e a Política de Privacidade sobre dados pessoais, prevalece a Política de Privacidade.',
    ],
  },
  {
    title: 'Alterações destes Termos',
    paragraphs: [
      'Podemos atualizar estes Termos para refletir mudanças do produto, da lei ou de provedores. Mudanças relevantes serão comunicadas no app ou por canal oficial antes de entrarem em vigor, com nova versão e data registradas no histórico desta página. Se você não concordar, pode encerrar a conta e exportar seus dados antes da vigência.',
      'O aceite de novas versões pode ser solicitado no próximo acesso; registramos versão, data/hora e método do aceite na sua conta.',
    ],
  },
  {
    title: 'Lei aplicável e foro',
    paragraphs: [
      'Estes Termos são regidos pelas leis da República Federativa do Brasil.',
      LEGAL_CONFIG.controllerCity
        ? `Fica eleito o foro da comarca de ${LEGAL_CONFIG.controllerCity} para dirimir controvérsias, ressalvado o direito do consumidor de propor ação no foro do seu domicílio, conforme o Código de Defesa do Consumidor.`
        : 'Controvérsias serão dirimidas no foro competente conforme a legislação brasileira, ressalvado o direito do consumidor de propor ação no foro do seu domicílio, conforme o Código de Defesa do Consumidor.',
      'Antes de qualquer medida judicial, fale conosco ' + support + ' — tentaremos resolver de forma direta e rápida.',
    ],
  },
];

export default function TermosPage() {
  return (
    <LegalPage
      title="Termos de uso"
      intro="O acordo em linguagem direta: o FluxoPro organiza e analisa; quem move o dinheiro é você, no seu banco."
      version={LEGAL_VERSIONS.terms}
      sections={sections}
    />
  );
}
