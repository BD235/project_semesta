import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Receipt } from 'lucide-react';
import { SplitExpenseFormCard } from '@/features/split-bill/components/SplitExpenseFormCard';
import { SplitGroupMembersCard } from '@/features/split-bill/components/SplitGroupMembersCard';
import { SplitSettlementSection } from '@/features/split-bill/components/SplitSettlementSection';
import { ErrorStateBanner, Skeleton } from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent } from '@/shared/components/ui/card';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/split-bill/$groupId')({
  component: SplitBillDetailPage,
});

function SplitBillDetailPage() {
  const { groupId } = Route.useParams();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['split-group-detail', groupId],
    queryFn: async () => {
      const [
        grpRes,
        membersRes,
        expensesRes,
        sharesRes,
        settlementsRes,
        walletsRes,
        catsRes,
      ] = await Promise.all([
        supabase.from('split_groups').select('*').eq('id', groupId).single(),
        supabase
          .from('split_members')
          .select('*')
          .eq('group_id', groupId)
          .is('deleted_at', null)
          .order('created_at', { ascending: true }),
        supabase
          .from('split_expenses')
          .select('*')
          .eq('group_id', groupId)
          .is('deleted_at', null)
          .order('occurred_at', { ascending: false }),
        supabase.from('split_shares').select('*').is('deleted_at', null),
        supabase
          .from('split_settlements')
          .select('*')
          .eq('group_id', groupId)
          .is('deleted_at', null)
          .order('paid_at', { ascending: false }),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
        supabase
          .from('categories')
          .select('id, name')
          .eq('kind', 'expense')
          .is('deleted_at', null),
      ]);

      if (grpRes.error) throw grpRes.error;
      if (membersRes.error) throw membersRes.error;

      return {
        group: grpRes.data,
        members: membersRes.data ?? [],
        expenses: expensesRes.data ?? [],
        shares: sharesRes.data ?? [],
        settlements: settlementsRes.data ?? [],
        wallets: walletsRes.data ?? [],
        categories: catsRes.data ?? [],
      };
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error || !data) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error ? error.message : 'Grup tidak ditemukan'
        }
        onRetry={() => refetch()}
      />
    );
  }

  // Hitung net balance per anggota (piutang atas talangan dikurangi pelunasan)
  const netBalances = new Map<string, bigint>();
  const selfMember = data.members.find((m) => m.is_self);
  for (const exp of data.expenses) {
    const expShares = data.shares.filter((s) => s.split_expense_id === exp.id);
    for (const sh of expShares) {
      const due = parseRupiahBigInt(sh.amount_due);
      if (sh.member_id !== selfMember?.id) {
        netBalances.set(
          sh.member_id,
          (netBalances.get(sh.member_id) ?? 0n) - due,
        );
        if (selfMember) {
          netBalances.set(
            selfMember.id,
            (netBalances.get(selfMember.id) ?? 0n) + due,
          );
        }
      }
    }
  }
  for (const st of data.settlements) {
    const amt = parseRupiahBigInt(st.amount);
    netBalances.set(
      st.from_member_id,
      (netBalances.get(st.from_member_id) ?? 0n) + amt,
    );
    netBalances.set(
      st.to_member_id,
      (netBalances.get(st.to_member_id) ?? 0n) - amt,
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/split-bill"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Grup Patungan
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-zinc-900">
          {data.group.name}
        </h1>
        <p className="text-sm text-zinc-600">{data.group.description}</p>
      </div>

      <SplitGroupMembersCard groupId={groupId} members={data.members} />

      <SplitExpenseFormCard
        groupId={groupId}
        members={data.members}
        wallets={data.wallets}
        categories={data.categories}
      />

      <SplitSettlementSection
        groupId={groupId}
        members={data.members}
        settlements={data.settlements}
        memberNetBalances={netBalances}
      />

      <div className="space-y-3">
        {data.expenses.map((exp) => {
          const expShares = data.shares.filter(
            (s) => s.split_expense_id === exp.id,
          );
          return (
            <Card key={exp.id}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-zinc-900">
                      {exp.title}
                    </h3>
                    <Badge variant="outline" className="uppercase">
                      {exp.split_method}
                    </Badge>
                  </div>
                  <span className="font-mono text-base font-extrabold text-zinc-900 tabular-nums">
                    Total: {formatRupiah(parseRupiahBigInt(exp.total_amount))}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {expShares.map((sh) => {
                    const member = data.members.find(
                      (m) => m.id === sh.member_id,
                    );
                    return (
                      <Badge
                        key={sh.id}
                        variant="default"
                        className="font-mono text-xs tabular-nums"
                      >
                        {member?.display_name ?? 'Anggota'}:{' '}
                        {formatRupiah(parseRupiahBigInt(sh.amount_due))}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
