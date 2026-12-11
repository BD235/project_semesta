import { Link, useRouterState } from '@tanstack/react-router';
import { HandCoins, Settings, Target, Users } from 'lucide-react';

export function SocialSubNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const items = [
    { to: '/split-bill', label: 'Patungan (Split Bill)', icon: Users },
    { to: '/debts', label: 'Utang & Piutang', icon: HandCoins },
    { to: '/goals', label: 'Target Tabungan (Goals)', icon: Target },
    { to: '/settings', label: 'Pengaturan & Keamanan', icon: Settings },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
