import { z } from 'zod';

/**
 * Validasi nominal uang dalam bentuk string bilangan bulat positif (Rupiah utuh).
 * Dilarang menggunakan tipe data float/number untuk menghindari galat presisi.
 */
export const MoneyStringSchema = z
  .string()
  .regex(/^[0-9]+$/, 'Nominal uang harus berupa string angka bulat positif')
  .refine((val) => BigInt(val) > 0n, 'Nominal harus lebih besar dari 0');

export const NonNegativeMoneyStringSchema = z
  .string()
  .regex(/^[0-9]+$/, 'Nominal uang harus berupa string angka bulat >= 0');

export const PostTransactionSchema = z.object({
  operationId: z.string().uuid(),
  baseVersion: z.number().int().positive().default(1),
  walletId: z.string().uuid('Pilih dompet yang valid'),
  categoryId: z.string().uuid('Pilih kategori yang valid'),
  amountString: MoneyStringSchema,
  reportKind: z.enum(['income', 'expense']),
  occurredAt: z
    .string()
    .datetime({ message: 'Format tanggal harus ISO-8601 UTC' }),
  note: z.string().max(1000, 'Catatan maksimal 1000 karakter').optional(),
});

export type PostTransactionInput = z.infer<typeof PostTransactionSchema>;

/**
 * Skema form input transaksi cepat pada UI (operationId & occurredAt dibuat saat submit).
 */
export const PostTransactionFormSchema = z.object({
  walletId: z.string().uuid('Pilih dompet yang valid'),
  categoryId: z.string().uuid('Pilih kategori yang valid'),
  amountString: MoneyStringSchema,
  reportKind: z.enum(['income', 'expense']),
  note: z.string().max(1000, 'Catatan maksimal 1000 karakter').optional(),
});

export type PostTransactionFormValues = z.infer<
  typeof PostTransactionFormSchema
>;

export const TransferWalletSchema = z
  .object({
    operationId: z.string().uuid(),
    sourceWalletId: z.string().uuid('Pilih dompet asal yang valid'),
    destinationWalletId: z.string().uuid('Pilih dompet tujuan yang valid'),
    amountString: MoneyStringSchema,
    feeString: NonNegativeMoneyStringSchema.default('0'),
    occurredAt: z.string().datetime(),
    note: z.string().max(1000).optional(),
  })
  .refine((data) => data.sourceWalletId !== data.destinationWalletId, {
    message: 'Dompet tujuan tidak boleh sama dengan dompet asal',
    path: ['destinationWalletId'],
  });

export type TransferWalletInput = z.infer<typeof TransferWalletSchema>;

export const TransferWalletFormSchema = z
  .object({
    sourceWalletId: z.string().uuid('Pilih dompet asal yang valid'),
    destinationWalletId: z.string().uuid('Pilih dompet tujuan yang valid'),
    amountString: MoneyStringSchema,
    feeString: NonNegativeMoneyStringSchema,
    feeCategoryId: z.string().optional(),
    note: z.string().max(1000, 'Catatan maksimal 1000 karakter').optional(),
  })
  .refine((data) => data.sourceWalletId !== data.destinationWalletId, {
    message: 'Dompet tujuan tidak boleh sama dengan dompet asal',
    path: ['destinationWalletId'],
  })
  .refine(
    (data) => {
      if (BigInt(data.feeString || '0') > 0n) {
        return Boolean(data.feeCategoryId && data.feeCategoryId.length > 0);
      }
      return true;
    },
    {
      message: 'Kategori biaya admin wajib dipilih jika biaya admin > Rp0',
      path: ['feeCategoryId'],
    },
  );

export type TransferWalletFormValues = z.infer<typeof TransferWalletFormSchema>;

export const CreateWalletFormSchema = z.object({
  name: z
    .string()
    .min(2, 'Nama dompet minimal 2 karakter')
    .max(60, 'Nama dompet terlalu panjang'),
  kind: z.enum(['cash', 'bank', 'ewallet', 'other']),
  includeInSpendable: z.boolean(),
  initialBalanceString: NonNegativeMoneyStringSchema,
});

export type CreateWalletFormValues = z.infer<typeof CreateWalletFormSchema>;

export const AllocateBudgetFormSchema = z.object({
  categoryId: z.string().uuid('Pilih kategori pengeluaran'),
  amountString: MoneyStringSchema,
  reason: z.enum(['initial', 'increase', 'decrease']),
});

export type AllocateBudgetFormValues = z.infer<typeof AllocateBudgetFormSchema>;

export const DebtFormSchema = z.object({
  direction: z.enum(['owed_to_me', 'i_owe']),
  counterpartyName: z
    .string()
    .min(2, 'Nama teman/pihak ketiga minimal 2 karakter')
    .max(80),
  principalAmountString: MoneyStringSchema,
  dueDate: z.string().optional(),
  note: z.string().max(500).optional(),
});

export type DebtFormValues = z.infer<typeof DebtFormSchema>;

export const DebtPaymentFormSchema = z.object({
  debtId: z.string().uuid('Pilih catatan utang/piutang'),
  walletId: z.string().uuid('Pilih dompet pembayaran'),
  principalAmountString: MoneyStringSchema,
  interestAmountString: NonNegativeMoneyStringSchema,
  interestCategoryId: z.string().optional(),
  note: z.string().max(500).optional(),
});

export type DebtPaymentFormValues = z.infer<typeof DebtPaymentFormSchema>;

export const GoalFormSchema = z.object({
  name: z.string().min(2, 'Nama target tabungan minimal 2 karakter').max(80),
  targetAmountString: MoneyStringSchema,
  deadline: z.string().optional(),
});

export type GoalFormValues = z.infer<typeof GoalFormSchema>;

export const GoalContributionFormSchema = z.object({
  goalId: z.string().uuid('Pilih target tabungan'),
  walletId: z.string().uuid('Pilih dompet tempat dana disimpan'),
  amountString: MoneyStringSchema,
  direction: z.enum(['deposit', 'withdraw']),
});

export type GoalContributionFormValues = z.infer<
  typeof GoalContributionFormSchema
>;
