import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  AccountType,
  BankNotificationParser,
  BudgetAlertLevel,
  ClockDriftError,
  DebtAndSplitBillManager,
  DebtDirection,
  DebtStatus,
  DoubleEntryLedger,
  EventTypes,
  HybridLogicalClock,
  IndonesianAmountNormalizer,
  LocalAiDraftParser,
  Money,
  QuickEntryCalculator,
  confirmDraftToEvent,
} from './paskas-core.mjs';

const accounts = {
  'acc-bca': {
    accountId: 'acc-bca',
    bookId: 'book-1',
    name: 'BCA',
    type: AccountType.WALLET,
    currency: 'IDR',
    openingBalanceMinor: 1_000_000,
    isArchived: false,
  },
  'acc-cash': {
    accountId: 'acc-cash',
    bookId: 'book-1',
    name: 'Tunai',
    type: AccountType.WALLET,
    currency: 'IDR',
    openingBalanceMinor: 200_000,
    isArchived: false,
  },
  'acc-cc': {
    accountId: 'acc-cc',
    bookId: 'book-1',
    name: 'Kartu Kredit BCA',
    type: AccountType.CREDIT_CARD,
    currency: 'IDR',
    openingBalanceMinor: 0,
    creditLimitMinor: 10_000_000,
    isArchived: false,
  },
  'cat-makan': {
    accountId: 'cat-makan',
    bookId: 'book-1',
    name: 'Makan',
    type: AccountType.EXPENSE_CAT,
    currency: 'IDR',
    isArchived: false,
  },
  'cat-admin': {
    accountId: 'cat-admin',
    bookId: 'book-1',
    name: 'Biaya Admin',
    type: AccountType.EXPENSE_CAT,
    currency: 'IDR',
    isArchived: false,
  },
  'cat-gaji': {
    accountId: 'cat-gaji',
    bookId: 'book-1',
    name: 'Gaji',
    type: AccountType.INCOME_CAT,
    currency: 'IDR',
    isArchived: false,
  },
};

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log('=== Menjalankan Suite Verifikasi 16 Aturan Bisnis Keuangan PasKas ===');

// Rule 6.1
test('Rule 6.1: Money menggunakan integer minor units & menolak pencampuran mata uang / float', () => {
  const a = new Money(35_000, 'IDR');
  const b = new Money(15_000, 'IDR');
  assert.equal(a.add(b).amountMinor, 50_000);
  assert.equal(a.subtract(b).amountMinor, 20_000);
  assert.throws(() => new Money(35.5, 'IDR'), /safe integer/);
  assert.throws(() => a.add(new Money(100, 'USD')), /Currency mismatch/);
});

// Rule 6.2
test('Rule 6.2: Double-entry menolak transaksi dengan jumlah posting != 0', () => {
  const unbalanced = [
    { postingId: 'p1', txnId: 't1', accountId: 'acc-bca', amountMinor: -35_000, currency: 'IDR' },
    { postingId: 'p2', txnId: 't1', accountId: 'cat-makan', amountMinor: 30_000, currency: 'IDR' },
  ];
  assert.throws(
    () => DoubleEntryLedger.validatePostings(unbalanced, accounts),
    /Double-entry invariant violated/
  );
});

// Rule 6.3
test('Rule 6.3: Konvensi tanda posting (EXPENSE_CAT > 0, INCOME_CAT < 0)', () => {
  const wrongExp = [
    { postingId: 'p1', txnId: 't1', accountId: 'acc-bca', amountMinor: 35_000, currency: 'IDR' },
    { postingId: 'p2', txnId: 't1', accountId: 'cat-makan', amountMinor: -35_000, currency: 'IDR' },
  ];
  assert.throws(
    () => DoubleEntryLedger.validatePostings(wrongExp, accounts),
    /EXPENSE_CAT posting must be positive/
  );

  const wrongInc = [
    { postingId: 'p3', txnId: 't2', accountId: 'acc-bca', amountMinor: -5_000_000, currency: 'IDR' },
    { postingId: 'p4', txnId: 't2', accountId: 'cat-gaji', amountMinor: 5_000_000, currency: 'IDR' },
  ];
  assert.throws(
    () => DoubleEntryLedger.validatePostings(wrongInc, accounts),
    /INCOME_CAT posting must be negative/
  );
});

// Rule 6.4
test('Rule 6.4: Pengeluaran Makan Rp35.000 dari BCA menghasilkan BCA -35000 & Makan +35000', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const { postings } = DoubleEntryLedger.buildExpense({
    txnId: 'txn-exp-1',
    bookId: 'book-1',
    walletAccountId: 'acc-bca',
    expenseCategoryAccountId: 'cat-makan',
    amountMinor: 35_000,
    occurredAtMs: 1_700_000_000_000,
    createdHlc: hlc.now(1_700_000_000_000),
    note: 'Makan Siang',
  });
  DoubleEntryLedger.validatePostings(postings, accounts);
  assert.equal(postings[0].amountMinor, -35_000);
  assert.equal(postings[1].amountMinor, 35_000);
  assert.equal(postings[0].amountMinor + postings[1].amountMinor, 0);
});

// Rule 6.5
test('Rule 6.5: Pemasukan Gaji Rp5.000.000 ke BCA menghasilkan BCA +5000000 & Gaji -5000000', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const { postings } = DoubleEntryLedger.buildIncome({
    txnId: 'txn-inc-1',
    bookId: 'book-1',
    walletAccountId: 'acc-bca',
    incomeCategoryAccountId: 'cat-gaji',
    amountMinor: 5_000_000,
    occurredAtMs: 1_700_000_000_000,
    createdHlc: hlc.now(1_700_000_000_000),
    note: 'Gaji Bulanan',
  });
  DoubleEntryLedger.validatePostings(postings, accounts);
  assert.equal(postings[0].amountMinor, 5_000_000);
  assert.equal(postings[1].amountMinor, -5_000_000);
});

// Rule 6.6
test('Rule 6.6: Transfer / Tarik Tunai ATM Rp500.000 TIDAK menambah pemasukan maupun pengeluaran', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const events = [
    {
      eventId: 'ev-trf-1',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlc.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-trf-1',
        kind: 'TRANSFER',
        fromAccountId: 'acc-bca',
        toAccountId: 'acc-cash',
        amountMinor: 500_000,
        currency: 'IDR',
        occurredAt: 1_700_000_001_000,
        note: 'Tarik Tunai ATM',
      }),
      createdAtMs: 1_700_000_001_000,
    },
  ];
  const proj = DoubleEntryLedger.project(accounts, events);
  const balances = DoubleEntryLedger.computeWalletBalances(accounts, proj);
  assert.equal(balances['acc-bca'], 500_000);
  assert.equal(balances['acc-cash'], 700_000);
  assert.equal(DoubleEntryLedger.computeTotalIncome(accounts, proj), 0);
  assert.equal(DoubleEntryLedger.computeTotalExpense(accounts, proj), 0);
});

// Rule 6.7
test('Rule 6.7: Transfer dengan Biaya Admin Rp2.500 hanya mencatat Rp2.500 sebagai pengeluaran', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const events = [
    {
      eventId: 'ev-trf-fee',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlc.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-trf-fee',
        kind: 'TRANSFER',
        fromAccountId: 'acc-bca',
        toAccountId: 'acc-cash',
        amountMinor: 500_000,
        adminFeeMinor: 2_500,
        adminFeeCategoryAccountId: 'cat-admin',
        currency: 'IDR',
        occurredAt: 1_700_000_001_000,
      }),
      createdAtMs: 1_700_000_001_000,
    },
  ];
  const proj = DoubleEntryLedger.project(accounts, events);
  const balances = DoubleEntryLedger.computeWalletBalances(accounts, proj);
  assert.equal(balances['acc-bca'], 497_500);
  assert.equal(balances['acc-cash'], 700_000);
  assert.equal(DoubleEntryLedger.computeTotalExpense(accounts, proj), 2_500);
});

// Rule 6.8
test('Rule 6.8: Transaksi Void dikecualikan dari saldo & menang atas Edit konkurensi hingga di-Restore', () => {
  const hlcA = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const hlcB = new HybridLogicalClock('dev-b', 1_700_000_000_000);

  const events = [
    {
      eventId: 'ev-1',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlcA.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-1',
        kind: 'EXPENSE',
        walletAccountId: 'acc-bca',
        categoryAccountId: 'cat-makan',
        amountMinor: 35_000,
        occurredAt: 1_700_000_001_000,
      }),
      createdAtMs: 1_700_000_001_000,
    },
    {
      eventId: 'ev-2',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 2,
      hlc: hlcA.now(1_700_000_002_000),
      eventType: EventTypes.TXN_VOIDED,
      payloadJson: JSON.stringify({ txnId: 'txn-1' }),
      createdAtMs: 1_700_000_002_000,
    },
    {
      eventId: 'ev-3',
      bookId: 'book-1',
      deviceId: 'dev-b',
      deviceSeq: 1,
      hlc: hlcB.now(1_700_000_003_000),
      eventType: EventTypes.TXN_EDITED,
      payloadJson: JSON.stringify({ txnId: 'txn-1', amountMinor: 45_000, note: 'Edit' }),
      createdAtMs: 1_700_000_003_000,
    },
  ];

  const voidProj = DoubleEntryLedger.project(accounts, events);
  assert.equal(voidProj.transactions['txn-1'].isVoided, true);
  assert.equal(DoubleEntryLedger.computeWalletBalances(accounts, voidProj)['acc-bca'], 1_000_000);

  events.push({
    eventId: 'ev-4',
    bookId: 'book-1',
    deviceId: 'dev-a',
    deviceSeq: 3,
    hlc: hlcA.now(1_700_000_004_000),
    eventType: EventTypes.TXN_RESTORED,
    payloadJson: JSON.stringify({ txnId: 'txn-1' }),
    createdAtMs: 1_700_000_004_000,
  });

  const restoredProj = DoubleEntryLedger.project(accounts, events);
  assert.equal(restoredProj.transactions['txn-1'].isVoided, false);
  assert.equal(DoubleEntryLedger.computeWalletBalances(accounts, restoredProj)['acc-bca'], 955_000);
});

// Rule 6.9
test('Rule 6.9: Saldo dompet = opening_balance_minor + jumlah posting aktif', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const events = [
    {
      eventId: 'ev-1',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlc.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-1',
        kind: 'INCOME',
        walletAccountId: 'acc-bca',
        categoryAccountId: 'cat-gaji',
        amountMinor: 250_000,
      }),
      createdAtMs: 1_700_000_001_000,
    },
    {
      eventId: 'ev-2',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 2,
      hlc: hlc.now(1_700_000_002_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-2',
        kind: 'EXPENSE',
        walletAccountId: 'acc-bca',
        categoryAccountId: 'cat-makan',
        amountMinor: 50_000,
      }),
      createdAtMs: 1_700_000_002_000,
    },
  ];
  const proj = DoubleEntryLedger.project(accounts, events);
  const balances = DoubleEntryLedger.computeWalletBalances(accounts, proj);
  assert.equal(balances['acc-bca'], 1_200_000);
});

// Rule 6.10
test('Rule 6.10: Kartu Kredit & PayLater menghitung sisa limit dan pembayaran tagihan secara akurat', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const events = [
    {
      eventId: 'ev-cc-1',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlc.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-cc-1',
        kind: 'EXPENSE',
        walletAccountId: 'acc-cc',
        categoryAccountId: 'cat-makan',
        amountMinor: 1_500_000,
      }),
      createdAtMs: 1_700_000_001_000,
    },
    {
      eventId: 'ev-cc-2',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 2,
      hlc: hlc.now(1_700_000_002_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-cc-2',
        kind: 'TRANSFER',
        fromAccountId: 'acc-bca',
        toAccountId: 'acc-cc',
        amountMinor: 500_000,
      }),
      createdAtMs: 1_700_000_002_000,
    },
  ];
  const proj = DoubleEntryLedger.project(accounts, events);
  const balances = DoubleEntryLedger.computeWalletBalances(accounts, proj);
  assert.equal(balances['acc-cc'], -1_000_000);
  assert.equal(
    DoubleEntryLedger.computeCreditCardRemainingLimit(accounts['acc-cc'], balances['acc-cc']),
    9_000_000
  );
});

// Rule 6.11
test('Rule 6.11: Anggaran Kategori menghitung persentase pemakaian & level peringatan GREEN/YELLOW/RED', () => {
  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const budget = {
    budgetId: 'bdg-makan',
    bookId: 'book-1',
    categoryAccountId: 'cat-makan',
    periodKey: '2026-11',
    limitMinor: 100_000,
    currency: 'IDR',
    rollover: false,
  };
  const events = [
    {
      eventId: 'ev-1',
      bookId: 'book-1',
      deviceId: 'dev-a',
      deviceSeq: 1,
      hlc: hlc.now(1_700_000_001_000),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify({
        txnId: 'txn-1',
        kind: 'EXPENSE',
        walletAccountId: 'acc-bca',
        categoryAccountId: 'cat-makan',
        amountMinor: 85_000,
        occurredAt: 1_700_000_001_000,
      }),
      createdAtMs: 1_700_000_001_000,
    },
  ];
  const proj = DoubleEntryLedger.project(accounts, events);
  const status = DoubleEntryLedger.computeBudgetStatus(budget, proj);
  assert.equal(status.spentMinor, 85_000);
  assert.equal(status.remainingMinor, 15_000);
  assert.equal(status.percentageUsed, 85);
  assert.equal(status.alertLevel, BudgetAlertLevel.YELLOW);
});

// Rule 6.12
test('Rule 6.12: Cicilan Utang/Piutang mengurangi sisa & menolak kelebihan bayar (remaining < 0)', () => {
  const debt = {
    debtId: 'd1',
    bookId: 'book-1',
    counterpartyName: 'Budi',
    direction: DebtDirection.RECEIVABLE,
    principalMinor: 300_000,
    remainingMinor: 300_000,
    currency: 'IDR',
    status: DebtStatus.OPEN,
    note: 'Patungan',
  };
  const after1 = DoubleEntryLedger.applyDebtPayment(debt, 100_000);
  assert.equal(after1.remainingMinor, 200_000);
  assert.equal(after1.status, DebtStatus.OPEN);
  assert.throws(() => DoubleEntryLedger.applyDebtPayment(after1, 250_000), /exceeds remaining debt/);

  const paid = DoubleEntryLedger.applyDebtPayment(after1, 200_000);
  assert.equal(paid.remainingMinor, 0);
  assert.equal(paid.status, DebtStatus.PAID);
});

// Rule 6.13
test('Rule 6.13: Split Bill mengalokasikan sisa pembulatan secara deterministik ke peserta pertama', () => {
  const shares = DoubleEntryLedger.splitBillEqually(100_000, ['Andi', 'Budi', 'Citra']);
  assert.equal(shares.Andi, 33_334);
  assert.equal(shares.Budi, 33_333);
  assert.equal(shares.Citra, 33_333);
  assert.equal(shares.Andi + shares.Budi + shares.Citra, 100_000);
});

// Rule 6.14
test('Rule 6.14: Transaksi Berulang (Recurring) menghasilkan ID deterministik bebas duplikasi', () => {
  const id1 = DoubleEntryLedger.deriveRecurringTxnId('rule-kost', '2026-11-01');
  const id2 = DoubleEntryLedger.deriveRecurringTxnId('rule-kost', '2026-11-01');
  const id3 = DoubleEntryLedger.deriveRecurringTxnId('rule-kost', '2026-12-01');
  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
});

// Rule 6.15
test('Rule 6.15: Penggabungan Event Log Multi-Perangkat bersifat komutatif + deteksi Clock Drift > 24 jam', () => {
  const hlcA = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  const hlcB = new HybridLogicalClock('dev-b', 1_700_000_005_000);

  const evA = {
    eventId: 'ev-a',
    bookId: 'book-1',
    deviceId: 'dev-a',
    deviceSeq: 1,
    hlc: hlcA.now(1_700_000_010_000),
    eventType: EventTypes.TXN_CREATED,
    payloadJson: JSON.stringify({
      txnId: 'txn-a',
      kind: 'EXPENSE',
      walletAccountId: 'acc-bca',
      categoryAccountId: 'cat-makan',
      amountMinor: 35_000,
    }),
    createdAtMs: 1_700_000_010_000,
  };
  const evB = {
    eventId: 'ev-b',
    bookId: 'book-1',
    deviceId: 'dev-b',
    deviceSeq: 1,
    hlc: hlcB.now(1_700_000_012_000),
    eventType: EventTypes.TXN_CREATED,
    payloadJson: JSON.stringify({
      txnId: 'txn-b',
      kind: 'INCOME',
      walletAccountId: 'acc-bca',
      categoryAccountId: 'cat-gaji',
      amountMinor: 500_000,
    }),
    createdAtMs: 1_700_000_012_000,
  };

  const projAB = DoubleEntryLedger.project(accounts, [evA, evB]);
  const projBA = DoubleEntryLedger.project(accounts, [evB, evA]);
  assert.deepEqual(
    DoubleEntryLedger.computeWalletBalances(accounts, projAB),
    DoubleEntryLedger.computeWalletBalances(accounts, projBA)
  );

  const year2035Ms = 2_051_222_400_000;
  const futureHlc = HybridLogicalClock.format(year2035Ms, 0, 'dev-bad');
  assert.throws(
    () => hlcA.receive(futureHlc, 1_700_000_020_000),
    ClockDriftError
  );
});

// Rule 6.16
test('Rule 6.16: Normalizer slang rupiah & AI Draft Guard menolak draf yang belum dikonfirmasi', () => {
  assert.equal(IndonesianAmountNormalizer.parseAmountsMinor('makan 35rb')[0], 35_000);
  assert.equal(IndonesianAmountNormalizer.parseAmountsMinor('parkir goceng')[0], 5_000);
  assert.equal(IndonesianAmountNormalizer.parseAmountsMinor('kopi ceban')[0], 10_000);
  assert.equal(IndonesianAmountNormalizer.parseAmountsMinor('gaji 1,5 jt')[0], 1_500_000);

  const drafts = LocalAiDraftParser.parseTextToDrafts({
    input: 'kopi 25rb, parkir 5rb, nasi padang 35rb pakai QRIS BCA',
    bookId: 'book-1',
    accounts: Object.values(accounts),
    nowMs: 1_700_000_000_000,
  });
  assert.equal(drafts.length, 3);
  assert.equal(drafts.every((d) => d.confirmed === false), true);
  assert.deepEqual(
    drafts.map((d) => d.amountMinor),
    [25_000, 5_000, 35_000]
  );

  const hlc = new HybridLogicalClock('dev-a', 1_700_000_000_000);
  assert.throws(
    () => confirmDraftToEvent(drafts[0], 'dev-a', 1, hlc),
    /must be confirmed/
  );

  const confirmedEvent = confirmDraftToEvent({ ...drafts[0], confirmed: true }, 'dev-a', 1, hlc);
  assert.equal(confirmedEvent.eventType, EventTypes.TXN_CREATED);

  // Also verify Bank Notification Parser & QuickEntryCalculator & Avalanche vs Snowball
  const notifDraft = BankNotificationParser.parseNotification({
    packageName: 'com.bca',
    title: 'BCA mobile',
    body: 'Transaksi QRIS Rp 45.000 di Kopi Kenangan berhasil',
    accounts: Object.values(accounts),
  });
  assert.equal(notifDraft.confirmed, false);
  assert.equal(notifDraft.amountMinor, 45_000);

  assert.equal(QuickEntryCalculator.evaluateExpressionMinor('25000 + 12000 - 5000'), 32_000);

  const sim = DebtAndSplitBillManager.compareAvalancheVsSnowball(
    [
      { id: '1', name: 'PayLater Bunga Tinggi', balanceMinor: 2_000_000, annualInterestBps: 3600, minimumMonthlyPaymentMinor: 200_000 },
      { id: '2', name: 'Pinjaman Teman Kecil', balanceMinor: 500_000, annualInterestBps: 0, minimumMonthlyPaymentMinor: 100_000 },
    ],
    1_000_000
  );
  assert.equal(sim.avalanche.totalInterestPaidMinor <= sim.snowball.totalInterestPaidMinor, true);
});

console.log(`\nBERHASIL: ${passed}/16 kumpulan uji aturan bisnis keuangan lulus 100% tanpa galat!`);
