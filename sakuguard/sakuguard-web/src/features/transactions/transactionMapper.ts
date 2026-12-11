import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export interface MappedTransactionItem {
  id: string;
  kind: string;
  occurredAt: string;
  note: string | null;
  walletLabel: string;
  categoryLabel: string;
  displayAmountBigInt: bigint;
  isPositiveCashflow: boolean;
  involvedWalletIds: string[];
  involvedCategoryIds: string[];
}

interface RawTxRow {
  id: string;
  kind: string;
  occurred_at: string;
  note: string | null;
}

interface RawEntryRow {
  id: string;
  transaction_id: string;
  wallet_id: string | null;
  category_id: string | null;
  amount: number | string;
  report_kind: string;
  report_amount: number | string;
}

interface RawNameRow {
  id: string;
  name: string;
}

export function mapLedgerTransactions(
  transactions: RawTxRow[],
  entries: RawEntryRow[],
  wallets: RawNameRow[],
  categories: RawNameRow[],
): MappedTransactionItem[] {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return transactions.map((tx) => {
    const txEntries = entries.filter((item) => item.transaction_id === tx.id);
    const involvedWalletIds = txEntries
      .map((e) => e.wallet_id)
      .filter((id): id is string => Boolean(id));
    const involvedCategoryIds = txEntries
      .map((e) => e.category_id)
      .filter((id): id is string => Boolean(id));

    if (tx.kind === 'transfer') {
      const outEntry = txEntries.find(
        (e) => parseRupiahBigInt(e.amount) < 0n && e.report_kind === 'none',
      );
      const inEntry = txEntries.find(
        (e) => parseRupiahBigInt(e.amount) > 0n && e.report_kind === 'none',
      );
      const feeEntry = txEntries.find((e) => e.report_kind === 'expense');
      const fromWallet = outEntry?.wallet_id
        ? (walletMap.get(outEntry.wallet_id) ?? 'Dompet Asal')
        : 'Dompet Asal';
      const toWallet = inEntry?.wallet_id
        ? (walletMap.get(inEntry.wallet_id) ?? 'Dompet Tujuan')
        : 'Dompet Tujuan';
      const transferAmt = inEntry ? parseRupiahBigInt(inEntry.amount) : 0n;
      const feeAmt = feeEntry ? parseRupiahBigInt(feeEntry.report_amount) : 0n;

      return {
        id: tx.id,
        kind: tx.kind,
        occurredAt: tx.occurred_at,
        note: tx.note,
        walletLabel: `${fromWallet} → ${toWallet}`,
        categoryLabel:
          feeAmt > 0n
            ? `Transfer (+Admin ${formatRupiah(feeAmt)})`
            : 'Transfer Antar-Dompet',
        displayAmountBigInt: transferAmt,
        isPositiveCashflow: false,
        involvedWalletIds,
        involvedCategoryIds,
      };
    }

    const firstWalletId = involvedWalletIds[0];
    const totalCashDelta = txEntries.reduce(
      (acc, e) => acc + parseRupiahBigInt(e.amount),
      0n,
    );
    const absCash = totalCashDelta < 0n ? -totalCashDelta : totalCashDelta;
    const categoryEntry = txEntries.find((e) => e.category_id !== null);
    const catName = categoryEntry?.category_id
      ? (categoryMap.get(categoryEntry.category_id) ?? 'Kategori')
      : tx.kind === 'opening_balance'
        ? 'Saldo Awal Dompet'
        : tx.kind === 'repayment'
          ? 'Cicilan Utang/Piutang'
          : 'Mutasi Buku Besar';

    return {
      id: tx.id,
      kind: tx.kind,
      occurredAt: tx.occurred_at,
      note: tx.note,
      walletLabel: firstWalletId
        ? (walletMap.get(firstWalletId) ?? 'Dompet')
        : '-',
      categoryLabel: catName,
      displayAmountBigInt: absCash,
      isPositiveCashflow: totalCashDelta >= 0n,
      involvedWalletIds,
      involvedCategoryIds,
    };
  });
}
