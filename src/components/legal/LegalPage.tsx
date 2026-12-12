import Link from 'next/link';
import { PublicPage } from '@/components/commercial/PublicChrome';
import {
  LEGAL_EFFECTIVE_DATE,
  LEGAL_HISTORY,
  legalConfigPending,
} from '@/lib/legal';

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

const legalLinks: Array<[string, string]> = [
  ['/termos', 'Termos de uso'],
  ['/privacidade', 'Privacidade (LGPD)'],
  ['/cookies', 'Cookies e armazenamento local'],
  ['/excluir-conta', 'Excluir minha conta'],
];

function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function LegalPage({
  eyebrow = 'Legal',
  title,
  intro,
  version,
  sections,
  showHistory = true,
}: {
  eyebrow?: string;
  title: string;
  intro: string;
  version: string;
  sections: LegalSection[];
  showHistory?: boolean;
}) {
  const pending = legalConfigPending();
  return (
    <PublicPage>
      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h1 className="mt-4 font-headline text-5xl font-bold tracking-tight">{title}</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">{intro}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          Versão {version} · vigente desde {formatDate(LEGAL_EFFECTIVE_DATE)}
        </p>

        {pending.length > 0 && (
          <p className="mt-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-6">
            <strong>Texto em preparação para publicação.</strong> Antes de esta versão valer
            publicamente, a operadora do FluxoPro precisa preencher em{' '}
            <code>src/lib/legal.ts</code>: {pending.join('; ')}. Nenhum dado pessoal é exibido
            aqui enquanto isso não for definido.
          </p>
        )}

        <nav aria-label="Documentos legais" className="mt-8 flex flex-wrap gap-2 text-sm">
          {legalLinks.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full border border-primary/20 px-3 py-1.5 font-medium text-primary transition hover:bg-primary/5"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-12 space-y-10">
          {sections.map((section, index) => (
            <section key={section.title}>
              <h2 className="font-headline text-2xl font-bold">
                {index + 1}. {section.title}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-3 leading-7 text-muted-foreground">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 list-disc space-y-2 pl-6 leading-7 text-muted-foreground">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {showHistory && (
          <section className="mt-14">
            <h2 className="font-headline text-2xl font-bold">Histórico de versões</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
              {LEGAL_HISTORY.map((entry) => (
                <li
                  key={`${entry.document}-${entry.version}`}
                  className="rounded-2xl border border-primary/10 bg-card/60 p-4"
                >
                  <strong className="text-foreground">
                    {entry.document} · v{entry.version}
                  </strong>{' '}
                  — {formatDate(entry.date)}. {entry.summary}
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </PublicPage>
  );
}
