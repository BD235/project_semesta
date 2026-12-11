export interface SafeToSpendInput {
  liquidWallets: bigint;
  goalReserves: bigint;
  upcomingObligations: bigint;
  budgetRemaining: bigint;
  daysRemaining: number | bigint;
  hasActiveBudget: boolean;
}

export interface SafeToSpendResult {
  dailyAllowance: bigint;
  freeCash: bigint;
  effectivePool: bigint;
  status: 'safe' | 'critical';
}

export type BudgetHealthStatus = 'safe' | 'warning' | 'critical' | 'overspent';

export interface BudgetEvaluationResult {
  allocated: bigint;
  spent: bigint;
  remaining: bigint;
  usagePercent: number;
  status: BudgetHealthStatus;
}

export interface TransferSimulationInput {
  sourceInitialBalance: bigint;
  destInitialBalance: bigint;
  transferAmount: bigint;
  adminFee: bigint;
}

export interface TransferSimulationResult {
  sourceFinalBalance: bigint;
  destFinalBalance: bigint;
  reportExpense: bigint;
}

function maxBigInt(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

function minBigInt(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}

/**
 * Menghitung nominal Safe-to-Spend harian secara deterministik murni menggunakan BigInt.
 * Formula mengacu pada docs/03_Fitur_Perhitungan.md:
 *   C = L - G - O
 *   Jika C < 0n atau D <= 0n, maka Safe-to-Spend = 0n.
 *   Jika menggunakan sistem Budget: floor(max(0n, min(C, B)) / D)
 *   Jika tanpa sistem Budget: floor(max(0n, C) / D)
 */
export function calculateSafeToSpend(input: SafeToSpendInput): bigint {
  const days =
    typeof input.daysRemaining === 'bigint'
      ? input.daysRemaining
      : BigInt(Math.trunc(input.daysRemaining));

  if (days <= 0n) {
    return 0n;
  }

  const freeCash =
    input.liquidWallets - input.goalReserves - input.upcomingObligations;

  if (freeCash <= 0n) {
    return 0n;
  }

  const effectivePool = input.hasActiveBudget
    ? maxBigInt(0n, minBigInt(freeCash, input.budgetRemaining))
    : maxBigInt(0n, freeCash);

  return effectivePool / days;
}

/**
 * Mengembalikan detail kalkulasi Safe-to-Spend beserta indikator statusnya
 * untuk ditampilkan pada kartu ringkasan Dashboard.
 */
export function evaluateSafeToSpendSummary(
  input: SafeToSpendInput,
): SafeToSpendResult {
  const freeCash =
    input.liquidWallets - input.goalReserves - input.upcomingObligations;
  const dailyAllowance = calculateSafeToSpend(input);
  const clampedFreeCash = maxBigInt(0n, freeCash);
  const effectivePool = input.hasActiveBudget
    ? maxBigInt(0n, minBigInt(clampedFreeCash, input.budgetRemaining))
    : clampedFreeCash;

  return {
    dailyAllowance,
    freeCash,
    effectivePool,
    status: dailyAllowance > 0n && freeCash > 0n ? 'safe' : 'critical',
  };
}

/**
 * Mengevaluasi status kesehatan anggaran (Budget) per kategori murni dengan BigInt
 * sesuai docs/03_Fitur_Perhitungan.md Bagian 2:
 * - E / A < 0.75         -> 'safe' (Hijau)
 * - 0.75 <= E / A < 0.90 -> 'warning' (Kuning)
 * - 0.90 <= E / A < 1.00 -> 'critical' (Oranye)
 * - E / A >= 1.00        -> 'overspent' (Merah)
 */
export function evaluateBudgetStatus(
  spent: bigint,
  allocated: bigint,
): BudgetEvaluationResult {
  const safeSpent = maxBigInt(0n, spent);
  const remaining = allocated - safeSpent;

  if (allocated <= 0n) {
    return {
      allocated,
      spent: safeSpent,
      remaining,
      usagePercent: safeSpent > 0n ? 100 : 0,
      status: safeSpent > 0n ? 'overspent' : 'safe',
    };
  }

  const scaledHundred = safeSpent * 100n;
  const usagePercent = Number(scaledHundred / allocated);

  let status: BudgetHealthStatus = 'safe';
  if (scaledHundred >= allocated * 100n) {
    status = 'overspent';
  } else if (scaledHundred >= allocated * 90n) {
    status = 'critical';
  } else if (scaledHundred >= allocated * 75n) {
    status = 'warning';
  }

  return {
    allocated,
    spent: safeSpent,
    remaining,
    usagePercent,
    status,
  };
}

/**
 * Menghitung Runway (Hari Bertahan) untuk Mode Darurat murni BigInt
 * sesuai docs/03_Fitur_Perhitungan.md Bagian 5:
 *   Runway = floor(L / E_esensial)
 */
export function calculateEmergencyRunway(
  liquidWallets: bigint,
  essentialDailyAverage: bigint,
): bigint {
  if (liquidWallets <= 0n || essentialDailyAverage <= 0n) {
    return 0n;
  }

  return liquidWallets / essentialDailyAverage;
}

/**
 * Algoritma pembagian patungan rata (Split Bill Equal Rounding) murni BigInt
 * sesuai docs/03_Fitur_Perhitungan.md & docs/14_Kontrak_DTO_Zod_Fixtures.md.
 */
export function splitBillEqual(
  totalAmount: bigint,
  memberCount: number | bigint,
): bigint[] {
  const count =
    typeof memberCount === 'bigint'
      ? memberCount
      : BigInt(Math.trunc(memberCount));

  if (count <= 0n || totalAmount <= 0n) {
    return [];
  }

  const baseShare = totalAmount / count;
  const remainder = totalAmount - baseShare * count;
  const countNumber = Number(count);
  const shares: bigint[] = [];

  for (let i = 0; i < countNumber; i += 1) {
    const extraRupiah = BigInt(i) < remainder ? 1n : 0n;
    shares.push(baseShare + extraRupiah);
  }

  return shares;
}

/**
 * Algoritma pembagian patungan berbasis bobot/persentase murni BigInt
 * yang menjamin SUM(shares) === totalAmount tanpa selisih 1 Rupiah pun.
 */
export function splitBillProportional(
  totalAmount: bigint,
  weights: bigint[],
): bigint[] {
  if (totalAmount <= 0n || weights.length === 0) {
    return [];
  }

  const totalWeight = weights.reduce((acc, w) => (w > 0n ? acc + w : acc), 0n);
  if (totalWeight <= 0n) {
    return splitBillEqual(totalAmount, weights.length);
  }

  const baseShares = weights.map((w) =>
    w > 0n ? (totalAmount * w) / totalWeight : 0n,
  );
  const distributed = baseShares.reduce((acc, s) => acc + s, 0n);
  let remainder = totalAmount - distributed;

  return baseShares.map((share, idx) => {
    if (remainder > 0n && (weights[idx] ?? 0n) > 0n) {
      remainder -= 1n;
      return share + 1n;
    }
    return share;
  });
}

/**
 * Simulasi transfer antar-dompet beserta biaya admin (docs/01_Produk.md & docs/14_Kontrak_DTO_Zod_Fixtures.md).
 */
export function simulateWalletTransfer(
  input: TransferSimulationInput,
): TransferSimulationResult {
  return {
    sourceFinalBalance:
      input.sourceInitialBalance - input.transferAmount - input.adminFee,
    destFinalBalance: input.destInitialBalance + input.transferAmount,
    reportExpense: input.adminFee,
  };
}
