import { Download, FileJson, Lock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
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
import {
  buildTransactionsCsvContent,
  downloadTextFile,
} from '@/shared/utils/csvExport';
import { parseRupiahBigInt } from '@/shared/utils/currency';

interface DataSecuritySectionProps {
  onStatusMessage: (msg: string) => void;
}

export function DataSecuritySection({
  onStatusMessage,
}: DataSecuritySectionProps) {
  const [pinCode, setPinCode] = useState(
    () => localStorage.getItem('sakuguard_local_pin') ?? '',
  );

  const handleExportCsv = async () => {
    const [txRes, entriesRes, walletsRes, catsRes] = await Promise.all([
      supabase
        .from('transactions')
        .select('id, kind, occurred_at, note')
        .is('deleted_at', null)
        .order('occurred_at', { ascending: false }),
      supabase
        .from('transaction_entries')
        .select('transaction_id, wallet_id, category_id, amount')
        .is('deleted_at', null),
      supabase.from('wallets').select('id, name'),
      supabase.from('categories').select('id, name'),
    ]);

    const walletMap = new Map(
      (walletsRes.data ?? []).map((w) => [w.id, w.name]),
    );
    const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c.name]));

    const rows = (txRes.data ?? []).map((tx) => {
      const txEntries = (entriesRes.data ?? []).filter(
        (e) => e.transaction_id === tx.id,
      );
      const total = txEntries.reduce(
        (acc, e) => acc + parseRupiahBigInt(e.amount),
        0n,
      );
      const firstEntry = txEntries[0];

      return {
        id: tx.id,
        occurredAt: tx.occurred_at,
        kind: tx.kind,
        walletName: firstEntry?.wallet_id
          ? (walletMap.get(firstEntry.wallet_id) ?? '-')
          : '-',
        categoryName: firstEntry?.category_id
          ? (catMap.get(firstEntry.category_id) ?? 'Non-Kategori')
          : 'Non-Kategori',
        amount: String(total),
        note: tx.note,
      };
    });

    const csv = buildTransactionsCsvContent(rows);
    downloadTextFile(
      `sakuguard-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;',
    );
    onStatusMessage(
      'Berkas CSV berhasil diunduh (dengan proteksi Formula Injection).',
    );
  };

  const handleExportJson = async () => {
    const [wallets, categories, transactions, entries, budgets, goals, debts] =
      await Promise.all([
        supabase.from('wallets').select('*').is('deleted_at', null),
        supabase.from('categories').select('*').is('deleted_at', null),
        supabase.from('transactions').select('*').is('deleted_at', null),
        supabase.from('transaction_entries').select('*').is('deleted_at', null),
        supabase.from('budgets').select('*').is('deleted_at', null),
        supabase.from('goals').select('*').is('deleted_at', null),
        supabase.from('debts').select('*').is('deleted_at', null),
      ]);

    const snapshot = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 'sakuguard-v3',
      wallets: wallets.data ?? [],
      categories: categories.data ?? [],
      transactions: transactions.data ?? [],
      transactionEntries: entries.data ?? [],
      budgets: budgets.data ?? [],
      goals: goals.data ?? [],
      debts: debts.data ?? [],
    };

    downloadTextFile(
      `sakuguard-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json;charset=utf-8;',
    );
    onStatusMessage('Snapshot cadangan penuh (JSON) berhasil diunduh.');
  };

  const handleSavePin = () => {
    if (pinCode.trim().length >= 4) {
      localStorage.setItem('sakuguard_local_pin', pinCode.trim());
      onStatusMessage('PIN App Lock lokal berhasil disimpan di browser.');
    } else {
      localStorage.removeItem('sakuguard_local_pin');
      onStatusMessage('PIN App Lock lokal dinonaktifkan.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Download className="h-5 w-5 text-indigo-600" />
            Cadangkan &amp; Ekspor Data (CSV &amp; JSON)
          </CardTitle>
          <CardDescription>
            Unduh riwayat buku besar dalam format CSV (dengan sanitasi karakter{' '}
            <code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>) atau
            snapshot JSON penuh.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Button type="button" variant="default" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Ekspor ke CSV
          </Button>
          <Button type="button" variant="outline" onClick={handleExportJson}>
            <FileJson className="h-4 w-4 text-emerald-600" />
            Cadangkan Snapshot JSON
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-5 w-5 text-amber-600" />
            App Lock Lokal (PIN Browser)
          </CardTitle>
          <CardDescription>
            PIN 4–6 digit untuk mengunci layar lokal tanpa menghapus sesi
            offline IndexedDB (`docs/06_Keamanan.md`).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="PIN 4-6 digit (kosongkan = nonaktif)"
              className="font-mono"
            />
            <Button
              type="button"
              variant="default"
              onClick={handleSavePin}
              className="shrink-0"
            >
              Simpan PIN
            </Button>
          </div>

          {pinCode.trim().length >= 4 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                window.dispatchEvent(new Event('sakuguard:lock-screen'))
              }
            >
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              Kunci Layar Sekarang
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
