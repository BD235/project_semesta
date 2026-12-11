import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen, Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { LedgerSubNav } from '@/features/transactions/components/LedgerSubNav';
import { ErrorStateBanner, Skeleton } from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

export const Route = createFileRoute('/_authenticated/categories')({
  component: CategoriesPage,
});

function CategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [isEssential, setIsEssential] = useState(true);
  const [parentId, setParentId] = useState<string>('');

  const {
    data: categories = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: async () => {
      const { data: res, error: err } = await supabase
        .from('categories')
        .select('*')
        .is('deleted_at', null)
        .order('kind', { ascending: true })
        .order('sort_order', { ascending: true });
      if (err) throw err;
      return res ?? [];
    },
  });

  const addCategoryMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak ditemukan');

      const { error: insertErr } = await supabase.from('categories').insert({
        user_id: session.user.id,
        name: name.trim(),
        kind,
        is_essential: kind === 'expense' ? isEssential : false,
        parent_id: parentId || null,
        sort_order: categories.length + 1,
      });
      if (insertErr) throw insertErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setParentId('');
    },
  });

  const expenseCategories = categories.filter((c) => c.kind === 'expense');
  const incomeCategories = categories.filter((c) => c.kind === 'income');
  const parentCandidates = categories.filter(
    (c) => c.kind === kind && !c.parent_id,
  );

  return (
    <section className="space-y-6">
      <div>
        <LedgerSubNav />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
          Kategori Transaksi (2-Tingkat)
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Kelola kategori pemasukan dan pengeluaran beserta penanda kebutuhan
          pokok (`is_essential`) untuk kalkulasi Runway Darurat.
        </p>
      </div>

      <Card>
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim().length >= 2) {
                addCategoryMutation.mutate();
              }
            }}
          >
            <h2 className="text-sm font-bold text-zinc-900">
              Tambah Kategori / Subkategori Baru
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Kategori (mis. Kopi & Snack)"
                required
              />

              <Select
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as 'expense' | 'income');
                  setParentId('');
                }}
                aria-label="Jenis kategori"
              >
                <option value="expense">Pengeluaran (Expense)</option>
                <option value="income">Pemasukan (Income)</option>
              </Select>

              <Select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                aria-label="Induk kategori"
              >
                <option value="">-- Kategori Utama (Tanpa Induk) --</option>
                {parentCandidates.map((p) => (
                  <option key={p.id} value={p.id}>
                    Subkategori dari: {p.name}
                  </option>
                ))}
              </Select>

              <Button
                type="submit"
                variant="primary"
                disabled={addCategoryMutation.isPending}
              >
                <Plus className="h-4 w-4" />
                Tambah Kategori
              </Button>
            </div>

            {kind === 'expense' && (
              <label className="mt-3 inline-flex items-center gap-2 text-xs text-zinc-600">
                <input
                  type="checkbox"
                  checked={isEssential}
                  onChange={(e) => setIsEssential(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-zinc-300 text-emerald-600"
                />
                Tandai sebagai Kebutuhan Pokok / Esensial (`is_essential =
                true`)
              </label>
            )}
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <ErrorStateBanner
          message={
            error instanceof Error ? error.message : 'Gagal memuat kategori'
          }
          onRetry={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-rose-700 uppercase">
                Kategori Pengeluaran ({expenseCategories.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-zinc-100">
              {expenseCategories.map((cat) => {
                const parent = categories.find((p) => p.id === cat.parent_id);
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <FolderOpen className="h-4 w-4 text-rose-500" />
                      <div>
                        <span className="text-sm font-semibold text-zinc-900">
                          {cat.name}
                        </span>
                        {parent && (
                          <span className="ml-2 text-xs text-zinc-400">
                            (Induk: {parent.name})
                          </span>
                        )}
                      </div>
                    </div>
                    {cat.is_essential && (
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" />
                        Kebutuhan Pokok
                      </Badge>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-emerald-700 uppercase">
                Kategori Pemasukan ({incomeCategories.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-zinc-100">
              {incomeCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <FolderOpen className="h-4 w-4 text-emerald-600" />
                    <span className="text-sm font-semibold text-zinc-900">
                      {cat.name}
                    </span>
                  </div>
                  <Badge variant="outline">Income</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </section>
  );
}
