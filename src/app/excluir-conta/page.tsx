import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/legal/LegalPage';
import { LEGAL_CONFIG, LEGAL_VERSIONS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Excluir minha conta',
  description:
    'Como excluir sua conta e seus dados do FluxoPro dentro do app ou pelo canal de suporte, o que é apagado e o efeito em assinaturas.',
};

const support = LEGAL_CONFIG.supportEmail
  ? `pelo e-mail ${LEGAL_CONFIG.supportEmail}`
  : 'pelo canal de suporte oficial que será publicado nesta página antes do lançamento (campo a preencher em src/lib/legal.ts)';

const sections: LegalSection[] = [
  {
    title: 'Excluir dentro do app (caminho principal)',
    bullets: [
      'Entre na sua conta no FluxoPro (site ou aplicativo Android).',
      'Abra Ajustes → Privacidade e seus dados.',
      'Se quiser guardar uma cópia, exporte antes: JSON completo da conta e/ou CSV de lançamentos.',
      'Toque em Excluir conta, digite EXCLUIR e confirme sua senha para reautenticar.',
      'Ao concluir, sua sessão é encerrada e você volta para a tela de login. A exclusão é irreversível.',
    ],
  },
  {
    title: 'Se você não consegue entrar',
    paragraphs: [
      `Se perdeu o acesso ao celular de login ou à senha, peça a exclusão ${support}, informando o número de celular da conta e um meio de contato. Podemos pedir confirmação de identidade proporcional ao risco, para não apagar a conta de outra pessoa. Responderemos e concluiremos o pedido nos prazos da LGPD, informando você ao final.`,
      'Nunca envie senha bancária, número completo de cartão ou CVV: o FluxoPro não usa esses dados e não os pede para excluir conta.',
    ],
  },
  {
    title: 'O que é apagado',
    bullets: [
      'Seu perfil (nome, celular de cadastro e registros de aceite/consentimento vinculados à conta).',
      'Todas as suas coleções de dados: contas e cartões cadastrados, categorias, orçamentos, metas e lançamentos, incluindo o que veio de importação manual de CSV.',
      'Seu acesso de login (usuário de autenticação), encerrando a sessão neste aparelho e impedindo novo acesso com aquela conta.',
      'Preferências e estado de lembretes salvos localmente neste aparelho, quando a exclusão é feita por ele.',
    ],
  },
  {
    title: 'Prazos e retenções legais',
    paragraphs: [
      'A exclusão dentro do app é executada na hora da confirmação. Cópias de segurança da infraestrutura podem levar um ciclo adicional para expirar, sem uso para outras finalidades.',
      'Registros que a lei obriga a guardar — por exemplo, documentos fiscais de assinaturas pagas e registros de acesso exigidos pelo Marco Civil da Internet — podem ser retidos pelo prazo legal, com acesso restrito, e depois eliminados ou anonimizados. Isso não mantém sua conta ativa nem seus registros financeiros disponíveis no produto.',
    ],
  },
  {
    title: 'Efeito em assinaturas e planos',
    paragraphs: [
      'Excluir a conta encerra o acesso ao FluxoPro e apaga seus dados do produto, mas não cancela automaticamente assinaturas contratadas na Google Play, na App Store ou em provedor de pagamento. Para não ser cobrado no próximo período, cancele também a assinatura na loja/provedor onde contratou.',
      'Reembolsos seguem os Termos de uso, o direito de arrependimento do Código de Defesa do Consumidor quando aplicável e as regras da loja de aplicativos.',
    ],
  },
  {
    title: 'Antes de excluir, considere exportar',
    paragraphs: [
      'Depois da exclusão não conseguimos recuperar seus lançamentos, metas ou histórico. Se pode precisar deles para imposto de renda, comprovação ou migração, exporte o JSON e o CSV em Ajustes → Privacidade e seus dados antes de confirmar.',
    ],
  },
];

export default async function ExcluirContaPage({
  searchParams,
}: {
  searchParams: Promise<{ excluida?: string }>;
}) {
  const { excluida } = await searchParams;
  return (
    <>
      {excluida === '1' && (
        <div className="border-b border-primary/15 bg-primary/5 px-4 py-4 text-center text-sm">
          Sua conta e seus dados do FluxoPro foram excluídos. Obrigado por ter usado o
          FluxoPro. Se tinha assinatura em loja de aplicativos, lembre de cancelá-la também
          na loja.
        </div>
      )}
      <LegalPage
        title="Excluir minha conta e meus dados"
        intro="Você pode apagar sua conta e todos os seus registros do FluxoPro a qualquer momento, sem precisar falar com ninguém — e também existe caminho alternativo se perdeu o acesso."
        version={LEGAL_VERSIONS.privacy}
        sections={sections}
        showHistory={false}
      />
      <p className="mx-auto -mt-8 w-full max-w-3xl px-4 pb-14 text-sm text-muted-foreground sm:px-6 lg:px-8">
        Veja também a{' '}
        <Link href="/privacidade" className="font-medium text-primary underline underline-offset-4">
          Política de Privacidade
        </Link>{' '}
        e os{' '}
        <Link href="/termos" className="font-medium text-primary underline underline-offset-4">
          Termos de uso
        </Link>
        .
      </p>
    </>
  );
}
