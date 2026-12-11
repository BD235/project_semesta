import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Label, Select } from '@/shared/components/ui/input';
import {
  CreateWalletFormSchema,
  type CreateWalletFormValues,
} from '@/shared/contracts/mutations';
import { supabase } from '@/shared/lib/supabase';

interface CreateWalletFormProps {
  onSuccessClose: () => void;
}

export default function CreateWalletForm({
  onSuccessClose,
}: CreateWalletFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateWalletFormValues>({
    resolver: zodResolver(CreateWalletFormSchema),
    defaultValues: {
      name: '',
      kind: 'bank',
      includeInSpendable: true,
      initialBalanceString: '0',
    },
  });

  const createWalletMutation = useMutation({
    mutationFn: async (values: CreateWalletFormValues) => {
      const { error: rpcErr } = await supabase.rpc(
        'create_wallet_with_opening_balance',
        {
          p_operation_id: crypto.randomUUID(),
          p_name: values.name,
          p_kind: values.kind,
          p_include_in_spendable: values.includeInSpendable,
          p_initial_balance: (values.initialBalanceString ||
            '0') as unknown as number,
        },
      );
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      reset();
      onSuccessClose();
    },
  });

  return (
    <Card className="border-emerald-200">
      <CardContent className="p-6">
        <form
          onSubmit={handleSubmit((values) =>
            createWalletMutation.mutate(values),
          )}
          noValidate
        >
          <h2 className="text-base font-bold text-zinc-900">
            Buat Dompet Baru (dengan Saldo Awal Ledger Otomatis)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="walletName">Nama Dompet</Label>
              <Input
                id="walletName"
                type="text"
                placeholder="Contoh: Bank Mandiri / OVO"
                {...register('name')}
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="walletKind">Jenis Dompet</Label>
              <Select id="walletKind" {...register('kind')}>
                <option value="cash">Tunai (Cash)</option>
                <option value="bank">Rekening Bank (Bank)</option>
                <option value="ewallet">Dompet Digital (E-Wallet)</option>
                <option value="other">Lainnya (Other)</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="initialBalance">Saldo Awal (Rp)</Label>
              <Input
                id="initialBalance"
                type="text"
                inputMode="numeric"
                placeholder="0"
                className="font-mono tabular-nums"
                {...register('initialBalanceString')}
              />
              {errors.initialBalanceString && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.initialBalanceString.message}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-zinc-300 text-emerald-600"
                {...register('includeInSpendable')}
              />
              Sertakan dompet ini dalam perhitungan Safe-to-Spend harian
            </label>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onSuccessClose}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={createWalletMutation.isPending}
              >
                {createWalletMutation.isPending
                  ? 'Menyimpan...'
                  : 'Simpan Dompet'}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
