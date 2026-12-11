/**
 * PasKas Deterministic Core Engine (ES Module)
 *
 * Implements the exact same domain invariants as the Kotlin :core and :feature-* modules:
 * 1. Integer minor units only (Number.isSafeInteger) — zero floating-point money math.
 * 2. Double-entry ledger invariant: sum(postings) === 0 for every transaction.
 * 3. Append-only Event Log ordered deterministically by Hybrid Logical Clock (hlc, deviceId, deviceSeq).
 * 4. AI / Notification / OCR outputs are always unconfirmed DraftTransactions (confirmed: false)
 *    and cannot enter the event log until explicitly confirmed by the user.
 */

export const AccountType = Object.freeze({
  WALLET: 'WALLET',
  CREDIT_CARD: 'CREDIT_CARD',
  INCOME_CAT: 'INCOME_CAT',
  EXPENSE_CAT: 'EXPENSE_CAT',
  DEBT: 'DEBT',
  RECEIVABLE: 'RECEIVABLE',
  EQUITY: 'EQUITY',
  ASSET: 'ASSET',
  LIABILITY: 'LIABILITY',
});

export const EventTypes = Object.freeze({
  TXN_CREATED: 'TxnCreated',
  TXN_EDITED: 'TxnEdited',
  TXN_VOIDED: 'TxnVoided',
  TXN_RESTORED: 'TxnRestored',
  ACCOUNT_CREATED: 'AccountCreated',
  BUDGET_SET: 'BudgetSet',
  DEBT_CREATED: 'DebtCreated',
  DEBT_PAYMENT_RECORDED: 'DebtPaymentRecorded',
  GOAL_CREATED: 'GoalCreated',
  GOAL_CONTRIBUTION_ADDED: 'GoalContributionAdded',
});

export const BudgetAlertLevel = Object.freeze({
  GREEN: 'GREEN',
  YELLOW: 'YELLOW',
  RED: 'RED',
});

export const DebtDirection = Object.freeze({
  PAYABLE: 'PAYABLE',
  RECEIVABLE: 'RECEIVABLE',
});

export const DebtStatus = Object.freeze({
  OPEN: 'OPEN',
  PAID: 'PAID',
});

export const TxnSource = Object.freeze({
  MANUAL: 'MANUAL',
  AI_TEXT: 'AI_TEXT',
  AI_VOICE: 'AI_VOICE',
  OCR: 'OCR',
  NOTIFICATION: 'NOTIFICATION',
  RECURRING: 'RECURRING',
  IMPORT: 'IMPORT',
});

export const MODULE_CATALOG = Object.freeze([
  { key: 'CORE', name: 'Pencatatan Inti & Buku Besar', category: 'Inti', enabledByDefault: true, core: true },
  { key: 'AI_LIGHT', name: 'Input Teks, Suara & Struk AI', category: 'Inti', enabledByDefault: true, core: true },
  { key: 'BANK_NOTIFICATIONS', name: 'Deteksi Notifikasi Bank & E-Wallet', category: 'Otomasi', enabledByDefault: false },
  { key: 'CLOUD_SYNC', name: 'Sinkronisasi Cloud Terenkripsi E2E', category: 'Sinkronisasi', enabledByDefault: false },
  { key: 'MULTI_BOOK', name: 'Multi-Buku (Pribadi / Keluarga / Usaha)', category: 'Buku', enabledByDefault: false },
  { key: 'CREDIT_CARD', name: 'Kartu Kredit & PayLater', category: 'Dompet', enabledByDefault: true },
  { key: 'DEBTS', name: 'Utang, Piutang & Pengingat WhatsApp', category: 'Sosial', enabledByDefault: true },
  { key: 'SPLIT_BILL', name: 'Patungan & Split Bill Otomatis', category: 'Sosial', enabledByDefault: true },
  { key: 'ARISAN', name: 'Arisan & Kas Komunitas', category: 'Sosial', enabledByDefault: false },
  { key: 'GOALS', name: 'Target Tabungan & Dana Darurat', category: 'Perencanaan', enabledByDefault: true },
  { key: 'LOCAL_TRADITIONS', name: 'Perencana THR, Mudik, Kurban & Zakat', category: 'Perencanaan', enabledByDefault: true },
  { key: 'MULTI_CURRENCY', name: 'Multi-Mata Uang', category: 'Dompet', enabledByDefault: false },
  { key: 'SHARED_WALLET', name: 'Dompet Bersama Keluarga', category: 'Sinkronisasi', enabledByDefault: false },
  { key: 'AI_ASSISTANT', name: 'Asisten Tanya-Jawab Keuangan AI', category: 'AI', enabledByDefault: false },
  { key: 'SMART_INSIGHTS', name: 'Deteksi Anomali & Wawasan Cerdas', category: 'Analitik', enabledByDefault: true },
  { key: 'RECONCILIATION', name: 'Rekonsiliasi Saldo Dompet', category: 'Dompet', enabledByDefault: true },
  { key: 'MUTATION_IMPORT', name: 'Impor Mutasi CSV / PDF Bank', category: 'Otomasi', enabledByDefault: false },
  { key: 'NET_WORTH', name: 'Kekayaan Bersih (Net Worth)', category: 'Analitik', enabledByDefault: true },
  { key: 'WEB_DASHBOARD', name: 'Web Dashboard Lokal', category: 'Analitik', enabledByDefault: true },
  { key: 'UMKM_MODE', name: 'Mode UMKM / Freelancer & POS', category: 'Usaha', enabledByDefault: true },
]);

export function assertIntegerMinor(value, label = 'amountMinor') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a safe integer minor unit, got: ${value}`);
  }
}

/**
 * Rule 6.1: Integer Minor Units & Currency Invariant
 */
export class Money {
  constructor(amountMinor, currency = 'IDR') {
    assertIntegerMinor(amountMinor, 'Money.amountMinor');
    if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) {
      throw new Error(`Currency must be a 3-letter uppercase ISO 4217 code, got: ${currency}`);
    }
    this.amountMinor = amountMinor;
    this.currency = currency;
    Object.freeze(this);
  }

  add(other) {
    this.#requireSameCurrency(other);
    return new Money(this.amountMinor + other.amountMinor, this.currency);
  }

  subtract(other) {
    this.#requireSameCurrency(other);
    return new Money(this.amountMinor - other.amountMinor, this.currency);
  }

  negate() {
    return new Money(-this.amountMinor, this.currency);
  }

  #requireSameCurrency(other) {
    if (!(other instanceof Money) || this.currency !== other.currency) {
      throw new Error(`Currency mismatch: cannot combine ${this.currency} and ${other?.currency}`);
    }
  }
}

export class ClockDriftError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ClockDriftError';
  }
}

/**
 * Hybrid Logical Clock (HLC)
 * Format: <15-digit zero-padded epochMillis>-<4-digit hex counter>-<deviceId>
 */
export class HybridLogicalClock {
  static MAX_FUTURE_DRIFT_MS = 24 * 60 * 60 * 1000; // 24 hours

  constructor(deviceId, initialPhysicalMs = 0) {
    if (!deviceId || typeof deviceId !== 'string') {
      throw new Error('deviceId must not be empty');
    }
    this.deviceId = deviceId;
    this.lastPhysicalMs = initialPhysicalMs;
    this.logicalCounter = 0;
  }

  now(wallClockMs = Date.now()) {
    assertIntegerMinor(wallClockMs, 'wallClockMs');
    if (wallClockMs > this.lastPhysicalMs) {
      this.lastPhysicalMs = wallClockMs;
      this.logicalCounter = 0;
    } else {
      this.logicalCounter += 1;
    }
    return HybridLogicalClock.format(this.lastPhysicalMs, this.logicalCounter, this.deviceId);
  }

  receive(remoteHlc, localWallMs = Date.now()) {
    const parsed = HybridLogicalClock.parse(remoteHlc);
    if (parsed.physicalMs - localWallMs > HybridLogicalClock.MAX_FUTURE_DRIFT_MS) {
      throw new ClockDriftError(
        `Remote HLC timestamp (${parsed.physicalMs}) exceeds maximum allowed future drift (>24h) relative to local clock (${localWallMs})`
      );
    }

    if (localWallMs > this.lastPhysicalMs && localWallMs > parsed.physicalMs) {
      this.lastPhysicalMs = localWallMs;
      this.logicalCounter = 0;
    } else if (parsed.physicalMs > this.lastPhysicalMs) {
      this.lastPhysicalMs = parsed.physicalMs;
      this.logicalCounter = parsed.counter + 1;
    } else if (this.lastPhysicalMs > parsed.physicalMs) {
      this.logicalCounter += 1;
    } else {
      this.logicalCounter = Math.max(this.logicalCounter, parsed.counter) + 1;
    }
    return HybridLogicalClock.format(this.lastPhysicalMs, this.logicalCounter, this.deviceId);
  }

  static format(physicalMs, counter, deviceId) {
    const ts = String(physicalMs).padStart(15, '0');
    const cnt = (counter & 0xffff).toString(16).padStart(4, '0');
    return `${ts}-${cnt}-${deviceId}`;
  }

  static parse(hlc) {
    const parts = String(hlc).split('-');
    if (parts.length < 3) {
      throw new Error(`Invalid HLC string: ${hlc}`);
    }
    const physicalMs = Number.parseInt(parts[0], 10);
    const counter = Number.parseInt(parts[1], 16);
    const deviceId = parts.slice(2).join('-');
    if (!Number.isSafeInteger(physicalMs) || !Number.isSafeInteger(counter)) {
      throw new Error(`Invalid HLC components: ${hlc}`);
    }
    return { physicalMs, counter, deviceId };
  }
}

export function compareEventsCanonical(a, b) {
  if (a.hlc !== b.hlc) return a.hlc < b.hlc ? -1 : 1;
  if (a.deviceId !== b.deviceId) return a.deviceId < b.deviceId ? -1 : 1;
  return a.deviceSeq - b.deviceSeq;
}

/**
 * Deterministic Double-Entry Ledger Engine implementing Rules 6.1 through 6.16.
 */
export const DoubleEntryLedger = {
  validatePostings(postings, accountsById) {
    if (!Array.isArray(postings) || postings.length < 2) {
      throw new Error('Every transaction must contain at least 2 postings');
    }
    const currencies = new Set(postings.map((p) => p.currency));
    if (currencies.size !== 1) {
      throw new Error('Single-currency transaction postings must share one currency');
    }

    let sum = 0;
    for (const posting of postings) {
      assertIntegerMinor(posting.amountMinor, 'Posting.amountMinor');
      if (posting.amountMinor === 0) {
        throw new Error('Posting amountMinor cannot be zero');
      }
      const account = accountsById[posting.accountId];
      if (!account) {
        throw new Error(`Unknown account referenced by posting: ${posting.accountId}`);
      }
      if (account.type === AccountType.EXPENSE_CAT && posting.amountMinor <= 0) {
        throw new Error(`EXPENSE_CAT posting must be positive (> 0), got ${posting.amountMinor}`);
      }
      if (account.type === AccountType.INCOME_CAT && posting.amountMinor >= 0) {
        throw new Error(`INCOME_CAT posting must be negative (< 0), got ${posting.amountMinor}`);
      }
      sum += posting.amountMinor;
    }

    if (sum !== 0) {
      throw new Error(`Double-entry invariant violated: postings sum to ${sum} instead of 0`);
    }
  },

  buildExpense({
    txnId,
    bookId,
    walletAccountId,
    expenseCategoryAccountId,
    amountMinor,
    currency = 'IDR',
    occurredAtMs,
    createdHlc,
    note = '',
    source = TxnSource.MANUAL,
  }) {
    assertIntegerMinor(amountMinor, 'Expense amountMinor');
    if (amountMinor <= 0) throw new Error('Expense amountMinor must be > 0');
    const txn = {
      txnId,
      bookId,
      occurredAtMs,
      createdHlc,
      updatedHlc: createdHlc,
      note,
      source,
      isVoided: false,
      kind: 'EXPENSE',
    };
    const postings = [
      { postingId: `${txnId}:p1`, txnId, accountId: walletAccountId, amountMinor: -amountMinor, currency },
      { postingId: `${txnId}:p2`, txnId, accountId: expenseCategoryAccountId, amountMinor: amountMinor, currency },
    ];
    return { txn, postings };
  },

  buildIncome({
    txnId,
    bookId,
    walletAccountId,
    incomeCategoryAccountId,
    amountMinor,
    currency = 'IDR',
    occurredAtMs,
    createdHlc,
    note = '',
    source = TxnSource.MANUAL,
  }) {
    assertIntegerMinor(amountMinor, 'Income amountMinor');
    if (amountMinor <= 0) throw new Error('Income amountMinor must be > 0');
    const txn = {
      txnId,
      bookId,
      occurredAtMs,
      createdHlc,
      updatedHlc: createdHlc,
      note,
      source,
      isVoided: false,
      kind: 'INCOME',
    };
    const postings = [
      { postingId: `${txnId}:p1`, txnId, accountId: walletAccountId, amountMinor: amountMinor, currency },
      { postingId: `${txnId}:p2`, txnId, accountId: incomeCategoryAccountId, amountMinor: -amountMinor, currency },
    ];
    return { txn, postings };
  },

  buildTransfer({
    txnId,
    bookId,
    fromWalletAccountId,
    toWalletAccountId,
    amountMinor,
    adminFeeMinor = 0,
    adminFeeCategoryAccountId = null,
    currency = 'IDR',
    occurredAtMs,
    createdHlc,
    note = '',
    source = TxnSource.MANUAL,
  }) {
    assertIntegerMinor(amountMinor, 'Transfer amountMinor');
    assertIntegerMinor(adminFeeMinor, 'Transfer adminFeeMinor');
    if (amountMinor <= 0) throw new Error('Transfer amountMinor must be > 0');
    if (adminFeeMinor < 0) throw new Error('Admin fee must be >= 0');
    if (fromWalletAccountId === toWalletAccountId) {
      throw new Error('Transfer source and destination accounts must differ');
    }

    const txn = {
      txnId,
      bookId,
      occurredAtMs,
      createdHlc,
      updatedHlc: createdHlc,
      note,
      source,
      isVoided: false,
      kind: 'TRANSFER',
    };

    const postings = [
      {
        postingId: `${txnId}:p1`,
        txnId,
        accountId: fromWalletAccountId,
        amountMinor: -(amountMinor + adminFeeMinor),
        currency,
      },
      {
        postingId: `${txnId}:p2`,
        txnId,
        accountId: toWalletAccountId,
        amountMinor: amountMinor,
        currency,
      },
    ];

    if (adminFeeMinor > 0) {
      if (!adminFeeCategoryAccountId) {
        throw new Error('adminFeeCategoryAccountId is required when adminFeeMinor > 0');
      }
      postings.push({
        postingId: `${txnId}:p3`,
        txnId,
        accountId: adminFeeCategoryAccountId,
        amountMinor: adminFeeMinor,
        currency,
      });
    }

    return { txn, postings };
  },

  /**
   * Projects an arbitrary set of events into deterministic ledger state.
   * Ordering is always canonical (hlc, deviceId, deviceSeq) so merging events in any order
   * yields identical state.
   */
  project(accountsById, events) {
    const sorted = [...events].sort(compareEventsCanonical);
    const txns = {};
    const postingsByTxn = {};
    const voidedHlcByTxn = {};
    const restoredHlcByTxn = {};

    for (const event of sorted) {
      const payload = typeof event.payloadJson === 'string'
        ? JSON.parse(event.payloadJson)
        : event.payloadJson;

      switch (event.eventType) {
        case EventTypes.TXN_CREATED: {
          const built = this._buildFromPayload(event, payload);
          this.validatePostings(built.postings, accountsById);
          txns[built.txn.txnId] = built.txn;
          postingsByTxn[built.txn.txnId] = built.postings;
          break;
        }
        case EventTypes.TXN_EDITED: {
          const txnId = payload.txnId;
          const existing = txns[txnId];
          if (!existing) break;
          if (event.hlc > existing.updatedHlc) {
            const newNote = payload.note ?? existing.note;
            const newAmount = payload.amountMinor;
            if (typeof newAmount === 'number') {
              const oldPostings = postingsByTxn[txnId] || [];
              if (oldPostings.length === 2) {
                const updatedPostings = oldPostings.map((p) => ({
                  ...p,
                  amountMinor: p.amountMinor < 0 ? -newAmount : newAmount,
                }));
                this.validatePostings(updatedPostings, accountsById);
                postingsByTxn[txnId] = updatedPostings;
              }
            }
            txns[txnId] = { ...existing, note: newNote, updatedHlc: event.hlc };
          }
          break;
        }
        case EventTypes.TXN_VOIDED: {
          const txnId = payload.txnId;
          const prevVoid = voidedHlcByTxn[txnId];
          if (!prevVoid || event.hlc > prevVoid) {
            voidedHlcByTxn[txnId] = event.hlc;
          }
          break;
        }
        case EventTypes.TXN_RESTORED: {
          const txnId = payload.txnId;
          const prevRestore = restoredHlcByTxn[txnId];
          if (!prevRestore || event.hlc > prevRestore) {
            restoredHlcByTxn[txnId] = event.hlc;
          }
          break;
        }
        default:
          // Forward-compatible: unknown future event types are preserved in the log and safely ignored.
          break;
      }
    }

    const finalTransactions = {};
    const finalPostings = [];

    for (const [txnId, txn] of Object.entries(txns)) {
      const voidHlc = voidedHlcByTxn[txnId];
      const restoreHlc = restoredHlcByTxn[txnId];
      const isVoided = Boolean(voidHlc && (!restoreHlc || voidHlc >= restoreHlc));
      finalTransactions[txnId] = { ...txn, isVoided };
      finalPostings.push(...(postingsByTxn[txnId] || []));
    }

    return {
      transactions: finalTransactions,
      postings: finalPostings,
    };
  },

  _buildFromPayload(event, p) {
    const txnId = p.txnId;
    const kind = p.kind || 'EXPENSE';
    const amountMinor = p.amountMinor;
    const currency = p.currency || 'IDR';
    const occurredAtMs = p.occurredAt ?? event.createdAtMs;
    const note = p.note || '';
    const source = p.source || TxnSource.MANUAL;

    if (kind === 'EXPENSE') {
      return this.buildExpense({
        txnId,
        bookId: event.bookId,
        walletAccountId: p.walletAccountId,
        expenseCategoryAccountId: p.categoryAccountId,
        amountMinor,
        currency,
        occurredAtMs,
        createdHlc: event.hlc,
        note,
        source,
      });
    }
    if (kind === 'INCOME') {
      return this.buildIncome({
        txnId,
        bookId: event.bookId,
        walletAccountId: p.walletAccountId,
        incomeCategoryAccountId: p.categoryAccountId,
        amountMinor,
        currency,
        occurredAtMs,
        createdHlc: event.hlc,
        note,
        source,
      });
    }
    if (kind === 'TRANSFER') {
      return this.buildTransfer({
        txnId,
        bookId: event.bookId,
        fromWalletAccountId: p.fromAccountId,
        toWalletAccountId: p.toAccountId,
        amountMinor,
        adminFeeMinor: p.adminFeeMinor || 0,
        adminFeeCategoryAccountId: p.adminFeeCategoryAccountId || null,
        currency,
        occurredAtMs,
        createdHlc: event.hlc,
        note,
        source,
      });
    }
    throw new Error(`Unsupported transaction kind: ${kind}`);
  },

  computeWalletBalances(accountsById, projection) {
    const activePostings = projection.postings.filter((p) => {
      const txn = projection.transactions[p.txnId];
      return txn && !txn.isVoided;
    });

    const sumsByAccount = {};
    for (const p of activePostings) {
      sumsByAccount[p.accountId] = (sumsByAccount[p.accountId] || 0) + p.amountMinor;
    }

    const balances = {};
    for (const [accountId, account] of Object.entries(accountsById)) {
      if (!account.isArchived) {
        balances[accountId] = (account.openingBalanceMinor || 0) + (sumsByAccount[accountId] || 0);
      }
    }
    return balances;
  },

  computeTotalExpense(accountsById, projection, periodStartMs = 0, periodEndMs = Number.MAX_SAFE_INTEGER) {
    return projection.postings
      .filter((p) => {
        const txn = projection.transactions[p.txnId];
        const acc = accountsById[p.accountId];
        return (
          txn &&
          !txn.isVoided &&
          txn.occurredAtMs >= periodStartMs &&
          txn.occurredAtMs <= periodEndMs &&
          acc &&
          acc.type === AccountType.EXPENSE_CAT
        );
      })
      .reduce((acc, p) => acc + p.amountMinor, 0);
  },

  computeTotalIncome(accountsById, projection, periodStartMs = 0, periodEndMs = Number.MAX_SAFE_INTEGER) {
    return projection.postings
      .filter((p) => {
        const txn = projection.transactions[p.txnId];
        const acc = accountsById[p.accountId];
        return (
          txn &&
          !txn.isVoided &&
          txn.occurredAtMs >= periodStartMs &&
          txn.occurredAtMs <= periodEndMs &&
          acc &&
          acc.type === AccountType.INCOME_CAT
        );
      })
      .reduce((acc, p) => acc + -p.amountMinor, 0);
  },

  computeCreditCardRemainingLimit(account, currentBalanceMinor) {
    if (account.type !== AccountType.CREDIT_CARD) {
      throw new Error('Account must be CREDIT_CARD');
    }
    const limit = account.creditLimitMinor ?? 0;
    return limit + currentBalanceMinor;
  },

  computeBudgetStatus(budget, projection, periodStartMs = 0, periodEndMs = Number.MAX_SAFE_INTEGER, rolloverCarryMinor = 0) {
    const spent = projection.postings
      .filter((p) => {
        const txn = projection.transactions[p.txnId];
        return (
          txn &&
          !txn.isVoided &&
          txn.occurredAtMs >= periodStartMs &&
          txn.occurredAtMs <= periodEndMs &&
          p.accountId === budget.categoryAccountId
        );
      })
      .reduce((acc, p) => acc + p.amountMinor, 0);

    const effectiveLimit = budget.limitMinor + (budget.rollover ? rolloverCarryMinor : 0);
    const remaining = effectiveLimit - spent;
    const pct = effectiveLimit > 0 ? Math.floor((spent * 100) / effectiveLimit) : 100;
    let alertLevel = BudgetAlertLevel.GREEN;
    if (pct >= 100) alertLevel = BudgetAlertLevel.RED;
    else if (pct >= 80) alertLevel = BudgetAlertLevel.YELLOW;

    return {
      budget,
      spentMinor: spent,
      remainingMinor: remaining,
      percentageUsed: pct,
      alertLevel,
    };
  },

  applyDebtPayment(debt, paymentMinor) {
    assertIntegerMinor(paymentMinor, 'paymentMinor');
    if (paymentMinor <= 0) throw new Error('Debt payment must be positive');
    if (paymentMinor > debt.remainingMinor) {
      throw new Error(`Payment (${paymentMinor}) exceeds remaining debt (${debt.remainingMinor})`);
    }
    const newRemaining = debt.remainingMinor - paymentMinor;
    return {
      ...debt,
      remainingMinor: newRemaining,
      status: newRemaining === 0 ? DebtStatus.PAID : DebtStatus.OPEN,
    };
  },

  splitBillEqually(totalMinor, participants) {
    assertIntegerMinor(totalMinor, 'totalMinor');
    if (totalMinor <= 0) throw new Error('Split bill total must be > 0');
    if (!Array.isArray(participants) || participants.length === 0) {
      throw new Error('Participants list cannot be empty');
    }
    const count = participants.length;
    const baseShare = Math.floor(totalMinor / count);
    const remainder = totalMinor % count;
    const shares = {};
    participants.forEach((person, index) => {
      shares[person] = index === 0 ? baseShare + remainder : baseShare;
    });
    return shares;
  },

  deriveRecurringTxnId(ruleId, scheduledDateIso) {
    // Deterministic FNV-1a / SHA-like hex hash so recurring runs never duplicate transactions
    const input = `recurring:${ruleId}:${scheduledDateIso}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= ch + i;
      h2 = Math.imul(h2, 0x811c9dc5) >>> 0;
    }
    return `rec-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  },
};

/**
 * Rule 6.16: Deterministic Indonesian Amount & Slang Normalizer
 */
export const IndonesianAmountNormalizer = {
  SLANG_MAP: Object.freeze({
    cepek: 100,
    gopek: 500,
    seceng: 1_000,
    goceng: 5_000,
    ceban: 10_000,
    goban: 50_000,
    cepekceng: 100_000,
  }),

  parseAmountsMinor(text) {
    const lower = String(text)
      .toLowerCase()
      .replace(/rp\.?\s*/g, 'rp ');
    const results = [];

    for (const [slang, value] of Object.entries(this.SLANG_MAP)) {
      const regex = new RegExp(`\\b${slang}\\b`, 'i');
      if (regex.test(lower)) {
        results.push(value);
      }
    }

    const multiplierRegex = /(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)\b/gi;
    let match;
    while ((match = multiplierRegex.exec(lower)) !== null) {
      const numStr = match[1].replace(',', '.');
      const unit = match[2];
      const scale = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
      const parts = numStr.split('.');
      const whole = Number.parseInt(parts[0], 10) || 0;
      const fracStr = (parts[1] || '').padEnd(unit === 'jt' || unit === 'juta' ? 6 : 3, '0').slice(0, unit === 'jt' || unit === 'juta' ? 6 : 3);
      const frac = fracStr ? Number.parseInt(fracStr, 10) : 0;
      const total = whole * scale + frac;
      if (total > 0) results.push(total);
    }

    if (results.length === 0) {
      const formattedIdrRegex = /(?:rp\s*)?(\d{1,3}(?:\.\d{3})+|\d{4,})\b/gi;
      while ((match = formattedIdrRegex.exec(lower)) !== null) {
        const cleaned = match[1].replace(/\./g, '');
        const val = Number.parseInt(cleaned, 10);
        if (Number.isSafeInteger(val) && val > 0) {
          results.push(val);
        }
      }
    }

    return results;
  },
};

/**
 * Local AI Text / Voice / OCR Multi-Transaction Draft Parser.
 * Always produces unconfirmed DraftTransactions (confirmed: false).
 */
export const LocalAiDraftParser = {
  DEFAULT_CATEGORY_KEYWORDS: Object.freeze({
    kopi: 'Makan',
    makan: 'Makan',
    nasi: 'Makan',
    ayam: 'Makan',
    warteg: 'Makan',
    resto: 'Makan',
    parkir: 'Transport',
    bensin: 'Transport',
    grab: 'Transport',
    gojek: 'Transport',
    tol: 'Transport',
    listrik: 'Tagihan',
    pulsa: 'Tagihan',
    wifi: 'Tagihan',
    gaji: 'Gaji',
    bonus: 'Gaji',
  }),

  parseTextToDrafts({
    input,
    bookId,
    accounts,
    learnedRules = [],
    source = TxnSource.AI_TEXT,
    nowMs = Date.now(),
  }) {
    const clauses = String(input)
      .split(/[,;\n]+|\bdan\b/)
      .map((s) => s.trim())
      .filter(Boolean);

    const wallets = accounts.filter(
      (a) => a.type === AccountType.WALLET || a.type === AccountType.CREDIT_CARD
    );
    const expenseCats = accounts.filter((a) => a.type === AccountType.EXPENSE_CAT);
    const incomeCats = accounts.filter((a) => a.type === AccountType.INCOME_CAT);

    const globalWallet = this._detectWallet(input, wallets) || wallets[0];
    const drafts = [];

    clauses.forEach((clause, idx) => {
      const amounts = IndonesianAmountNormalizer.parseAmountsMinor(clause);
      const amount = amounts[0];
      if (!amount) return;

      const lower = clause.toLowerCase();
      const isIncome =
        lower.includes('gaji') ||
        lower.includes('bonus') ||
        lower.includes('terima') ||
        lower.includes('masuk');
      const kind = isIncome ? 'INCOME' : 'EXPENSE';
      const wallet = this._detectWallet(clause, wallets) || globalWallet;
      const category = this._detectCategory(
        clause,
        isIncome ? incomeCats : expenseCats,
        learnedRules
      );

      drafts.push({
        draftId: `draft-${nowMs}-${idx + 1}`,
        bookId,
        kind,
        walletAccountId: wallet?.accountId || '',
        toWalletAccountId: null,
        categoryAccountId: category?.accountId || null,
        amountMinor: amount,
        currency: wallet?.currency || 'IDR',
        occurredAtMs: nowMs,
        note: clause,
        source,
        confidencePermille: learnedRules.some((r) => lower.includes(r.pattern.toLowerCase()))
          ? 950
          : 850,
        confirmed: false,
      });
    });

    return drafts;
  },

  _detectWallet(text, wallets) {
    const lower = String(text).toLowerCase();
    return wallets.find((w) => lower.includes(w.name.toLowerCase())) || null;
  },

  _detectCategory(clause, categories, learnedRules) {
    const lower = String(clause).toLowerCase();
    const sortedRules = [...learnedRules].sort((a, b) => b.usageCount - a.usageCount);
    for (const rule of sortedRules) {
      if (lower.includes(rule.pattern.toLowerCase())) {
        const match = categories.find((c) => c.accountId === rule.categoryAccountId);
        if (match) return match;
      }
    }
    for (const [keyword, catHint] of Object.entries(this.DEFAULT_CATEGORY_KEYWORDS)) {
      if (lower.includes(keyword)) {
        const match = categories.find((c) =>
          c.name.toLowerCase().includes(catHint.toLowerCase())
        );
        if (match) return match;
      }
    }
    return categories[0] || null;
  },
};

/**
 * Guard enforcing Principle #2: An AI or notification draft can NEVER create an event unless confirmed === true.
 */
export function confirmDraftToEvent(draft, deviceId, deviceSeq, hlc, nowMs = Date.now()) {
  if (!draft || draft.confirmed !== true) {
    throw new Error('DraftTransaction must be confirmed by the user before creating an Event');
  }
  if (draft.amountMinor <= 0) {
    throw new Error('Confirmed draft amountMinor must be positive');
  }
  const txnId = `txn-${draft.draftId}`;
  const payload = {
    txnId,
    kind: draft.kind,
    walletAccountId: draft.walletAccountId,
    fromAccountId: draft.walletAccountId,
    toAccountId: draft.toWalletAccountId,
    categoryAccountId: draft.categoryAccountId,
    amountMinor: draft.amountMinor,
    currency: draft.currency,
    occurredAt: draft.occurredAtMs,
    note: draft.note,
    source: draft.source,
  };
  return {
    eventId: `ev-${draft.draftId}`,
    bookId: draft.bookId,
    deviceId,
    deviceSeq,
    hlc: hlc.now(nowMs),
    eventType: EventTypes.TXN_CREATED,
    payloadJson: JSON.stringify(payload),
    createdAtMs: nowMs,
  };
}

/**
 * Indonesian Bank & E-Wallet Notification Parser -> DraftTransaction(confirmed: false)
 */
export const BankNotificationParser = {
  parseNotification({
    packageName = '',
    title = '',
    body = '',
    bookId = 'book-personal',
    accounts = [],
    nowMs = Date.now(),
  }) {
    const combined = `${title} ${body}`.trim();
    const amounts = IndonesianAmountNormalizer.parseAmountsMinor(combined);
    const amount = amounts[0];
    if (!amount) return null;

    const lower = combined.toLowerCase();
    const isIncome =
      lower.includes('kredit') ||
      lower.includes('masuk') ||
      lower.includes('diterima') ||
      lower.includes('top up berhasil');

    const wallets = accounts.filter(
      (a) => a.type === AccountType.WALLET || a.type === AccountType.CREDIT_CARD
    );
    const wallet =
      wallets.find((w) => lower.includes(w.name.toLowerCase()) || packageName.toLowerCase().includes(w.name.toLowerCase())) ||
      wallets[0];

    const cats = accounts.filter((a) =>
      isIncome ? a.type === AccountType.INCOME_CAT : a.type === AccountType.EXPENSE_CAT
    );

    return {
      draftId: `notif-${nowMs}`,
      bookId,
      kind: isIncome ? 'INCOME' : 'EXPENSE',
      walletAccountId: wallet?.accountId || '',
      categoryAccountId: cats[0]?.accountId || '',
      amountMinor: amount,
      currency: 'IDR',
      occurredAtMs: nowMs,
      note: `[Notifikasi] ${title}: ${body}`,
      source: TxnSource.NOTIFICATION,
      confidencePermille: 890,
      confirmed: false,
    };
  },
};

/**
 * Social Finance: WhatsApp Reminder Generator & Avalanche vs Snowball Debt Payoff Simulator
 */
export const DebtAndSplitBillManager = {
  buildWhatsAppReminderDraft(debt, tone, formattedAmount, accountInfo = '') {
    const suffix = accountInfo ? ` Bisa transfer ke ${accountInfo} ya.` : '';
    switch (tone) {
      case 'SOPAN':
        return `Halo ${debt.counterpartyName}, semoga sehat selalu. Izin mengingatkan dengan sopan terkait sisa patungan/pinjaman (${debt.note}) sebesar ${formattedAmount}.${suffix} Terima kasih banyak sebelumnya.`;
      case 'TEGAS':
        return `Selamat siang ${debt.counterpartyName}, mohon konfirmasi penyelesaian sisa pembayaran (${debt.note}) sebesar ${formattedAmount} sesuai kesepakatan.${suffix} Terima kasih.`;
      case 'SANTAI':
      default:
        return `Halo ${debt.counterpartyName}! Sekadar ngingetin sisa patungan (${debt.note}) sebesar ${formattedAmount} ya.${suffix} Makasih!`;
    }
  },

  compareAvalancheVsSnowball(debts, monthlyBudgetMinor) {
    const avalancheOrder = [...debts].sort(
      (a, b) => b.annualInterestBps - a.annualInterestBps || a.balanceMinor - b.balanceMinor
    );
    const snowballOrder = [...debts].sort(
      (a, b) => a.balanceMinor - b.balanceMinor || b.annualInterestBps - a.annualInterestBps
    );
    return {
      avalanche: this._simulate('Avalanche (Bunga Tertinggi Dulu)', avalancheOrder, monthlyBudgetMinor),
      snowball: this._simulate('Snowball (Saldo Terkecil Dulu)', snowballOrder, monthlyBudgetMinor),
    };
  },

  _simulate(strategyName, orderedDebts, monthlyBudgetMinor) {
    if (!orderedDebts.length || monthlyBudgetMinor <= 0) {
      return { strategyName, orderedPayoffNames: [], estimatedMonths: 0, totalInterestPaidMinor: 0 };
    }
    const balances = orderedDebts.map((d) => d.balanceMinor);
    const orderedPayoffNames = [];
    let totalInterestPaidMinor = 0;
    let months = 0;

    while (balances.some((b) => b > 0) && months < 360) {
      months += 1;
      let pool = monthlyBudgetMinor;

      for (let i = 0; i < orderedDebts.length; i++) {
        if (balances[i] > 0) {
          const interest = Math.floor((balances[i] * orderedDebts[i].annualInterestBps) / (12 * 10_000));
          balances[i] += interest;
          totalInterestPaidMinor += interest;
        }
      }

      for (let i = 0; i < orderedDebts.length; i++) {
        if (balances[i] > 0 && pool > 0) {
          const minPay = Math.min(balances[i], orderedDebts[i].minimumMonthlyPaymentMinor, pool);
          balances[i] -= minPay;
          pool -= minPay;
          if (balances[i] === 0 && !orderedPayoffNames.includes(orderedDebts[i].name)) {
            orderedPayoffNames.push(orderedDebts[i].name);
          }
        }
      }

      for (let i = 0; i < orderedDebts.length; i++) {
        if (balances[i] > 0 && pool > 0) {
          const extra = Math.min(balances[i], pool);
          balances[i] -= extra;
          pool -= extra;
          if (balances[i] === 0 && !orderedPayoffNames.includes(orderedDebts[i].name)) {
            orderedPayoffNames.push(orderedDebts[i].name);
          }
        }
      }
    }

    return { strategyName, orderedPayoffNames, estimatedMonths: months, totalInterestPaidMinor };
  },
};

/**
 * Built-in Quick Entry Integer Calculator
 */
export const QuickEntryCalculator = {
  evaluateExpressionMinor(expression) {
    const cleaned = String(expression).replace(/\./g, '').replace(/\s+/g, '');
    if (!cleaned) return 0;
    let total = 0;
    let current = 0;
    let op = '+';
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (ch >= '0' && ch <= '9') {
        current = current * 10 + (ch.charCodeAt(0) - 48);
      }
      if (!(ch >= '0' && ch <= '9') || i === cleaned.length - 1) {
        if (op === '+') total += current;
        else if (op === '-') total -= current;
        else if (op === '*' || op === 'x' || op === 'X') total *= current;
        op = ch;
        current = 0;
      }
    }
    return Math.max(0, total);
  },
};

export function formatIdr(amountMinor, masked = false) {
  if (masked) return 'Rp •••••••';
  const sign = amountMinor < 0 ? '-Rp ' : 'Rp ';
  const formatted = Math.abs(Math.trunc(amountMinor)).toLocaleString('id-ID');
  return `${sign}${formatted}`;
}
