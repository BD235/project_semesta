import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

export function GoalFormCard() {
  const queryClient = useQueryClient();
  const [goalName, setGoalName] = useState('');
  const [targetString, setTargetString] = useState('');
  const [deadline, setDeadline] = useState('');

  const addGoalMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');
      if (!/^\d+$/.test(targetString) || BigInt(targetString) <= 0n) {
        throw new Error('Target nominal harus bilangan bulat positif');
      }

      const { error: gErr } = await supabase.from('goals').insert({
        user_id: session.user.id,
        name: goalName.trim(),
        target_amount: targetString.trim() as unknown as number,
        deadline: deadline || null,
        status: 'active',
      });
      if (gErr) throw gErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      setGoalName('');
      setTargetString('');
      setDeadline('');
    },
  });

  return (
    <Card>
      <CardContent className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (goalName.trim() && /^\d+$/.test(targetString)) {
              addGoalMutation.mutate();
            }
          }}
        >
          <h2 className="text-sm font-bold text-zinc-900">
            Buat Target Tabungan Baru
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Input
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Nama Goal (mis. Beli Monitor / Dana Darurat)"
              required
            />
            <Input
              type="text"
              inputMode="numeric"
              value={targetString}
              onChange={(e) => setTargetString(e.target.value)}
              placeholder="Target Nominal (Rp)"
              required
              className="font-mono tabular-nums"
            />
            <Input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={addGoalMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              Buat Target
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
