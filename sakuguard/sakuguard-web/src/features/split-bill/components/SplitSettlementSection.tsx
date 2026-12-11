import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Handshake } from 'lucide-react';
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
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

interface SplitMemberRow {
  id: string;
  display_name: string;
  is_self: boolean;
}

interface SplitSettlementRow {
  id: string;
  from_member_id: string;
  to_member_id: string;
  amount: number | string;
  paid_at: string;
}

interface SplitSettlementSectionProps {
  groupId: string;
  members: SplitMemberRow[];
  settlements: SplitSettlementRow[];
  memberNetBalances: Map<string, bigint>;
}

export function SplitSettlementSection({
  groupId,
  members,
  settlements,
  memberNetBalances,
}: SplitSettlementSectionProps) {
  const queryClient = useQueryClient();
  const [fromMemberId, setFromMemberId] = useState(
    members.find((m) => !m.is_self)?.id ?? members[0]?.id ?? '',
  );
  const [toMemberId, setToMemberId] = useState(
    members.find((m) => m.is_self)?.id ?? members[0]?.id ?? '',
  );
  const [amountString, setAmountString] = useState('');

  const settleMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');
      if (fromMemberId === toMemberId) {
        throw new Error('Anggota pembayar dan penerima harus berbeda');
      }

      const { error: err } = await supabase.from('split_settlements').insert({
        user_id: session.user.id,
        group_id: groupId,
        from_member_id: fromMemberId,
        to_member_id: toMemberId,
        amount: amountString as unknown as number,
        paid_at: new Date().toISOString(),
      });
      if (err) throw err;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['split-group-detail', groupId],
      });
      setAmountString('');
    },
  });

  const memberNameMap = new Map(members.map((m) => [m.id, m.display_name]));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Handshake className="h-4 w-4 text-emerald-600" />
          Rekonsiliasi &amp; Pelunasan Patungan (split_settlements)
        </CardTitle>
        <CardDescription>
          Posisi bersih piutang/utang antar-anggota beserta pencatatan pelunasan
          talangan.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {members.map((m) => {
            const net = memberNetBalances.get(m.id) ?? 0n;
            return (
              <Badge
                key={m.id}
                variant={
                  net > 0n ? 'success' : net < 0n ? 'destructive' : 'default'
                }
                className="px-3 py-1 font-mono text-xs tabular-nums"
              >
                {m.display_name}: {net > 0n ? '+' : ''}
                {formatRupiah(net)}
              </Badge>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              fromMemberId &&
              toMemberId &&
              fromMemberId !== toMemberId &&
              /^\d+$/.test(amountString)
            ) {
              settleMutation.mutate();
            }
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-4"
        >
          <Select
            value={fromMemberId}
            onChange={(e) => setFromMemberId(e.target.value)}
            aria-label="Dari anggota"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                Dari: {m.display_name}
              </option>
            ))}
          </Select>

          <Select
            value={toMemberId}
            onChange={(e) => setToMemberId(e.target.value)}
            aria-label="Ke anggota"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                Ke: {m.display_name}
              </option>
            ))}
          </Select>

          <Input
            type="text"
            inputMode="numeric"
            value={amountString}
            onChange={(e) => setAmountString(e.target.value)}
            placeholder="Nominal Pelunasan (Rp)"
            className="font-mono tabular-nums"
          />

          <Button
            type="submit"
            variant="primary"
            disabled={settleMutation.isPending}
          >
            <CheckCircle2 className="h-4 w-4" />
            Catat Pelunasan
          </Button>
        </form>

        {settlements.length > 0 && (
          <div className="divide-y divide-zinc-100 border-t border-zinc-100 pt-2">
            {settlements.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between py-2 text-xs"
              >
                <span className="text-zinc-700">
                  <strong>{memberNameMap.get(st.from_member_id)}</strong>{' '}
                  melunasi ke{' '}
                  <strong>{memberNameMap.get(st.to_member_id)}</strong>
                </span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(parseRupiahBigInt(st.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
