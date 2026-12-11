import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

export function DebtFormCard() {
  const queryClient = useQueryClient();
  const [direction, setDirection] = useState<'owed_to_me' | 'i_owe'>(
    'owed_to_me',
  );
  const [counterpartyName, setCounterpartyName] = useState('');
  const [principalString, setPrincipalString] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  const addDebtMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');
      if (!/^\d+$/.test(principalString) || BigInt(principalString) <= 0n) {
        throw new Error('Nominal pokok harus bilangan bulat positif');
      }

      const { error: dErr } = await supabase.from('debts').insert({
        user_id: session.user.id,
        direction,
        counterparty_name: counterpartyName.trim(),
        principal_amount: principalString.trim() as unknown as number,
        due_date: dueDate || null,
        note: note.trim() || null,
      });
      if (dErr) throw dErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['debts'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setCounterpartyName('');
      setPrincipalString('');
      setDueDate('');
      setNote('');
    },
  });

  return (
    <Card>
      <CardContent className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (counterpartyName.trim() && /^\d+$/.test(principalString)) {
              addDebtMutation.mutate();
            }
          }}
        >
          <h2 className="text-sm font-bold text-zinc-900">
            Catat Utang / Piutang Baru
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5">
            <Select
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as 'owed_to_me' | 'i_owe')
              }
              aria-label="Arah utang atau piutang"
            >
              <option value="owed_to_me">
                Piutang (Teman Berutang ke Saya)
              </option>
              <option value="i_owe">Utang (Saya Berutang ke Teman)</option>
            </Select>

            <Input
              type="text"
              value={counterpartyName}
              onChange={(e) => setCounterpartyName(e.target.value)}
              placeholder="Nama Teman / Pihak Ketiga"
              required
            />

            <Input
              type="text"
              inputMode="numeric"
              value={principalString}
              onChange={(e) => setPrincipalString(e.target.value)}
              placeholder="Nominal Pokok (Rp)"
              required
              className="font-mono tabular-nums"
            />

            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Jatuh tempo"
            />

            <Input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan (opsional)"
            />
          </div>
          <div className="mt-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={addDebtMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              Simpan Catatan
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
