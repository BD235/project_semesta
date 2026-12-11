import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, PlusCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { QuickNumpad } from '@/features/transactions/components/QuickNumpad';
import { useWalletAndCategoryOptions } from '@/features/wallets/useWalletAndCategoryOptions';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Input, Label, Select } from '@/shared/components/ui/input';
import {
  PostTransactionFormSchema,
  type PostTransactionFormValues,
} from '@/shared/contracts/mutations';
import { supabase } from '@/shared/lib/supabase';

interface QuickTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickTransactionModal({
  isOpen,
  onClose,
}: QuickTransactionModalProps) {
  const queryClient = useQueryClient();
  const { data: meta } = useWalletAndCategoryOptions(isOpen);
  const wallets = meta?.wallets ?? [];
  const categories = meta?.categories ?? [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PostTransactionFormValues>({
    resolver: zodResolver(PostTransactionFormSchema),
    defaultValues: {
      walletId: '',
      categoryId: '',
      amountString: '',
      reportKind: 'expense',
      note: '',
    },
  });

  const selectedKind = watch('reportKind');
  const selectedCategoryId = watch('categoryId');
  const selectedWalletId = watch('walletId');
  const amountString = watch('amountString');
  const filteredCategories = categories.filter((c) => c.kind === selectedKind);

  useEffect(() => {
    if (!isOpen) return;
    if (wallets[0] && !selectedWalletId) {
      setValue('walletId', wallets[0].id, { shouldValidate: false });
    }
    const match = categories.find((c) => c.kind === selectedKind);
    setValue('categoryId', match ? match.id : '', { shouldValidate: false });
  }, [isOpen, wallets, categories, selectedKind, selectedWalletId, setValue]);

  const mutation = useMutation({
    mutationFn: async (values: PostTransactionFormValues) => {
      const { data, error } = await supabase.rpc('post_transaction', {
        p_operation_id: crypto.randomUUID(),
        p_base_version: 1,
        p_wallet_id: values.walletId,
        p_category_id: values.categoryId,
        p_amount: values.amountString as unknown as number,
        p_report_kind: values.reportKind,
        p_occurred_at: new Date().toISOString(),
        p_note: values.note || undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await Promise.all(
        ['wallets', 'transactions', 'dashboard', 'budgets'].map((k) =>
          queryClient.invalidateQueries({ queryKey: [k] }),
        ),
      );
      reset();
      onClose();
    },
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent onClose={onClose}>
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <PlusCircle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Catat Transaksi Cepat (&lt; 10 Detik)</DialogTitle>
              <DialogDescription>
                Mutasi atomik &amp; idempoten via RPC{' '}
                <code>post_transaction</code>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {mutation.error && (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {mutation.error instanceof Error
              ? mutation.error.message
              : 'Gagal menyimpan transaksi'}
          </div>
        )}

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-3.5"
          noValidate
        >
          <div className="grid grid-cols-2 gap-2.5">
            {(['expense', 'income'] as const).map((kind) => (
              <label
                key={kind}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  selectedKind === kind
                    ? kind === 'expense'
                      ? 'border-rose-600 bg-rose-50 text-rose-700'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-zinc-200 bg-white text-zinc-600'
                }`}
              >
                <input
                  type="radio"
                  value={kind}
                  className="sr-only"
                  {...register('reportKind')}
                />
                {kind === 'expense' ? (
                  <ArrowUpRight className="h-4 w-4" />
                ) : (
                  <ArrowDownLeft className="h-4 w-4" />
                )}
                {kind === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </label>
            ))}
          </div>

          <div>
            <Label htmlFor="amountString">
              Nominal Rupiah (Bilangan Bulat)
            </Label>
            <Input
              id="amountString"
              inputMode="numeric"
              autoFocus
              placeholder="25000"
              className="font-mono text-sm font-bold"
              {...register('amountString')}
            />
            {errors.amountString && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.amountString.message}
              </p>
            )}
          </div>

          <QuickNumpad
            value={amountString}
            onChange={(val) =>
              setValue('amountString', val, { shouldValidate: true })
            }
            suggestions={filteredCategories.slice(0, 4)}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={(id) =>
              setValue('categoryId', id, { shouldValidate: true })
            }
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="walletId">Pilih Dompet</Label>
              <Select id="walletId" {...register('walletId')}>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.kind})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="categoryId">Pilih Kategori</Label>
              <Select id="categoryId" {...register('categoryId')}>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="note">Catatan (Opsional)</Label>
            <Input
              id="note"
              placeholder="Contoh: Nasi Padang Siang"
              {...register('note')}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Menyimpan...' : 'Simpan Transaksi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
