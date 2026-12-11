import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PieChart, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

interface BudgetAllocationFormProps {
  activePeriodId?: string;
  categories: Array<{ id: string; name: string }>;
}

export function BudgetAllocationForm({
  activePeriodId,
  categories,
}: BudgetAllocationFormProps) {
  const queryClient = useQueryClient();
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [amountString, setAmountString] = useState('');
  const [reason, setReason] = useState<'initial' | 'increase' | 'decrease'>(
    'increase',
  );

  const allocateMutation = useMutation({
    mutationFn: async () => {
      if (!activePeriodId) {
        throw new Error('Periode finansial aktif belum ditemukan');
      }
      const signedAmount =
        reason === 'decrease' ? `-${amountString}` : amountString;

      const { error: rpcErr } = await supabase.rpc('allocate_budget', {
        p_operation_id: crypto.randomUUID(),
        p_period_id: activePeriodId,
        p_category_id: selectedCategoryId,
        p_amount: signedAmount as unknown as number,
        p_reason: reason,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setAmountString('');
    },
  });

  return (
    <Card>
      <CardContent className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (selectedCategoryId && /^\d+$/.test(amountString)) {
              allocateMutation.mutate();
            }
          }}
        >
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-zinc-900">
              Alokasi / Revisi Plafon Anggaran Kategori (RPC `allocate_budget`)
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              required
              aria-label="Pilih kategori anggaran"
            >
              <option value="">-- Pilih Kategori Pengeluaran --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <Select
              value={reason}
              onChange={(e) =>
                setReason(e.target.value as 'initial' | 'increase' | 'decrease')
              }
              aria-label="Alasan alokasi anggaran"
            >
              <option value="initial">Pagu Awal (Initial)</option>
              <option value="increase">Tambah Plafon (+ Increase)</option>
              <option value="decrease">Kurangi Plafon (- Decrease)</option>
            </Select>

            <Input
              type="text"
              inputMode="numeric"
              value={amountString}
              onChange={(e) => setAmountString(e.target.value)}
              placeholder="Nominal Plafon (Rp, mis. 500000)"
              required
              className="font-mono tabular-nums"
            />

            <Button
              type="submit"
              variant="primary"
              disabled={allocateMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              {allocateMutation.isPending
                ? 'Menyimpan...'
                : 'Simpan Alokasi Budget'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
