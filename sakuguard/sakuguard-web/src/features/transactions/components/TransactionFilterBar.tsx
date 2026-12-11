import { Calendar, Filter, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';

export interface TransactionFiltersState {
  searchQuery: string;
  kindFilter: string;
  walletFilter: string;
  categoryFilter: string;
  dateFrom: string;
  dateTo: string;
}

interface NamedItem {
  id: string;
  name: string;
}

interface TransactionFilterBarProps {
  filters: TransactionFiltersState;
  wallets: NamedItem[];
  categories: NamedItem[];
  onChange: (next: TransactionFiltersState) => void;
  onReset: () => void;
}

/**
 * Bilah Filter Buku Besar Transaksi sesuai docs/07_Alur_Pengguna.md:
 * "Tab Transaksi: Riwayat transaksi lengkap dengan filter tanggal, kategori, dan dompet."
 */
export function TransactionFilterBar({
  filters,
  wallets,
  categories,
  onChange,
  onReset,
}: TransactionFilterBarProps) {
  const updateField = <K extends keyof TransactionFiltersState>(
    key: K,
    val: TransactionFiltersState[K],
  ) => {
    onChange({ ...filters, [key]: val });
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <Input
            value={filters.searchQuery}
            onChange={(e) => updateField('searchQuery', e.target.value)}
            placeholder="Cari catatan, kategori, dompet..."
            className="pl-9"
          />
        </div>

        <Select
          value={filters.walletFilter}
          onChange={(e) => updateField('walletFilter', e.target.value)}
          aria-label="Filter dompet"
        >
          <option value="all">Semua Dompet</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              Dompet: {w.name}
            </option>
          ))}
        </Select>

        <Select
          value={filters.categoryFilter}
          onChange={(e) => updateField('categoryFilter', e.target.value)}
          aria-label="Filter kategori"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              Kategori: {c.name}
            </option>
          ))}
        </Select>

        <Select
          value={filters.kindFilter}
          onChange={(e) => updateField('kindFilter', e.target.value)}
          aria-label="Filter jenis transaksi"
        >
          <option value="all">Semua Jenis</option>
          <option value="expense">Pengeluaran (Expense)</option>
          <option value="income">Pemasukan (Income)</option>
          <option value="transfer">Transfer Dompet</option>
          <option value="opening_balance">Saldo Awal</option>
          <option value="split_payment">Patungan (Split Bill)</option>
          <option value="repayment">Cicilan Utang/Piutang</option>
        </Select>

        <Button variant="outline" onClick={onReset} className="w-full">
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Filter
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-3 text-xs text-zinc-600">
        <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700">
          <Calendar className="h-3.5 w-3.5 text-emerald-600" />
          Filter Rentang Tanggal:
        </span>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
            aria-label="Dari tanggal"
            className="h-8 w-38"
          />
          <span className="text-zinc-400">s/d</span>
          <Input
            type="date"
            value={filters.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
            aria-label="Sampai tanggal"
            className="h-8 w-38"
          />
        </div>
        <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-zinc-400">
          <Filter className="h-3 w-3" />
          Filter aktif otomatis menyaring buku besar
        </span>
      </div>
    </Card>
  );
}
