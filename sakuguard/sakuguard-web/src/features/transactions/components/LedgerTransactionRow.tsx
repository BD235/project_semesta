import { Link } from '@tanstack/react-router';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  CloudCheck,
  Eye,
  Trash2,
} from 'lucide-react';
import type { MappedTransactionItem } from '@/features/transactions/transactionMapper';
import { TableCell, TableRow } from '@/shared/components/ui/table';
import { formatRupiah } from '@/shared/utils/currency';

interface LedgerTransactionRowProps {
  tx: MappedTransactionItem;
  hideAmounts?: boolean;
  showSyncIcon?: boolean;
  isVoidPending?: boolean;
  onVoid: (transactionId: string) => void;
}

export function LedgerTransactionRow({
  tx,
  hideAmounts = false,
  showSyncIcon = false,
  isVoidPending = false,
  onVoid,
}: LedgerTransactionRowProps) {
  const isTransfer = tx.kind === 'transfer';

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap text-xs text-zinc-500">
        <div className="flex items-center gap-1.5">
          {showSyncIcon && (
            <span title="Tersinkronisasi di Cloud Ledger">
              <CloudCheck className="h-3.5 w-3.5 text-emerald-500" />
            </span>
          )}
          {new Date(tx.occurredAt).toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              isTransfer
                ? 'bg-indigo-50 text-indigo-600'
                : tx.isPositiveCashflow
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
            }`}
          >
            {isTransfer ? (
              <ArrowRightLeft className="h-3.5 w-3.5" />
            ) : tx.isPositiveCashflow ? (
              <ArrowDownLeft className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
          </span>
          <div>
            <p className="text-xs font-semibold text-zinc-900">
              {tx.categoryLabel}
            </p>
            {tx.note && <p className="text-xs text-zinc-500">{tx.note}</p>}
          </div>
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap text-xs font-medium text-zinc-600">
        {tx.walletLabel}
      </TableCell>
      <TableCell
        className={`whitespace-nowrap text-right font-mono text-xs font-bold tabular-nums ${
          isTransfer
            ? 'text-indigo-600'
            : tx.isPositiveCashflow
              ? 'text-emerald-600'
              : 'text-rose-600'
        }`}
      >
        {hideAmounts
          ? 'Rp •••••••'
          : `${isTransfer ? '⇄ ' : tx.isPositiveCashflow ? '+' : '-'}${formatRupiah(tx.displayAmountBigInt)}`}
      </TableCell>
      <TableCell className="whitespace-nowrap text-right">
        <div className="inline-flex items-center gap-1.5">
          <Link
            to="/transactions/$transactionId"
            params={{ transactionId: tx.id }}
            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:bg-zinc-100"
            title="Lihat detail jurnal"
          >
            <Eye className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => onVoid(tx.id)}
            disabled={isVoidPending}
            className="cursor-pointer rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
            title="Batalkan (Void) transaksi ini"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </TableCell>
    </TableRow>
  );
}
