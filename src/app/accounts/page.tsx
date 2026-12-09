'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import type { Account } from '@/lib/definitions';
import { AccountsTable } from '@/components/accounts/AccountsTable';
import { AccountDialog } from '@/components/accounts/AccountDialog';
import { useData } from '@/context/DataContext';
import { PageSkeleton } from '@/components/shared/PageSkeleton';

export default function AccountsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined);
  const { accounts, isLoading } = useData();

  const handleAddAccount = () => {
    setSelectedAccount(undefined);
    setDialogOpen(true);
  };

  const handleEditAccount = (account: Account) => {
    setSelectedAccount(account);
    setDialogOpen(true);
  };

  if (isLoading) {
    return <PageSkeleton title="Gerenciar Contas" />;
  }

  return (
    <div className="animate-fluxo-enter flex flex-col gap-8">
      <PageHeader title="Gerenciar Contas">
        <Button onClick={handleAddAccount}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Adicionar Conta
        </Button>
      </PageHeader>

      <AccountsTable accounts={accounts || []} onEdit={handleEditAccount} />

      <AccountDialog
        isOpen={dialogOpen}
        onOpenChange={setDialogOpen}
        account={selectedAccount}
      />
    </div>
  );
}
