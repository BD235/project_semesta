import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, FolderOpen, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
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
  TransferWalletFormSchema,
  type TransferWalletFormValues,
} from '@/shared/contracts/mutations';
import { supabase } from '@/shared/lib/supabase';

interface TransferWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TransferWalletModal({
  isOpen,
  onClose,
}: TransferWalletModalProps) {
  const queryClient = useQueryClient();
  const { data: meta } = useWalletAndCategoryOptions(isOpen);
  const wallets = meta?.wallets ?? [];
  const expenseCategories = meta?.expenseCategories ?? [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TransferWalletFormValues>({
    resolver: zodResolver(TransferWalletFormSchema),
    defaultValues: {
      sourceWalletId: '',
      destinationWalletId: '',
      amountString: '',
      feeString: '0',
      feeCategoryId: '',
      note: '',
    },
  });

  const feeString = watch('feeString');
  const hasFee =
    /^\d+$/.test(feeString || '0') && BigInt(feeString || '0') > 0n;

  useEffect(() => {
    if (isOpen && wallets[0] && wallets[1]) {
      setValue('sourceWalletId', wallets[0].id, { shouldValidate: false });
      setValue('destinationWalletId', wallets[1].id, { shouldValidate: false });
    }
    if (isOpen && expenseCategories[0]) {
      const adminCat =
        expenseCategories.find((c) => c.name.toLowerCase().includes('admin')) ??
        expenseCategories[0];
      if (adminCat) {
        setValue('feeCategoryId', adminCat.id, { shouldValidate: false });
      }
    }
  }, [isOpen, wallets, expenseCategories, setValue]);

  const mutation = useMutation({
    mutationFn: async (values: TransferWalletFormValues) => {
      const feeValue = BigInt(values.feeString || '0');
      const { data, error } = await supabase.rpc('transfer_wallet', {
        p_operation_id: crypto.randomUUID(),
        p_source_wallet_id: values.sourceWalletId,
        p_dest_wallet_id: values.destinationWalletId,
        p_amount: values.amountString as unknown as number,
        p_fee: (feeValue > 0n ? values.feeString : '0') as unknown as number,
        p_fee_category_id:
          feeValue > 0n && values.feeCategoryId
            ? values.feeCategoryId
            : undefined,
        p_occurred_at: new Date().toISOString(),
        p_note: values.note || undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      reset();
      onClose();
    },
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent onClose={onClose}>
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Transfer Antar-Dompet</DialogTitle>
              <DialogDescription>
                Mutasi atomik; hanya biaya admin yang dihitung beban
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
              : 'Gagal melakukan transfer dompet'}
          </div>
        )}

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-3.5"
          noValidate
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="sourceWalletId">
                <Wallet className="mr-1 inline h-3.5 w-3.5 text-rose-500" />
                Dompet Asal
              </Label>
              <Select id="sourceWalletId" {...register('sourceWalletId')}>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.kind})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="destinationWalletId">
                <Wallet className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                Dompet Tujuan
              </Label>
              <Select
                id="destinationWalletId"
                {...register('destinationWalletId')}
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.kind})
                  </option>
                ))}
              </Select>
              {errors.destinationWalletId && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.destinationWalletId.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="transferAmount">Nominal Transfer (Rp)</Label>
              <Input
                id="transferAmount"
                inputMode="numeric"
                placeholder="100000"
                className="font-mono tabular-nums"
                {...register('amountString')}
              />
              {errors.amountString && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.amountString.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="transferFee">Biaya Admin (Opsional, Rp)</Label>
              <Input
                id="transferFee"
                inputMode="numeric"
                placeholder="0"
                className="font-mono tabular-nums"
                {...register('feeString')}
              />
            </div>
          </div>

          {hasFee && (
            <div>
              <Label htmlFor="feeCategoryId">
                <FolderOpen className="mr-1 inline h-3.5 w-3.5 text-zinc-400" />
                Kategori Beban Biaya Admin
              </Label>
              <Select id="feeCategoryId" {...register('feeCategoryId')}>
                {expenseCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="transferNote">Catatan Transfer (Opsional)</Label>
            <Input
              id="transferNote"
              placeholder="Contoh: Top-up GoPay dari BCA"
              {...register('note')}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Memproses...' : 'Konfirmasi Transfer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
