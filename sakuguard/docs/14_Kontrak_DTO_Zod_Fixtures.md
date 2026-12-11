# 14 — Kontrak DTO Zod dan Test Fixtures

## Skema Zod TypeScript (`shared/contracts/mutations.ts`)

```typescript
import { z } from 'zod';

export const MoneyStringSchema = z
  .string()
  .regex(/^[0-9]+$/, 'Nominal uang harus berupa string angka bulat positif')
  .refine((val) => BigInt(val) > 0n, 'Nominal harus lebih besar dari 0');

export const PostTransactionSchema = z.object({
  operationId: z.string().uuid(),
  baseVersion: z.number().int().positive().default(1),
  walletId: z.string().uuid('Pilih dompet yang valid'),
  categoryId: z.string().uuid('Pilih kategori yang valid'),
  amountString: MoneyStringSchema,
  reportKind: z.enum(['income', 'expense']),
  occurredAt: z.string().datetime({ message: 'Format tanggal harus ISO-8601 UTC' }),
  note: z.string().max(1000).optional(),
});

export type PostTransactionInput = z.infer<typeof PostTransactionSchema>;

export const TransferWalletSchema = z.object({
  operationId: z.string().uuid(),
  sourceWalletId: z.string().uuid(),
  destinationWalletId: z.string().uuid(),
  amountString: MoneyStringSchema,
  feeString: z.string().regex(/^[0-9]+$/).default('0'),
  occurredAt: z.string().datetime(),
  note: z.string().max(1000).optional(),
}).refine(data => data.sourceWalletId !== data.destinationWalletId, {
  message: 'Dompet tujuan tidak boleh sama dengan dompet asal',
  path: ['destinationWalletId'],
});

export type TransferWalletInput = z.infer<typeof TransferWalletSchema>;
```

---

## Test Fixtures Bersama (JSON Fixtures Lintas Platform)

Berkas pengujian yang digunakan untuk memverifikasi kesamaan hasil perhitungan di Vitest (Web) dan JUnit (Android):

```json
{
  "test_cases": [
    {
      "name": "split_bill_odd_remainder",
      "total_amount": "100000",
      "member_count": 3,
      "expected_shares": ["33334", "33333", "33333"],
      "sum_check": "100000"
    },
    {
      "name": "safe_to_spend_basic",
      "liquid_wallets": "1000000",
      "goal_reserves": "200000",
      "upcoming_obligations": "300000",
      "remaining_budget": "450000",
      "days_left": 10,
      "expected_safe_to_spend": "45000"
    },
    {
      "name": "transfer_with_admin_fee",
      "source_initial_balance": "500000",
      "dest_initial_balance": "100000",
      "transfer_amount": "100000",
      "admin_fee": "2500",
      "expected_source_final": "397500",
      "expected_dest_final": "200000",
      "expected_report_expense": "2500"
    }
  ]
}
```
