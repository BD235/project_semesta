import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Save, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DataSecuritySection } from '@/features/settings/components/DataSecuritySection';
import { SocialSubNav } from '@/features/split-bill/components/SocialSubNav';
import { ErrorStateBanner, Skeleton } from '@/shared/components/Skeleton';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input, Label, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

export const Route = createFileRoute('/_authenticated/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState('');
  const [incomeDay, setIncomeDay] = useState(1);
  const [cycleType, setCycleType] = useState<'monthly' | 'weekly' | 'custom'>(
    'monthly',
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const {
    data: profile,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: res, error: err } = await supabase
        .from('profiles')
        .select('*')
        .single();
      if (err) throw err;
      return res;
    },
  });

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? '');
    setIncomeDay(profile.income_day ?? 1);
    setCycleType(
      (profile.cycle_type as 'monthly' | 'weekly' | 'custom') ?? 'monthly',
    );
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      if (!profile) return;
      const { error: uErr } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim(),
          income_day: incomeDay,
          cycle_type: cycleType,
        })
        .eq('id', profile.id);
      if (uErr) throw uErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      setStatusMessage('Preferensi profil & siklus berhasil disimpan.');
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error ? error.message : 'Gagal memuat pengaturan'
        }
      />
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <SocialSubNav />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
          Pengaturan, Siklus &amp; Keamanan
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Konfigurasi siklus uang saku/gaji, kunci PIN lokal, dan ekspor data
          buku besar ke CSV / JSON.
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {statusMessage}
        </div>
      )}

      <Card>
        <CardHeader className="border-b border-zinc-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Profil Pemilik Tunggal &amp; Siklus Keuangan
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfileMutation.mutate();
            }}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="displayName">Nama Tampilan</Label>
                <Input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="cycleType">Tipe Siklus Anggaran</Label>
                <Select
                  id="cycleType"
                  value={cycleType}
                  onChange={(e) =>
                    setCycleType(
                      e.target.value as 'monthly' | 'weekly' | 'custom',
                    )
                  }
                >
                  <option value="monthly">Bulanan (Monthly)</option>
                  <option value="weekly">Mingguan (Weekly)</option>
                  <option value="custom">Kustom (Custom)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="incomeDay">
                  Tanggal Terima Gaji / Kiriman (1–31)
                </Label>
                <Input
                  id="incomeDay"
                  type="number"
                  min={1}
                  max={31}
                  value={incomeDay}
                  onChange={(e) =>
                    setIncomeDay(
                      Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                    )
                  }
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                disabled={updateProfileMutation.isPending}
              >
                <Save className="h-4 w-4" />
                Simpan Preferensi
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <DataSecuritySection onStatusMessage={setStatusMessage} />
    </section>
  );
}
