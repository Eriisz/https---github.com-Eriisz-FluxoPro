
"use client";

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
} from '@/components/ui/sidebar';
import {
  CreditCard, Bell,  Import,
  BrainCircuit,
  Landmark,
  LayoutDashboard,
  Wallet,
  Settings,
  Tags,
  Menu,
  LogOut,
  Loader,
  Target,
  FileBarChart,
  Calculator,
  Eye,
  EyeOff,
  Search,
  CalendarDays,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import Link from 'next/link';
import { useAuth, useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import type { User as UserProfile } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useData } from '@/context/DataContext';
import { GlobalSearch } from '@/components/search/GlobalSearch';
import { FluxoProLogo, FluxoProMark } from '@/components/brand/FluxoProLogo';
import { LegalAcceptanceBanner } from '@/components/legal/LegalAcceptanceBanner';
import { RecoverySetupBanner } from '@/components/auth/RecoverySetupBanner';


const navItems = [
  { href: '/', label: 'Painel', icon: LayoutDashboard },
  { href: '/inteligencia', label: 'Inteligência', icon: BrainCircuit },
  { href: '/calendario', label: 'Calendário', icon: CalendarDays },
  { href: '/history', label: 'Histórico', icon: Wallet },
  { href: '/accounts', label: 'Contas', icon: Landmark },
  { href: '/cards', label: 'Faturas', icon: CreditCard },
  { href: '/reminders', label: 'Lembretes', icon: Bell },
  { href: '/connections', label: 'Importação bancária', icon: Import },
  { href: '/categories', label: 'Categorias', icon: Tags },
  { href: '/budgets', label: 'Orçamentos', icon: FileBarChart },
  { href: '/goals', label: 'Metas', icon: Target },
  { href: '/calculators', label: 'Calculadoras', icon: Calculator },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { isBalanceVisible, toggleBalanceVisibility } = useData();
  const [authWaitTimedOut, setAuthWaitTimedOut] = React.useState(false);

  const isAuthPage =
    pathname === '/login' || pathname === '/signup' || pathname === '/recuperar-senha';
  const isPublicPage =
    isAuthPage ||
    pathname === '/demo' ||
    pathname === '/comercial' ||
    pathname === '/planos' ||
    pathname === '/privacidade' ||
    pathname === '/termos' ||
    pathname === '/cookies' ||
    pathname === '/excluir-conta';

  React.useEffect(() => {
    if (!isUserLoading) {
      setAuthWaitTimedOut(false);
      return;
    }

    const timer = window.setTimeout(() => setAuthWaitTimedOut(true), 10000);
    return () => window.clearTimeout(timer);
  }, [isUserLoading]);

  const userDocRef = useMemoFirebase(
    () => (user ? doc(firestore, `users/${user.uid}`) : null),
    [firestore, user]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);


  React.useEffect(() => {
    if (!isUserLoading && !user && !isPublicPage) {
      router.push('/login');
    }
  }, [isUserLoading, user, isPublicPage, router]);


  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  if (isPublicPage) {
    return <>{children}</>;
  }

  if (isUserLoading || !user) {
    if (isUserLoading && authWaitTimedOut) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm">
            <h1 className="text-xl font-semibold">A sessão está demorando para carregar</h1>
            <p className="text-sm text-muted-foreground">
              Verifique sua conexão e tente novamente. Você também pode entrar pela tela de login ou conhecer o app com dados de demonstração.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => window.location.reload()}>Tentar novamente</Button>
              <Button variant="outline" asChild><Link href="/login">Ir para login</Link></Button>
            </div>
            <Link href="/demo" className="inline-block text-sm font-medium text-primary underline underline-offset-4">
              Abrir demonstração
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader className="w-16 h-16 animate-spin text-primary" />
      </div>
    );
  }

  const getInitials = (name?: string) => {
    if (!name) return '?';
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return names[0].substring(0, 2).toUpperCase();
  }


  const sidebarContent = (
    <>
      <SidebarHeader className="p-4 flex items-center justify-between">
        <Link href="/" aria-label="FluxoPro — Painel">
          <FluxoProLogo showTagline />
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={toggleBalanceVisibility} className="text-foreground">
              {isBalanceVisible ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
          </Button>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href}>
                <SidebarMenuButton
                  isActive={pathname === item.href}
                  className="relative text-base transition-all duration-200 hover:translate-x-0.5"
                >
                  <span
                    aria-hidden
                    className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary transition-all duration-300 ${pathname === item.href ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-50'}`}
                  />
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
             <SidebarMenuItem>
                <Link href="/settings">
                    <SidebarMenuButton isActive={pathname === '/settings'} className="relative text-base transition-all duration-200 hover:translate-x-0.5">
                        <span
                          aria-hidden
                          className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary transition-all duration-300 ${pathname === '/settings' ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-50'}`}
                        />
                        <Settings className="w-5 h-5" />
                        <span>Ajustes</span>
                    </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
                <SidebarMenuButton onClick={handleLogout} className="text-base">
                    <LogOut className="w-5 h-5" />
                    <span>Sair</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
        <div className="p-4 border-t border-border mt-2">
            <div className="flex items-center gap-3">
                <Avatar>
                    <AvatarFallback>
                        {isProfileLoading ? <Loader className="w-4 h-4 animate-spin"/> : getInitials(userProfile?.name)}
                    </AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-semibold">{isProfileLoading ? 'Carregando...' : userProfile?.name || 'Usuário'}</p>
                    <p className="text-xs text-muted-foreground">{userProfile?.phoneNumber}</p>
                </div>
            </div>
        </div>
      </SidebarFooter>
    </>
  );

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full min-w-0 bg-background">
        <div className="hidden md:block">
          <Sidebar>{sidebarContent}</Sidebar>
        </div>
        <div className="flex min-w-0 flex-col flex-1">
          <header className="sticky top-0 z-10 flex items-center h-16 px-4 border-b bg-background/80 backdrop-blur-sm md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button size="icon" variant="ghost">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 bg-card border-r-0">
                <Sidebar variant="sidebar" collapsible="none">{sidebarContent}</Sidebar>
              </SheetContent>
            </Sheet>
            <Link href="/" className="ml-4 flex items-center gap-2" aria-label="FluxoPro — Painel">
              <FluxoProMark className="h-8 w-8" />
              <span className="font-headline text-xl font-bold text-foreground">
                Fluxo<span className="text-primary">Pro</span>
              </span>
            </Link>
            <div className="ml-auto flex items-center">
              <Button variant="ghost" size="icon" onClick={() => window.dispatchEvent(new Event('fluxopro:open-search'))}>
                <Search className="w-5 h-5" />
              </Button>
            </div>
          </header>
          <SidebarInset className="min-w-0">
            <div className="hidden md:flex items-center justify-end gap-3 px-8 pt-6">
              <Button
                variant="outline"
                className="min-w-[280px] justify-between border-primary/20 bg-card/70 text-muted-foreground"
                onClick={() => window.dispatchEvent(new Event('fluxopro:open-search'))}
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  Pesquisar transações, contas, metas...
                </span>
                <kbd className="rounded border border-primary/20 px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
              </Button>
            </div>
            <main className="flex min-w-0 flex-col flex-1 p-4 md:p-8">
              <div key={pathname} className="animate-fluxo-enter w-full max-w-7xl mx-auto">
                <LegalAcceptanceBanner userProfile={userProfile} isProfileLoading={isProfileLoading} />
                <RecoverySetupBanner userProfile={userProfile} isProfileLoading={isProfileLoading} />
                {children}
              </div>
            </main>
          </SidebarInset>
          <GlobalSearch />
        </div>
      </div>
    </SidebarProvider>
  );
}
