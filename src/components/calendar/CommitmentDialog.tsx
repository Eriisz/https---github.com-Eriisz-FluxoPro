'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useData } from '@/context/DataContext';
import { useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { Commitment } from '@/lib/definitions';
import { saveCommitment, validateCommitment, type CommitmentFormValues } from '@/lib/commitment-writes';
import { bahiaDayKey } from '@/lib/calendar-engine';
import { parseMoney } from '@/lib/money';

const selectClass = 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export type CommitmentDraft = Partial<CommitmentFormValues>;

export function CommitmentDialog({ open, onOpenChange, existing, draft }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: Commitment;
  draft?: CommitmentDraft;
}) {
  const { accounts, categories, isDemo } = useData();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    description: '', amount: '', type: 'expense' as 'income' | 'expense',
    startDate: bahiaDayKey(new Date()), categoryId: '', accountId: '',
    recurrence: 'monthly' as Commitment['recurrence'],
    installmentCurrent: '', installmentTotal: '', reminderDays: '3', note: '',
  });

  useEffect(() => {
    if (!open) return;
    const source = existing ?? draft;
    setForm({
      description: source?.description ?? '',
      amount: source?.amount ? String(source.amount).replace('.', ',') : '',
      type: source?.type ?? 'expense',
      startDate: source?.startDate ?? bahiaDayKey(new Date()),
      categoryId: source?.categoryId ?? '',
      accountId: source?.accountId ?? '',
      recurrence: source?.recurrence ?? 'monthly',
      installmentCurrent: source?.installments ? String(source.installments.current) : '',
      installmentTotal: source?.installments ? String(source.installments.total) : '',
      reminderDays: String(source?.reminderDays ?? 3),
      note: source?.note ?? '',
    });
  }, [open, existing, draft]);

  const set = (patch: Partial<typeof form>) => setForm(current => ({ ...current, ...patch }));

  async function submit() {
    const amount = parseMoney(form.amount);
    const values: CommitmentFormValues = {
      description: form.description,
      amount: amount ?? 0,
      type: form.type,
      startDate: form.startDate,
      categoryId: form.categoryId || null,
      accountId: form.accountId || null,
      recurrence: form.recurrence,
      installments: form.installmentTotal
        ? { current: Number(form.installmentCurrent || 1), total: Number(form.installmentTotal) } : null,
      reminderDays: Number(form.reminderDays) as Commitment['reminderDays'],
      note: form.note,
    };
    const error = validateCommitment(values);
    if (error) { toast({ variant: 'destructive', title: error }); return; }
    if (isDemo || !user) { toast({ title: 'Demonstração', description: 'Crie uma conta para agendar compromissos de verdade.' }); return; }
    setSaving(true);
    try {
      await saveCommitment(firestore, user.uid, values, existing);
      toast({ title: existing ? 'Compromisso atualizado' : 'Compromisso agendado' });
      onOpenChange(false);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Não foi possível salvar', description: err instanceof Error ? err.message : undefined });
    } finally { setSaving(false); }
  }

  const visibleCategories = (categories ?? []).filter(category => category.type === form.type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existing ? 'Editar compromisso' : 'Novo compromisso'}</DialogTitle>
          <DialogDescription>
            Contas, salário, assinaturas e parcelas que você agenda aqui entram na projeção do calendário. Nada é buscado no banco.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="commitment-description">Descrição</Label>
            <Input id="commitment-description" value={form.description} onChange={e => set({ description: e.target.value })} placeholder="Ex.: Aluguel, salário, internet" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="commitment-type">Tipo</Label>
              <select id="commitment-type" className={selectClass} value={form.type} onChange={e => set({ type: e.target.value as 'income' | 'expense', categoryId: '' })}>
                <option value="expense">Saída (a pagar)</option>
                <option value="income">Entrada (a receber)</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="commitment-amount">Valor (R$)</Label>
              <Input id="commitment-amount" inputMode="decimal" value={form.amount} onChange={e => set({ amount: e.target.value })} placeholder="0,00" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="commitment-date">{form.installmentTotal ? 'Data da próxima parcela' : 'Data'}</Label>
              <Input id="commitment-date" type="date" value={form.startDate} onChange={e => set({ startDate: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="commitment-recurrence">Repetição</Label>
              <select id="commitment-recurrence" className={selectClass} value={form.recurrence} onChange={e => set({ recurrence: e.target.value as Commitment['recurrence'] })} disabled={!!form.installmentTotal}>
                <option value="none">Uma vez</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensal</option>
                <option value="yearly">Anual</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="commitment-installment-current">Parcela atual (opcional)</Label>
              <Input id="commitment-installment-current" inputMode="numeric" value={form.installmentCurrent} onChange={e => set({ installmentCurrent: e.target.value.replace(/\D/g, '') })} placeholder="Ex.: 2" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="commitment-installment-total">Total de parcelas</Label>
              <Input id="commitment-installment-total" inputMode="numeric" value={form.installmentTotal} onChange={e => set({ installmentTotal: e.target.value.replace(/\D/g, '') })} placeholder="Ex.: 6" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="commitment-category">Categoria</Label>
              <select id="commitment-category" className={selectClass} value={form.categoryId} onChange={e => set({ categoryId: e.target.value })}>
                <option value="">Sem categoria</option>
                {visibleCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="commitment-account">Conta ou cartão</Label>
              <select id="commitment-account" className={selectClass} value={form.accountId} onChange={e => set({ accountId: e.target.value })}>
                <option value="">Conta principal</option>
                {(accounts ?? []).filter(account => form.type === 'expense' || account.type !== 'CartaoCredito')
                  .map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="commitment-reminder">Lembrar</Label>
            <select id="commitment-reminder" className={selectClass} value={form.reminderDays} onChange={e => set({ reminderDays: e.target.value })}>
              <option value="0">No dia</option>
              <option value="1">1 dia antes</option>
              <option value="3">3 dias antes</option>
              <option value="7">7 dias antes</option>
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="commitment-note">Observação (opcional)</Label>
            <Input id="commitment-note" value={form.note} onChange={e => set({ note: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? 'Salvando…' : 'Salvar compromisso'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
