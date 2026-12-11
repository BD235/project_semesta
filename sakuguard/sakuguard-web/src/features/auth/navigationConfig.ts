import {
  FolderOpen,
  HandCoins,
  LayoutDashboard,
  PieChart,
  ReceiptText,
  Settings,
  Target,
  Users,
  Wallet,
} from 'lucide-react';

export const NAVIGATION_SECTIONS = [
  {
    groupLabel: '1. Dashboard (Beranda)',
    items: [
      {
        to: '/dashboard' as const,
        label: 'Dashboard Finansial',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    groupLabel: '2. Transaksi & Dompet',
    items: [
      {
        to: '/transactions' as const,
        label: 'Tab Transaksi (Ledger)',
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
    ],
  },
  {
    groupLabel: '3. Anggaran & Tagihan',
    items: [
      {
        to: '/budgets' as const,
        label: 'Budget & Tagihan Rutin',
        icon: PieChart,
      },
    ],
  },
  {
    groupLabel: '4. Sosial & Rencana',
    items: [
      {
        to: '/split-bill' as const,
        label: 'Patungan (Split Bill)',
        icon: Users,
      },
      { to: '/debts' as const, label: 'Utang & Piutang', icon: HandCoins },
      {
        to: '/goals' as const,
        label: 'Target Tabungan (Goals)',
        icon: Target,
      },
      {
        to: '/settings' as const,
        label: 'Pengaturan & Keamanan',
        icon: Settings,
      },
    ],
  },
];

export const MOBILE_TABS = [
  { to: '/dashboard' as const, label: 'Beranda', icon: LayoutDashboard },
  { to: '/transactions' as const, label: 'Transaksi', icon: ReceiptText },
  { to: '/wallets' as const, label: 'Dompet', icon: Wallet },
  { to: '/budgets' as const, label: 'Anggaran', icon: PieChart },
  { to: '/split-bill' as const, label: 'Sosial', icon: Users },
];
