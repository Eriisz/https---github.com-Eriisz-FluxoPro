import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FluxoProLogo } from '@/components/brand/FluxoProLogo';
import { Button } from '@/components/ui/button';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-primary/10 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/comercial" aria-label="FluxoPro — página comercial">
          <FluxoProLogo showTagline markClassName="h-9 w-9" />
        </Link>
        <nav aria-label="Navegação pública" className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/comercial#funcionalidades" className="text-muted-foreground transition hover:text-foreground">
            Funcionalidades
          </Link>
          <Link href="/comercial#como-funciona" className="text-muted-foreground transition hover:text-foreground">
            Como funciona
          </Link>
          <Link href="/planos" className="text-muted-foreground transition hover:text-foreground">
            Planos
          </Link>
          <Link href="/demo" className="text-muted-foreground transition hover:text-foreground">
            Demonstração
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">
              Criar conta
              <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-primary/10 bg-card/60">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <FluxoProLogo showTagline />
          <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">
            Inteligência financeira pessoal para saber quanto você pode gastar, quanto fôlego tem
            e qual é a próxima melhor ação — sem conectar sua conta bancária.
          </p>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            O FluxoPro organiza e analisa suas informações. Ele não move dinheiro, não paga Pix ou
            boleto e não acessa sua conta no banco.
          </p>
        </div>
        <nav aria-label="Produto" className="space-y-3 text-sm">
          <p className="font-semibold">Produto</p>
          <Link href="/comercial" className="block text-muted-foreground hover:text-foreground">Visão geral</Link>
          <Link href="/planos" className="block text-muted-foreground hover:text-foreground">Planos</Link>
          <Link href="/demo" className="block text-muted-foreground hover:text-foreground">Demonstração</Link>
          <Link href="/signup" className="block text-muted-foreground hover:text-foreground">Criar conta</Link>
        </nav>
        <nav aria-label="Legal" className="space-y-3 text-sm">
          <p className="font-semibold">Legal</p>
          <Link href="/privacidade" className="block text-muted-foreground hover:text-foreground">Privacidade (LGPD)</Link>
          <Link href="/termos" className="block text-muted-foreground hover:text-foreground">Termos de uso</Link>
          <Link href="/cookies" className="block text-muted-foreground hover:text-foreground">Cookies e armazenamento local</Link>
          <Link href="/excluir-conta" className="block text-muted-foreground hover:text-foreground">Excluir minha conta</Link>
          <Link href="/login" className="block text-muted-foreground hover:text-foreground">Entrar</Link>
        </nav>
      </div>
      <div className="border-t border-primary/10 py-4 text-center text-xs text-muted-foreground">
        FluxoPro — Seu dinheiro em fluxo.
      </div>
    </footer>
  );
}

export function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <main>{children}</main>
      <PublicFooter />
    </div>
  );
}
