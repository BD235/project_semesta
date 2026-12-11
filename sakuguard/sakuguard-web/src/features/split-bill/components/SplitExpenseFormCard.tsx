import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  splitBillEqual,
  splitBillProportional,
} from '@/shared/calculations/safeToSpend';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';
import { parseRupiahBigInt } from '@/shared/utils/currency';

interface SplitExpenseFormCardProps {
  groupId: string;
  members: Array<{ id: string; display_name: string; is_self: boolean }>;
  wallets: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
}

export function SplitExpenseFormCard({
  groupId,
  members,
  wallets,
  categories,
}: SplitExpenseFormCardProps) {
  const queryClient = useQueryClient();
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseTotal, setExpenseTotal] = useState('');
  const [splitMethod, setSplitMethod] = useState<'equal' | 'weight'>('equal');
  const [selectedWalletId, setSelectedWalletId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  const recordExpenseMutation = useMutation({
    mutationFn: async () => {
      const totalBigInt = parseRupiahBigInt(expenseTotal);
      const weights = members.map((_, idx) =>
        BigInt(splitMethod === 'weight' ? idx + 1 : 1),
      );
      const sharesArr =
        splitMethod === 'weight'
          ? splitBillProportional(totalBigInt, weights)
          : splitBillEqual(totalBigInt, members.length);

      const selfMember = members.find((m) => m.is_self) ?? members[0];
      const walletId = selectedWalletId || wallets[0]?.id;
      const categoryId = selectedCategoryId || categories[0]?.id;

      if (!selfMember || !walletId || !categoryId) {
        throw new Error('Pastikan anggota, dompet, dan kategori tersedia');
      }

      const sharesPayload = members.map((member, index) => ({
        member_id: member.id,
        amount_due: String(sharesArr[index] ?? 0n),
      }));

      const { error: rpcErr } = await supabase.rpc('record_split_expense', {
        p_operation_id: crypto.randomUUID(),
        p_group_id: groupId,
        p_title: expenseTitle.trim(),
        p_total_amount: expenseTotal as unknown as number,
        p_split_method: splitMethod,
        p_category_id: categoryId,
        p_wallet_id: walletId,
        p_payer_member_id: selfMember.id,
        p_shares: sharesPayload,
        p_occurred_at: new Date().toISOString(),
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['split-group-detail', groupId],
        }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setExpenseTitle('');
      setExpenseTotal('');
    },
  });

  return (
    <Card className="border-emerald-200">
      <CardContent className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (expenseTitle.trim() && /^\d+$/.test(expenseTotal)) {
              recordExpenseMutation.mutate();
            }
          }}
        >
          <h2 className="text-sm font-bold text-zinc-900">
            Catat Bon Patungan Baru (RPC `record_split_expense`)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Dompet Anda dipotong total bon, namun laporan pengeluaran pribadi
            hanya mencatat porsi makan Anda sendiri.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5">
            <Input
              type="text"
              value={expenseTitle}
              onChange={(e) => setExpenseTitle(e.target.value)}
              placeholder="Judul Bon (mis. Ayam Bakar)"
              required
            />
            <Input
              type="text"
              inputMode="numeric"
              value={expenseTotal}
              onChange={(e) => setExpenseTotal(e.target.value)}
              placeholder="Total Bon (Rp)"
              required
              className="font-mono tabular-nums"
            />
            <Select
              value={splitMethod}
              onChange={(e) =>
                setSplitMethod(e.target.value as 'equal' | 'weight')
              }
              aria-label="Metode bagi"
            >
              <option value="equal">Bagi Rata (Equal)</option>
              <option value="weight">Proporsional Bobot (Weight)</option>
            </Select>
            <Select
              value={selectedWalletId}
              onChange={(e) => setSelectedWalletId(e.target.value)}
              aria-label="Dompet penarik"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  Bayar pakai: {w.name}
                </option>
              ))}
            </Select>
            <Select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              aria-label="Kategori porsi pribadi"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Kategori: {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={recordExpenseMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              {recordExpenseMutation.isPending
                ? 'Menyimpan...'
                : 'Simpan & Bagi Bon'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
