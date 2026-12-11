import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

interface RecurringRuleRow {
  id: string;
  name: string;
}

interface RecurringOccurrenceRow {
  id: string;
  rule_id: string;
  due_date: string;
  expected_amount: number | string;
  status: string;
}

interface RecurringBillsSectionProps {
  rules: RecurringRuleRow[];
  occurrences: RecurringOccurrenceRow[];
  defaultWalletId?: string;
  defaultCategoryId?: string;
}

export function RecurringBillsSection({
  rules,
  occurrences,
  defaultWalletId,
  defaultCategoryId,
}: RecurringBillsSectionProps) {
  const queryClient = useQueryClient();
  const [ruleName, setRuleName] = useState('');
  const [ruleAmountString, setRuleAmountString] = useState('');
  const [ruleDueDate, setRuleDueDate] = useState('');

  const addRecurringMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');
      if (!defaultWalletId || !defaultCategoryId) {
        throw new Error('Dompet atau kategori belum tersedia');
      }
      if (!/^\d+$/.test(ruleAmountString) || BigInt(ruleAmountString) <= 0n) {
        throw new Error('Nominal tagihan harus bilangan bulat positif');
      }

      const due = ruleDueDate || new Date().toISOString().slice(0, 10);
      const { data: createdRule, error: rErr } = await supabase
        .from('recurring_rules')
        .insert({
          user_id: session.user.id,
          name: ruleName.trim(),
          kind: 'expense',
          amount: ruleAmountString as unknown as number,
          wallet_id: defaultWalletId,
          category_id: defaultCategoryId,
          frequency: 'monthly',
          interval_count: 1,
          anchor_date: due,
          next_due_date: due,
          mode: 'remind_only',
          is_active: true,
        })
        .select('id')
        .single();
      if (rErr) throw rErr;

      const { error: oErr } = await supabase
        .from('recurring_occurrences')
        .insert({
          user_id: session.user.id,
          rule_id: createdRule.id,
          due_date: due,
          expected_amount: ruleAmountString as unknown as number,
          status: 'planned',
        });
      if (oErr) throw oErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setRuleName('');
      setRuleAmountString('');
    },
  });

  return (
    <Card>
      <CardHeader className="border-b border-zinc-100 pb-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-indigo-600" />
          <div>
            <CardTitle>
              Jadwal Tagihan Berulang (Kewajiban Mendatang — Komponen O)
            </CardTitle>
            <CardDescription>
              Tagihan berstatus `planned` otomatis dicadangkan dari Kas Bebas
              Safe-to-Spend.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ruleName.trim() && /^\d+$/.test(ruleAmountString)) {
              addRecurringMutation.mutate();
            }
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          <Input
            type="text"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder="Nama Tagihan (mis. Listrik / Wi-Fi)"
            required
          />
          <Input
            type="text"
            inputMode="numeric"
            value={ruleAmountString}
            onChange={(e) => setRuleAmountString(e.target.value)}
            placeholder="Nominal Tagihan (Rp)"
            required
            className="font-mono tabular-nums"
          />
          <Input
            type="date"
            value={ruleDueDate}
            onChange={(e) => setRuleDueDate(e.target.value)}
          />
          <Button
            type="submit"
            variant="default"
            disabled={addRecurringMutation.isPending}
          >
            <Plus className="h-4 w-4" />
            Jadwalkan Tagihan
          </Button>
        </form>

        <div className="mt-4 divide-y divide-zinc-100">
          {occurrences.map((occ) => {
            const rule = rules.find((r) => r.id === occ.rule_id);
            return (
              <div
                key={occ.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-zinc-900">
                    {rule?.name ?? 'Tagihan Rutin'}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                    <span>Jatuh tempo: {occ.due_date}</span>
                    <Badge
                      variant={occ.status === 'planned' ? 'warning' : 'success'}
                      className="uppercase"
                    >
                      {occ.status}
                    </Badge>
                  </div>
                </div>
                <span className="font-mono font-bold text-rose-600 tabular-nums">
                  {formatRupiah(parseRupiahBigInt(occ.expected_amount))}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
