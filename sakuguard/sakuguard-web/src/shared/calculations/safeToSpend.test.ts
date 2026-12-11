import { describe, expect, it } from 'vitest';
import fixtures from '../contracts/fixtures.json';
import { sanitizeCsvCell } from '../utils/csvExport';
import {
  calculateEmergencyRunway,
  calculateSafeToSpend,
  evaluateBudgetStatus,
  evaluateSafeToSpendSummary,
  simulateWalletTransfer,
  splitBillEqual,
  splitBillProportional,
} from './safeToSpend';

describe('safeToSpend & financial calculations (Pure BigInt + Official Fixtures)', () => {
  it('memenuhi seluruh skenario resmi di docs/14_Kontrak_DTO_Zod_Fixtures.md', () => {
    const splitCase = fixtures.test_cases.find(
      (c) => c.name === 'split_bill_odd_remainder',
    );
    expect(splitCase).toBeDefined();
    if (splitCase?.total_amount && splitCase.member_count) {
      const shares = splitBillEqual(
        BigInt(splitCase.total_amount),
        splitCase.member_count,
      );
      expect(shares.map((s) => s.toString())).toEqual(
        splitCase.expected_shares,
      );
      const sum = shares.reduce((acc, item) => acc + item, 0n);
      expect(sum.toString()).toBe(splitCase.sum_check);
    }

    const safeToSpendCase = fixtures.test_cases.find(
      (c) => c.name === 'safe_to_spend_basic',
    );
    expect(safeToSpendCase).toBeDefined();
    if (safeToSpendCase?.liquid_wallets) {
      const result = calculateSafeToSpend({
        liquidWallets: BigInt(safeToSpendCase.liquid_wallets),
        goalReserves: BigInt(safeToSpendCase.goal_reserves),
        upcomingObligations: BigInt(safeToSpendCase.upcoming_obligations),
        budgetRemaining: BigInt(safeToSpendCase.remaining_budget),
        daysRemaining: safeToSpendCase.days_left,
        hasActiveBudget: true,
      });
      expect(result.toString()).toBe(safeToSpendCase.expected_safe_to_spend);
    }

    const transferCase = fixtures.test_cases.find(
      (c) => c.name === 'transfer_with_admin_fee',
    );
    expect(transferCase).toBeDefined();
    if (transferCase?.source_initial_balance) {
      const sim = simulateWalletTransfer({
        sourceInitialBalance: BigInt(transferCase.source_initial_balance),
        destInitialBalance: BigInt(transferCase.dest_initial_balance),
        transferAmount: BigInt(transferCase.transfer_amount),
        adminFee: BigInt(transferCase.admin_fee),
      });
      expect(sim.sourceFinalBalance.toString()).toBe(
        transferCase.expected_source_final,
      );
      expect(sim.destFinalBalance.toString()).toBe(
        transferCase.expected_dest_final,
      );
      expect(sim.reportExpense.toString()).toBe(
        transferCase.expected_report_expense,
      );
    }
  });

  it('mengembalikan 0n dan status critical saat terjadi defisit kas (C < 0)', () => {
    const summary = evaluateSafeToSpendSummary({
      liquidWallets: 250_000n,
      goalReserves: 150_000n,
      upcomingObligations: 200_000n,
      budgetRemaining: 300_000n,
      daysRemaining: 12,
      hasActiveBudget: true,
    });

    expect(summary.freeCash).toBe(-100_000n);
    expect(summary.dailyAllowance).toBe(0n);
    expect(summary.status).toBe('critical');
  });

  it('menghitung pembulatan ke bawah (floor) pada hari terakhir siklus (D = 1) dan mengembalikan 0n saat D <= 0', () => {
    const lastDayAllowance = calculateSafeToSpend({
      liquidWallets: 150_000n,
      goalReserves: 0n,
      upcomingObligations: 50_000n,
      budgetRemaining: 120_000n,
      daysRemaining: 1,
      hasActiveBudget: true,
    });

    expect(lastDayAllowance).toBe(100_000n);

    const expiredPeriodAllowance = calculateSafeToSpend({
      liquidWallets: 500_000n,
      goalReserves: 0n,
      upcomingObligations: 0n,
      budgetRemaining: 500_000n,
      daysRemaining: 0,
      hasActiveBudget: true,
    });

    expect(expiredPeriodAllowance).toBe(0n);
  });

  it('menghitung floor division menggunakan kas bebas C saat tidak ada budget aktif', () => {
    const allowance = calculateSafeToSpend({
      liquidWallets: 100_000n,
      goalReserves: 0n,
      upcomingObligations: 0n,
      budgetRemaining: 0n,
      daysRemaining: 3n,
      hasActiveBudget: false,
    });

    expect(allowance).toBe(33_333n);
  });

  it('membagi bon berdasarkan bobot/persentase (splitBillProportional) tanpa selisih 1 Rupiah', () => {
    const shares = splitBillProportional(100_000n, [50n, 30n, 20n]);
    expect(shares).toEqual([50_000n, 30_000n, 20_000n]);

    const oddWeighted = splitBillProportional(100_000n, [1n, 1n, 1n]);
    expect(oddWeighted).toEqual([33_334n, 33_333n, 33_333n]);
    expect(oddWeighted.reduce((a, b) => a + b, 0n)).toBe(100_000n);
  });

  it('mengevaluasi 4 tingkat status kesehatan anggaran (safe, warning, critical, overspent)', () => {
    expect(evaluateBudgetStatus(500_000n, 1_000_000n).status).toBe('safe');
    expect(evaluateBudgetStatus(750_000n, 1_000_000n).status).toBe('warning');
    expect(evaluateBudgetStatus(900_000n, 1_000_000n).status).toBe('critical');
    expect(evaluateBudgetStatus(1_000_000n, 1_000_000n).status).toBe(
      'overspent',
    );
  });

  it('menghitung estimasi runway hari bertahan untuk Mode Darurat', () => {
    expect(calculateEmergencyRunway(1_500_000n, 75_000n)).toBe(20n);
    expect(calculateEmergencyRunway(0n, 75_000n)).toBe(0n);
  });

  it('melindungi ekspor CSV dari Formula Injection (=, +, -, @)', () => {
    expect(sanitizeCsvCell('=SUM(A1:A10)')).toBe('"\'=SUM(A1:A10)"');
    expect(sanitizeCsvCell('+cmd|"/c calc"!A0')).toBe(
      '"\'+cmd|""/c calc""!A0"',
    );
    expect(sanitizeCsvCell('-25000')).toBe('"\'-25000"');
    expect(sanitizeCsvCell('@attacker')).toBe('"\'@attacker"');
    expect(sanitizeCsvCell('Nasi Padang Siang')).toBe('"Nasi Padang Siang"');
  });
});
