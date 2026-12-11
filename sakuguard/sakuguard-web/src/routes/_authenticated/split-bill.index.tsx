import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, Calculator, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { SocialSubNav } from '@/features/split-bill/components/SocialSubNav';
import { splitBillEqual } from '@/shared/calculations/safeToSpend';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Label } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/split-bill/')({
  component: SplitBillIndexPage,
});

function SplitBillIndexPage() {
  const queryClient = useQueryClient();
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [calcTotal, setCalcTotal] = useState('100000');
  const [calcMembers, setCalcMembers] = useState(3);

  const {
    data: groups = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['split-groups'],
    queryFn: async () => {
      const { data: res, error: err } = await supabase
        .from('split_groups')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (err) throw err;
      return res ?? [];
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');

      const { data: grp, error: gErr } = await supabase
        .from('split_groups')
        .insert({
          user_id: session.user.id,
          name: groupName.trim(),
          description: groupDesc.trim() || null,
        })
        .select('id')
        .single();
      if (gErr) throw gErr;

      // Wajib memiliki tepat satu anggota bertanda is_self = true (docs/02_Database.md)
      const { error: mErr } = await supabase.from('split_members').insert({
        user_id: session.user.id,
        group_id: grp.id,
        display_name: 'Saya (Owner)',
        is_self: true,
      });
      if (mErr) throw mErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['split-groups'] });
      setGroupName('');
      setGroupDesc('');
    },
  });

  const parsedCalcTotal = parseRupiahBigInt(calcTotal);
  const equalShares = splitBillEqual(
    parsedCalcTotal > 0n ? parsedCalcTotal : 0n,
    calcMembers,
  );

  return (
    <section className="space-y-6">
      <div>
        <SocialSubNav />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
          Patungan Pribadi (Split Bill)
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Pisahkan porsi makan/belanja pribadimu (beban) dari talangan teman
          (piutang) tanpa selisih 1 Rupiah pun.
        </p>
      </div>

      <Card className="border-indigo-200 bg-indigo-50/40">
        <CardContent className="p-5">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-600" />
            <h2 className="text-sm font-bold text-zinc-900">
              Kalkulator Cepat Pembagian Bon (Algoritma Remainder Rp1)
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="calcTotal">Total Nominal Bon (Rp)</Label>
              <Input
                id="calcTotal"
                type="text"
                inputMode="numeric"
                value={calcTotal}
                onChange={(e) => setCalcTotal(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>

            <div>
              <Label htmlFor="calcMembers">Jumlah Orang</Label>
              <Input
                id="calcMembers"
                type="number"
                min={1}
                max={20}
                value={calcMembers}
                onChange={(e) =>
                  setCalcMembers(Math.max(1, Number(e.target.value) || 1))
                }
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {equalShares.map((share, idx) => (
              <Badge
                // biome-ignore lint/suspicious/noArrayIndexKey: urutan kursi patungan deterministik
                key={idx}
                variant="outline"
                className="bg-white px-3 py-1.5 font-mono text-xs font-semibold text-indigo-900 tabular-nums"
              >
                Orang #{idx + 1}: {formatRupiah(share)}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (groupName.trim().length >= 2) {
                createGroupMutation.mutate();
              }
            }}
          >
            <h2 className="text-sm font-bold text-zinc-900">
              Buat Grup Patungan Baru
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Nama Grup (mis. Makan Malam Tim)"
                required
              />
              <Input
                type="text"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="Deskripsi singkat (opsional)"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={createGroupMutation.isPending}
              >
                <Plus className="h-4 w-4" />
                Buat Grup Patungan
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-36 w-full" />
      ) : error ? (
        <ErrorStateBanner
          message={
            error instanceof Error
              ? error.message
              : 'Gagal memuat grup patungan'
          }
          onRetry={() => refetch()}
        />
      ) : groups.length === 0 ? (
        <EmptyStateCard
          title="Belum Ada Grup Patungan"
          description="Buat grup patungan baru di atas untuk mencatat pembagian bon makan atau perjalanan bersama teman."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {groups.map((grp) => (
            <Link
              key={grp.id}
              to="/split-bill/$groupId"
              params={{ groupId: grp.id }}
              className="group flex items-center justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-emerald-400"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 group-hover:text-emerald-700">
                    {grp.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {grp.description || 'Kelola anggota & bon patungan'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
