import { Link } from '@tanstack/react-router';
import { FolderOpen, ReceiptText, Wallet } from 'lucide-react';

const LEDGER_TABS = [
  {
    to: '/transactions' as const,
    label: 'Tab Transaksi (Buku Besar)',
    icon: ReceiptText,
  },
  {
    to: '/wallets' as const,
    label: 'Tab Dompet & Transfer',
    icon: Wallet,
  },
  {
    to: '/categories' as const,
    label: 'Kategori 2-Tingkat',
    icon: FolderOpen,
  },
];

/**
 * Navigasi Tab untuk pilar ke-2: Transaksi & Dompet (docs/07_Alur_Pengguna.md).
 */
export function LedgerSubNav() {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-1">
      {LEDGER_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            activeProps={{
              className:
                'bg-white text-zinc-950 font-semibold shadow-2xs border-zinc-200/60',
            }}
            inactiveProps={{
              className: 'text-zinc-600 hover:text-zinc-950 border-transparent',
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all"
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
