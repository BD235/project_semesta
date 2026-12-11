import {
  AccountType,
  BankNotificationParser,
  DebtAndSplitBillManager,
  DebtDirection,
  DebtStatus,
  DoubleEntryLedger,
  EventTypes,
  HybridLogicalClock,
  LocalAiDraftParser,
  MODULE_CATALOG,
  QuickEntryCalculator,
  TxnSource,
  confirmDraftToEvent,
  formatIdr,
} from './paskas-core.mjs';

/**
 * PasKas Interactive Local Web Dashboard Controller
 * Connects the responsive HTML/SVG UI to the deterministic PasKas Core Engine.
 */

const hlc = new HybridLogicalClock('web-local-01');
let deviceSeq = 0;
function nextSeq() {
  deviceSeq += 1;
  return deviceSeq;
}

const state = {
  activeBookId: 'book-personal',
  isMasked: false,
  entryKind: 'EXPENSE',
  accounts: {
    'acc-bca': {
      accountId: 'acc-bca',
      bookId: 'book-personal',
      name: 'BCA',
      type: AccountType.WALLET,
      currency: 'IDR',
      openingBalanceMinor: 6_500_000,
      isArchived: false,
    },
    'acc-cash': {
      accountId: 'acc-cash',
      bookId: 'book-personal',
      name: 'Tunai',
      type: AccountType.WALLET,
      currency: 'IDR',
      openingBalanceMinor: 750_000,
      isArchived: false,
    },
    'acc-gopay': {
      accountId: 'acc-gopay',
      bookId: 'book-personal',
      name: 'GoPay',
      type: AccountType.WALLET,
      currency: 'IDR',
      openingBalanceMinor: 420_000,
      isArchived: false,
    },
    'acc-cc-bca': {
      accountId: 'acc-cc-bca',
      bookId: 'book-personal',
      name: 'Kartu Kredit BCA',
      type: AccountType.CREDIT_CARD,
      currency: 'IDR',
      openingBalanceMinor: 0,
      creditLimitMinor: 10_000_000,
      isArchived: false,
    },
    'cat-makan': {
      accountId: 'cat-makan',
      bookId: 'book-personal',
      name: 'Makan & Kopi',
      type: AccountType.EXPENSE_CAT,
      currency: 'IDR',
      isArchived: false,
    },
    'cat-transport': {
      accountId: 'cat-transport',
      bookId: 'book-personal',
      name: 'Transport & Parkir',
      type: AccountType.EXPENSE_CAT,
      currency: 'IDR',
      isArchived: false,
    },
    'cat-tagihan': {
      accountId: 'cat-tagihan',
      bookId: 'book-personal',
      name: 'Tagihan & Utilitas',
      type: AccountType.EXPENSE_CAT,
      currency: 'IDR',
      isArchived: false,
    },
    'cat-admin': {
      accountId: 'cat-admin',
      bookId: 'book-personal',
      name: 'Biaya Admin',
      type: AccountType.EXPENSE_CAT,
      currency: 'IDR',
      isArchived: false,
    },
    'cat-gaji': {
      accountId: 'cat-gaji',
      bookId: 'book-personal',
      name: 'Gaji & Penghasilan',
      type: AccountType.INCOME_CAT,
      currency: 'IDR',
      isArchived: false,
    },
  },
  events: [],
  pendingDrafts: [],
  budgets: [
    {
      budgetId: 'bdg-makan',
      bookId: 'book-personal',
      categoryAccountId: 'cat-makan',
      periodKey: '2026-11',
      limitMinor: 1_500_000,
      currency: 'IDR',
      rollover: false,
    },
    {
      budgetId: 'bdg-transport',
      bookId: 'book-personal',
      categoryAccountId: 'cat-transport',
      periodKey: '2026-11',
      limitMinor: 500_000,
      currency: 'IDR',
      rollover: false,
    },
    {
      budgetId: 'bdg-tagihan',
      bookId: 'book-personal',
      categoryAccountId: 'cat-tagihan',
      periodKey: '2026-11',
      limitMinor: 1_200_000,
      currency: 'IDR',
      rollover: false,
    },
  ],
  goals: [
    {
      goalId: 'g-darurat',
      name: 'Dana Darurat (6x Pengeluaran)',
      targetMinor: 24_000_000,
      savedMinor: 9_600_000,
    },
    {
      goalId: 'g-mudik',
      name: 'Dana Tradisi THR & Mudik Lebaran',
      targetMinor: 7_500_000,
      savedMinor: 4_500_000,
    },
    {
      goalId: 'g-kurban',
      name: 'Tabungan Kurban Kambing',
      targetMinor: 3_500_000,
      savedMinor: 2_800_000,
    },
  ],
  debts: [
    {
      debtId: 'debt-1',
      bookId: 'book-personal',
      counterpartyName: 'Budi Santoso',
      direction: DebtDirection.RECEIVABLE,
      principalMinor: 300_000,
      remainingMinor: 200_000,
      currency: 'IDR',
      status: DebtStatus.OPEN,
      note: 'Patungan futsal & makan malam',
    },
    {
      debtId: 'debt-2',
      bookId: 'book-personal',
      counterpartyName: 'Dinda Lestari',
      direction: DebtDirection.RECEIVABLE,
      principalMinor: 150_000,
      remainingMinor: 150_000,
      currency: 'IDR',
      status: DebtStatus.OPEN,
      note: 'Titip beli kopi kantor',
    },
  ],
  enabledModules: Object.fromEntries(MODULE_CATALOG.map((m) => [m.key, m.enabledByDefault])),
  splitShares: DoubleEntryLedger.splitBillEqually(100_000, ['Andi', 'Budi', 'Citra']),
};

function seedInitialEvents() {
  const now = Date.now();
  const initialPayloads = [
    {
      txnId: 'txn-seed-1',
      kind: 'INCOME',
      walletAccountId: 'acc-bca',
      categoryAccountId: 'cat-gaji',
      amountMinor: 8_500_000,
      currency: 'IDR',
      occurredAt: now - 3600_000 * 48,
      note: 'Gaji Bulanan November',
      source: TxnSource.MANUAL,
    },
    {
      txnId: 'txn-seed-2',
      kind: 'EXPENSE',
      walletAccountId: 'acc-bca',
      categoryAccountId: 'cat-makan',
      amountMinor: 425_000,
      currency: 'IDR',
      occurredAt: now - 3600_000 * 24,
      note: 'Belanja bahan makanan mingguan',
      source: TxnSource.MANUAL,
    },
    {
      txnId: 'txn-seed-3',
      kind: 'EXPENSE',
      walletAccountId: 'acc-gopay',
      categoryAccountId: 'cat-transport',
      amountMinor: 115_000,
      currency: 'IDR',
      occurredAt: now - 3600_000 * 12,
      note: 'GoRide & Parkir Stasiun',
      source: TxnSource.MANUAL,
    },
    {
      txnId: 'txn-seed-4',
      kind: 'EXPENSE',
      walletAccountId: 'acc-cc-bca',
      categoryAccountId: 'cat-tagihan',
      amountMinor: 650_000,
      currency: 'IDR',
      occurredAt: now - 3600_000 * 6,
      note: 'Tagihan Internet Fiber & Listrik',
      source: TxnSource.MANUAL,
    },
    {
      txnId: 'txn-seed-5',
      kind: 'TRANSFER',
      fromAccountId: 'acc-bca',
      toAccountId: 'acc-cash',
      amountMinor: 500_000,
      adminFeeMinor: 0,
      currency: 'IDR',
      occurredAt: now - 3600_000 * 2,
      note: 'Tarik Tunai ATM BCA',
      source: TxnSource.MANUAL,
    },
  ];

  for (const p of initialPayloads) {
    state.events.push({
      eventId: `ev-${p.txnId}`,
      bookId: state.activeBookId,
      deviceId: hlc.deviceId,
      deviceSeq: nextSeq(),
      hlc: hlc.now(p.occurredAt),
      eventType: EventTypes.TXN_CREATED,
      payloadJson: JSON.stringify(p),
      createdAtMs: p.occurredAt,
    });
  }
}

function showAlert(msg) {
  const banner = document.getElementById('alertBanner');
  const text = document.getElementById('alertMessage');
  text.textContent = msg;
  banner.classList.remove('hidden');
}

function hideAlert() {
  document.getElementById('alertBanner').classList.add('hidden');
}

function appendEvent(eventType, payloadObj) {
  const now = Date.now();
  state.events.push({
    eventId: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
    bookId: state.activeBookId,
    deviceId: hlc.deviceId,
    deviceSeq: nextSeq(),
    hlc: hlc.now(now),
    eventType,
    payloadJson: JSON.stringify(payloadObj),
    createdAtMs: now,
  });
  hideAlert();
  renderAll();
}

function renderAll() {
  const projection = DoubleEntryLedger.project(state.accounts, state.events);
  const walletBalances = DoubleEntryLedger.computeWalletBalances(state.accounts, projection);
  const totalIncome = DoubleEntryLedger.computeTotalIncome(state.accounts, projection);
  const totalExpense = DoubleEntryLedger.computeTotalExpense(state.accounts, projection);

  // Check zero-sum double-entry invariant across all postings
  const totalPostingSum = projection.postings.reduce((acc, p) => acc + p.amountMinor, 0);

  // Liquid wallet balance vs Net Worth
  let liquidCash = 0;
  let ccDebt = 0;
  for (const acc of Object.values(state.accounts)) {
    const bal = walletBalances[acc.accountId] || 0;
    if (acc.type === AccountType.WALLET) liquidCash += bal;
    if (acc.type === AccountType.CREDIT_CARD && bal < 0) ccDebt += Math.abs(bal);
  }
  const openReceivables = state.debts
    .filter((d) => d.status === DebtStatus.OPEN && d.direction === DebtDirection.RECEIVABLE)
    .reduce((acc, d) => acc + d.remainingMinor, 0);
  const netWorth = liquidCash + openReceivables - ccDebt;

  document.getElementById('heroLiquidBalance').textContent = formatIdr(liquidCash, state.isMasked);
  document.getElementById('heroNetWorth').textContent = formatIdr(netWorth, state.isMasked);
  document.getElementById('heroIncome').textContent = formatIdr(totalIncome, state.isMasked);
  document.getElementById('heroExpense').textContent = formatIdr(totalExpense, state.isMasked);
  document.getElementById('heroNetCashflow').textContent = formatIdr(
    totalIncome - totalExpense,
    state.isMasked
  );

  const invEl = document.getElementById('invariantStatusText');
  invEl.textContent =
    totalPostingSum === 0
      ? `✓ Buku besar seimbang (Σ Posting = 0 dari ${projection.postings.length} baris)`
      : `⚠ Galat Invariansi: Σ Posting = ${totalPostingSum}`;

  renderWallets(walletBalances);
  renderCategoryChart(projection, totalExpense);
  renderRecentTransactions(projection);
  renderSmartInsights(projection, totalExpense);
  renderSelectOptions();
  renderPendingDrafts();
  renderLedgerTable(projection);
  renderBudgetsAndGoals(projection, liquidCash);
  renderSocialAndUmkm();
  renderModulesAndEventLog();
}

function renderWallets(walletBalances) {
  const container = document.getElementById('walletCardsList');
  const wallets = Object.values(state.accounts).filter(
    (a) => a.type === AccountType.WALLET || a.type === AccountType.CREDIT_CARD
  );

  container.innerHTML = wallets
    .map((acc) => {
      const bal = walletBalances[acc.accountId] || 0;
      const isCc = acc.type === AccountType.CREDIT_CARD;
      const subText = isCc
        ? `Kartu Kredit • Sisa Limit: ${formatIdr(
            DoubleEntryLedger.computeCreditCardRemainingLimit(acc, bal),
            state.isMasked
          )}`
        : `Dompet • Saldo Awal: ${formatIdr(acc.openingBalanceMinor, state.isMasked)}`;
      const colorClass = bal < 0 ? 'text-expense' : '';
      return `
        <div class="wallet-item">
          <div>
            <div class="wallet-name">${acc.name}</div>
            <div class="wallet-meta">${subText}</div>
          </div>
          <div class="wallet-balance tabular-nums ${colorClass}">
            ${formatIdr(bal, state.isMasked)}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderCategoryChart(projection, totalExpense) {
  const container = document.getElementById('categoryChartContainer');
  const expenseCats = Object.values(state.accounts).filter(
    (a) => a.type === AccountType.EXPENSE_CAT
  );
  const totalsByCat = {};
  for (const cat of expenseCats) totalsByCat[cat.accountId] = 0;

  for (const p of projection.postings) {
    const txn = projection.transactions[p.txnId];
    if (txn && !txn.isVoided && totalsByCat[p.accountId] !== undefined) {
      totalsByCat[p.accountId] += p.amountMinor;
    }
  }

  const palette = ['#0f766e', '#0284c7', '#d97706', '#7c3aed'];
  const rows = expenseCats.map((cat, idx) => {
    const amount = totalsByCat[cat.accountId] || 0;
    const pct = totalExpense > 0 ? Math.round((amount * 100) / totalExpense) : 0;
    const color = palette[idx % palette.length];
    return `
      <div style="margin-bottom: 12px;">
        <div style="display:flex; justify-content:space-between; font-size:0.84rem; font-weight:600;">
          <span>${cat.name}</span>
          <span class="tabular-nums">${formatIdr(amount, state.isMasked)} (${pct}%)</span>
        </div>
        <svg width="100%" height="10" style="margin-top:4px; border-radius:99px; background:#f1f5f9;">
          <rect x="0" y="0" width="${pct}%" height="10" rx="5" fill="${color}"></rect>
        </svg>
      </div>
    `;
  });

  container.innerHTML = rows.join('');
}

function renderRecentTransactions(projection) {
  const container = document.getElementById('recentTxnList');
  const sorted = Object.values(projection.transactions)
    .sort((a, b) => b.occurredAtMs - a.occurredAtMs)
    .slice(0, 5);

  container.innerHTML = sorted
    .map((txn) => {
      const txnPostings = projection.postings.filter((p) => p.txnId === txn.txnId);
      const displayAmount =
        txnPostings.find((p) => p.amountMinor > 0)?.amountMinor || 0;
      const badge =
        txn.kind === 'INCOME'
          ? 'text-income'
          : txn.kind === 'TRANSFER'
          ? ''
          : 'text-expense';
      const prefix = txn.kind === 'INCOME' ? '+' : txn.kind === 'EXPENSE' ? '-' : '⇄ ';
      return `
        <div class="wallet-item ${txn.isVoided ? 'row-voided' : ''}">
          <div>
            <div class="wallet-name">${txn.isVoided ? '[VOID] ' : ''}${txn.note || txn.txnId}</div>
            <div class="wallet-meta">${txn.kind} • Sumber: ${txn.source}</div>
          </div>
          <div class="wallet-balance tabular-nums ${badge}">
            ${prefix}${formatIdr(displayAmount, state.isMasked)}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderSmartInsights(projection, totalExpense) {
  const box = document.getElementById('smartInsightsBox');
  const budgetStatuses = state.budgets.map((b) =>
    DoubleEntryLedger.computeBudgetStatus(b, projection)
  );
  const insights = [
    `<div class="wallet-item">
      <div>
        <div class="wallet-name">Proteksi Transfer Antar Dompet Aktif</div>
        <div class="wallet-meta">Tarik tunai ATM &amp; pindah saldo tidak menggelembungkan laporan pengeluaran.</div>
      </div>
    </div>`,
  ];

  for (const st of budgetStatuses) {
    const catName = state.accounts[st.budget.categoryAccountId]?.name || '';
    if (st.percentageUsed >= 80) {
      insights.push(`
        <div class="wallet-item">
          <div>
            <div class="wallet-name text-warning">Peringatan Anggaran: ${catName} (${st.percentageUsed}%)</div>
            <div class="wallet-meta">Sisa anggaran periode ini: ${formatIdr(st.remainingMinor, state.isMasked)}</div>
          </div>
        </div>
      `);
    }
  }

  insights.push(`
    <div class="wallet-item">
      <div>
        <div class="wallet-name">Total Pengeluaran Terkini: ${formatIdr(totalExpense, state.isMasked)}</div>
        <div class="wallet-meta">Semua angka dihitung dari SQL/Ledger deterministik, bukan estimasi AI.</div>
      </div>
    </div>
  `);

  box.innerHTML = insights.join('');
}

function renderSelectOptions() {
  const wallets = Object.values(state.accounts).filter(
    (a) => a.type === AccountType.WALLET || a.type === AccountType.CREDIT_CARD
  );
  const cats = Object.values(state.accounts).filter((a) =>
    state.entryKind === 'INCOME'
      ? a.type === AccountType.INCOME_CAT
      : a.type === AccountType.EXPENSE_CAT
  );

  const walletSelect = document.getElementById('entryWalletSelect');
  const toWalletSelect = document.getElementById('entryToWalletSelect');
  const reconSelect = document.getElementById('reconWalletSelect');
  const catSelect = document.getElementById('entryCategorySelect');

  const prevWallet = walletSelect.value;
  const prevToWallet = toWalletSelect.value;
  const prevRecon = reconSelect.value;

  const walletOptionsHtml = wallets
    .map((w) => `<option value="${w.accountId}">${w.name}</option>`)
    .join('');

  walletSelect.innerHTML = walletOptionsHtml;
  toWalletSelect.innerHTML = walletOptionsHtml;
  reconSelect.innerHTML = walletOptionsHtml;

  if (prevWallet) walletSelect.value = prevWallet;
  if (prevToWallet) toWalletSelect.value = prevToWallet;
  else if (wallets[1]) toWalletSelect.value = wallets[1].accountId;
  if (prevRecon) reconSelect.value = prevRecon;

  catSelect.innerHTML = cats
    .map((c) => `<option value="${c.accountId}">${c.name}</option>`)
    .join('');
}

function renderPendingDrafts() {
  const count = state.pendingDrafts.length;
  const badge = document.getElementById('draftBadge');
  document.getElementById('pendingDraftCount').textContent = String(count);

  if (count > 0) {
    badge.textContent = String(count);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  const list = document.getElementById('pendingDraftsList');
  if (count === 0) {
    list.innerHTML = `<div class="panel-desc">Belum ada draf. Gunakan kotak teks AI di atas untuk mengurai multi-transaksi.</div>`;
    return;
  }

  list.innerHTML = state.pendingDrafts
    .map((d) => {
      const walletName = state.accounts[d.walletAccountId]?.name || d.walletAccountId;
      const catName = state.accounts[d.categoryAccountId]?.name || d.categoryAccountId;
      return `
        <div class="draft-card">
          <div>
            <div class="wallet-name">[DRAF ${d.source}] ${d.note}</div>
            <div class="wallet-meta">Dompet: <strong>${walletName}</strong> &bull; Kategori: <strong>${catName}</strong> &bull; Nominal: <strong class="tabular-nums">${formatIdr(d.amountMinor)}</strong></div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-outline" data-discard-draft="${d.draftId}">Batal</button>
            <button type="button" class="btn btn-sm btn-primary" data-confirm-draft="${d.draftId}">Konfirmasi</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderLedgerTable(projection) {
  const tbody = document.getElementById('ledgerTableBody');
  const query = document.getElementById('historySearchInput').value.trim().toLowerCase();
  const kindFilter = document.getElementById('historyFilterKind').value;

  const txns = Object.values(projection.transactions)
    .filter((t) => {
      if (kindFilter === 'VOIDED' && !t.isVoided) return false;
      if (kindFilter !== 'ALL' && kindFilter !== 'VOIDED' && t.kind !== kindFilter) return false;
      if (query && !`${t.note} ${t.txnId}`.toLowerCase().includes(query)) return false;
      return true;
    })
    .sort((a, b) => b.occurredAtMs - a.occurredAtMs);

  tbody.innerHTML = txns
    .map((txn) => {
      const postings = projection.postings.filter((p) => p.txnId === txn.txnId);
      const chips = postings
        .map((p) => {
          const accName = state.accounts[p.accountId]?.name || p.accountId;
          const sign = p.amountMinor > 0 ? '+' : '';
          return `<span class="posting-chip">${accName}: ${sign}${p.amountMinor.toLocaleString('id-ID')}</span>`;
        })
        .join('');
      const primaryAmount =
        postings.find((p) => p.amountMinor > 0)?.amountMinor || 0;
      const dateStr = new Date(txn.occurredAtMs).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

      const actionBtn = txn.isVoided
        ? `<button type="button" class="btn btn-sm btn-outline" data-restore-txn="${txn.txnId}">Pulihkan</button>`
        : `<button type="button" class="btn btn-sm btn-danger-ghost" data-void-txn="${txn.txnId}">Void</button>`;

      return `
        <tr class="${txn.isVoided ? 'row-voided' : ''}">
          <td>
            <div>${dateStr}</div>
            <div class="wallet-meta">${txn.updatedHlc.slice(0, 20)}</div>
          </td>
          <td>
            <div class="wallet-name">${txn.isVoided ? '[VOID] ' : ''}${txn.note || txn.txnId}</div>
            <div class="wallet-meta">ID: ${txn.txnId} &bull; ${txn.source}</div>
          </td>
          <td><span class="tag-badge">${txn.kind}</span></td>
          <td>${chips}</td>
          <td class="text-right tabular-nums" style="font-weight:700;">${formatIdr(primaryAmount, state.isMasked)}</td>
          <td class="text-right">${actionBtn}</td>
        </tr>
      `;
    })
    .join('');
}

function renderBudgetsAndGoals(projection, liquidCash) {
  const budgetContainer = document.getElementById('budgetCardsList');
  const statuses = state.budgets.map((b) =>
    DoubleEntryLedger.computeBudgetStatus(b, projection)
  );

  budgetContainer.innerHTML = statuses
    .map((st) => {
      const catName = state.accounts[st.budget.categoryAccountId]?.name || '';
      const widthPct = Math.min(100, st.percentageUsed);
      return `
        <div class="wallet-item" style="flex-direction:column; align-items:stretch;">
          <div style="display:flex; justify-content:space-between;">
            <span class="wallet-name">${catName}</span>
            <span class="tabular-nums" style="font-weight:700;">${st.percentageUsed}% (${st.alertLevel})</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${st.alertLevel}" style="width:${widthPct}%"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:#475569;">
            <span>Terpakai: ${formatIdr(st.spentMinor, state.isMasked)}</span>
            <span>Batas: ${formatIdr(st.budget.limitMinor, state.isMasked)}</span>
          </div>
        </div>
      `;
    })
    .join('');

  const goalsContainer = document.getElementById('goalsList');
  goalsContainer.innerHTML = state.goals
    .map((g) => {
      const pct = Math.min(100, Math.floor((g.savedMinor * 100) / g.targetMinor));
      return `
        <div class="wallet-item" style="flex-direction:column; align-items:stretch;">
          <div style="display:flex; justify-content:space-between;">
            <span class="wallet-name">${g.name}</span>
            <span class="tabular-nums" style="font-weight:700;">${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill GREEN" style="width:${pct}%"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:#475569;">
            <span>Terkumpul: ${formatIdr(g.savedMinor, state.isMasked)}</span>
            <span>Target: ${formatIdr(g.targetMinor, state.isMasked)}</span>
          </div>
        </div>
      `;
    })
    .join('');

  // Deterministic Zakat Maal 2.5% calculation
  const nisab = Number.parseInt(document.getElementById('zakatNisabInput').value, 10) || 110_000_000;
  const totalSavings = liquidCash + state.goals.reduce((a, g) => a + g.savedMinor, 0);
  const zakatMinor = totalSavings >= nisab ? Math.floor((totalSavings * 25) / 1000) : 0;
  document.getElementById('zakatResultBox').textContent =
    zakatMinor > 0
      ? `${formatIdr(zakatMinor)} (Wajib Zakat)`
      : `Rp 0 (Aset likuid ${formatIdr(totalSavings)} di bawah Nisab)`;
}

function renderSocialAndUmkm() {
  // Split Bill Result
  const splitBox = document.getElementById('splitBillResult');
  splitBox.innerHTML = Object.entries(state.splitShares)
    .map(
      ([person, share], idx) => `
      <div class="wallet-item">
        <div>
          <span class="wallet-name">${person}</span>
          ${idx === 0 ? '<span class="tag-badge" style="margin-left:6px;">+Sisa Pembulatan</span>' : ''}
        </div>
        <div class="wallet-balance tabular-nums">${formatIdr(share)}</div>
      </div>
    `
    )
    .join('');

  // Debts & WhatsApp Reminder Generator
  const debtsBox = document.getElementById('debtsList');
  debtsBox.innerHTML = state.debts
    .map(
      (d) => `
      <div class="wallet-item" style="flex-direction:column; align-items:stretch; gap:8px;">
        <div style="display:flex; justify-content:space-between;">
          <div>
            <div class="wallet-name">${d.counterpartyName} (${d.status})</div>
            <div class="wallet-meta">${d.note} &bull; Pokok: ${formatIdr(d.principalMinor)}</div>
          </div>
          <div class="wallet-balance tabular-nums">Sisa: ${formatIdr(d.remainingMinor)}</div>
        </div>
        <div class="btn-row">
          ${
            d.remainingMinor > 0
              ? `<button type="button" class="btn btn-sm btn-primary" data-pay-debt="${d.debtId}">Catat Cicilan Rp 50.000</button>`
              : ''
          }
          <button type="button" class="btn btn-sm btn-outline" data-wa-debt="${d.debtId}" data-wa-tone="SOPAN">WA Sopan</button>
          <button type="button" class="btn btn-sm btn-outline" data-wa-debt="${d.debtId}" data-wa-tone="SANTAI">WA Santai</button>
          <button type="button" class="btn btn-sm btn-outline" data-wa-debt="${d.debtId}" data-wa-tone="TEGAS">WA Tegas</button>
        </div>
      </div>
    `
    )
    .join('');

  // Avalanche vs Snowball simulator
  const sim = DebtAndSplitBillManager.compareAvalancheVsSnowball(
    [
      {
        id: '1',
        name: 'PayLater (Bunga 36%/thn)',
        balanceMinor: 3_000_000,
        annualInterestBps: 3600,
        minimumMonthlyPaymentMinor: 300_000,
      },
      {
        id: '2',
        name: 'Kartu Kredit (Bunga 21%/thn)',
        balanceMinor: 5_000_000,
        annualInterestBps: 2100,
        minimumMonthlyPaymentMinor: 500_000,
      },
      {
        id: '3',
        name: 'Pinjaman Koperasi (Bunga 9%/thn)',
        balanceMinor: 1_500_000,
        annualInterestBps: 900,
        minimumMonthlyPaymentMinor: 150_000,
      },
    ],
    1_500_000
  );

  document.getElementById('payoffSimContainer').innerHTML = [sim.avalanche, sim.snowball]
    .map(
      (res) => `
      <div class="wallet-item" style="flex-direction:column; align-items:flex-start; gap:6px;">
        <div class="wallet-name">${res.strategyName}</div>
        <div class="wallet-meta">Estimasi Lunas: <strong>${res.estimatedMonths} bulan</strong></div>
        <div class="wallet-meta">Total Bunga Dibayar: <strong class="tabular-nums">${formatIdr(res.totalInterestPaidMinor)}</strong></div>
        <div class="wallet-meta">Urutan: ${res.orderedPayoffNames.join(' → ')}</div>
      </div>
    `
    )
    .join('');

  // UMKM POS & COGS Net Profit Summary
  const grossSales = 45 * 22_000; // 45 cups Es Kopi Susu @ Rp 22.000
  const totalCogs = 45 * 9_500; // HPP @ Rp 9.500
  const opEx = 120_000; // Es batu & kemasan
  const netProfit = grossSales - totalCogs - opEx;

  document.getElementById('umkmPosContainer').innerHTML = `
    <div class="wallet-list">
      <div class="wallet-item">
        <span>Penjualan Hari Ini (45x Es Kopi Susu Gula Aren @ Rp 22.000)</span>
        <strong class="tabular-nums">${formatIdr(grossSales)}</strong>
      </div>
      <div class="wallet-item">
        <span>Total HPP / Modal Bahan Baku (45x @ Rp 9.500)</span>
        <strong class="tabular-nums text-expense">-${formatIdr(totalCogs)}</strong>
      </div>
      <div class="wallet-item">
        <span>Biaya Operasional Harian</span>
        <strong class="tabular-nums text-expense">-${formatIdr(opEx)}</strong>
      </div>
      <div class="wallet-item" style="background:var(--emerald-50); border-color:var(--emerald-100);">
        <span class="wallet-name">Laba Bersih UMKM Hari Ini (Setelah HPP)</span>
        <strong class="wallet-balance tabular-nums text-income">${formatIdr(netProfit)}</strong>
      </div>
    </div>
  `;
}

function renderModulesAndEventLog() {
  const modContainer = document.getElementById('moduleSwitchesList');
  modContainer.innerHTML = MODULE_CATALOG.map((m) => {
    const checked = state.enabledModules[m.key] ? 'checked' : '';
    const disabled = m.core ? 'disabled' : '';
    return `
      <div class="module-item">
        <div>
          <div class="wallet-name">${m.name}</div>
          <div class="wallet-meta">${m.category} &bull; <code>${m.key}</code></div>
        </div>
        <input type="checkbox" data-toggle-module="${m.key}" ${checked} ${disabled} />
      </div>
    `;
  }).join('');

  const logBox = document.getElementById('eventLogInspector');
  logBox.innerHTML = [...state.events]
    .reverse()
    .map(
      (ev) => `
      <div class="event-log-entry">
        <div><strong>#${ev.deviceSeq} ${ev.eventType}</strong> &bull; HLC: <code>${ev.hlc}</code></div>
        <div style="color:#475569; margin-top:2px;">${ev.payloadJson}</div>
      </div>
    `
    )
    .join('');
}

// Event Listeners Setup
function bindUiEvents() {
  // Navigation Tabs
  document.getElementById('mainNav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    switchTab(btn.dataset.tab);
  });

  document.getElementById('quickAddTopBtn').addEventListener('click', () => switchTab('entry'));
  document.getElementById('viewAllHistoryBtn').addEventListener('click', () => switchTab('history'));
  document.getElementById('openReconcileBtn').addEventListener('click', () => switchTab('history'));
  document.getElementById('closeAlertBtn').addEventListener('click', hideAlert);

  // Privacy Mask
  document.getElementById('toggleMaskBtn').addEventListener('click', () => {
    state.isMasked = !state.isMasked;
    document.getElementById('maskBtnLabel').textContent = state.isMasked
      ? 'Tampilkan Saldo'
      : 'Sembunyikan Saldo';
    renderAll();
  });

  // Segmented Transaction Kind
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.entryKind = btn.dataset.kind;

      const isTransfer = state.entryKind === 'TRANSFER';
      document.getElementById('entryCategoryGroup').classList.toggle('hidden', isTransfer);
      document.getElementById('entryToWalletGroup').classList.toggle('hidden', !isTransfer);
      document.getElementById('entryAdminFeeGroup').classList.toggle('hidden', !isTransfer);
      document.getElementById('entryWalletLabel').textContent = isTransfer
        ? 'Dompet Asal'
        : 'Dompet';
      renderSelectOptions();
    });
  });

  // Built-in Calculator Live Preview
  const exprInput = document.getElementById('entryAmountExpr');
  exprInput.addEventListener('input', () => {
    const val = QuickEntryCalculator.evaluateExpressionMinor(exprInput.value);
    document.getElementById('calcPreviewValue').textContent = formatIdr(val);
  });

  // Quick Entry Form Submit
  document.getElementById('quickEntryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amountMinor = QuickEntryCalculator.evaluateExpressionMinor(exprInput.value);
    if (amountMinor <= 0) {
      showAlert('Nominal transaksi harus lebih besar dari Rp 0.');
      return;
    }

    const walletId = document.getElementById('entryWalletSelect').value;
    const categoryId = document.getElementById('entryCategorySelect').value;
    const toWalletId = document.getElementById('entryToWalletSelect').value;
    const adminFeeMinor =
      Number.parseInt(document.getElementById('entryAdminFee').value, 10) || 0;
    const note =
      document.getElementById('entryNote').value.trim() ||
      (state.entryKind === 'TRANSFER' ? 'Transfer Antar Dompet' : 'Transaksi Manual');

    if (state.entryKind === 'TRANSFER' && walletId === toWalletId) {
      showAlert('Dompet asal dan dompet tujuan tidak boleh sama.');
      return;
    }

    const txnId = `txn-${Date.now()}`;
    appendEvent(EventTypes.TXN_CREATED, {
      txnId,
      kind: state.entryKind,
      walletAccountId: walletId,
      fromAccountId: walletId,
      toAccountId: toWalletId,
      categoryAccountId: categoryId,
      amountMinor,
      adminFeeMinor: state.entryKind === 'TRANSFER' ? adminFeeMinor : 0,
      adminFeeCategoryAccountId:
        state.entryKind === 'TRANSFER' && adminFeeMinor > 0 ? 'cat-admin' : null,
      currency: 'IDR',
      occurredAt: Date.now(),
      note,
      source: TxnSource.MANUAL,
    });

    exprInput.value = '';
    document.getElementById('entryNote').value = '';
    document.getElementById('calcPreviewValue').textContent = 'Rp 0';
  });

  // AI Multi-Transaction Parser
  document.getElementById('parseAiTextBtn').addEventListener('click', () => {
    const raw = document.getElementById('aiRawInput').value.trim();
    if (!raw) return;
    const drafts = LocalAiDraftParser.parseTextToDrafts({
      input: raw,
      bookId: state.activeBookId,
      accounts: Object.values(state.accounts),
    });
    if (drafts.length === 0) {
      showAlert('Tidak ditemukan nominal uang pada teks. Contoh: "kopi 25rb, parkir goceng"');
      return;
    }
    state.pendingDrafts.push(...drafts);
    renderPendingDrafts();
  });

  // Simulate Bank Notification
  document.getElementById('simulateBankNotifBtn').addEventListener('click', () => {
    const notifDraft = BankNotificationParser.parseNotification({
      packageName: 'com.bca',
      title: 'BCA mobile',
      body: 'Transaksi QRIS Rp 45.000 di Kopi Kenangan berhasil',
      bookId: state.activeBookId,
      accounts: Object.values(state.accounts),
    });
    if (notifDraft) {
      state.pendingDrafts.push(notifDraft);
      renderPendingDrafts();
    }
  });

  // Confirm All Drafts
  document.getElementById('confirmAllDraftsBtn').addEventListener('click', () => {
    for (const draft of state.pendingDrafts) {
      const event = confirmDraftToEvent(
        { ...draft, confirmed: true },
        hlc.deviceId,
        nextSeq(),
        hlc
      );
      state.events.push(event);
    }
    state.pendingDrafts = [];
    renderAll();
  });

  // Draft Single Confirm / Discard
  document.getElementById('pendingDraftsList').addEventListener('click', (e) => {
    const confirmBtn = e.target.closest('[data-confirm-draft]');
    if (confirmBtn) {
      const id = confirmBtn.dataset.confirmDraft;
      const draft = state.pendingDrafts.find((d) => d.draftId === id);
      if (draft) {
        const ev = confirmDraftToEvent(
          { ...draft, confirmed: true },
          hlc.deviceId,
          nextSeq(),
          hlc
        );
        state.events.push(ev);
        state.pendingDrafts = state.pendingDrafts.filter((d) => d.draftId !== id);
        renderAll();
      }
      return;
    }

    const discardBtn = e.target.closest('[data-discard-draft]');
    if (discardBtn) {
      const id = discardBtn.dataset.discardDraft;
      state.pendingDrafts = state.pendingDrafts.filter((d) => d.draftId !== id);
      renderPendingDrafts();
    }
  });

  // History Search, Filter, Void/Restore & Export CSV
  document.getElementById('historySearchInput').addEventListener('input', renderAll);
  document.getElementById('historyFilterKind').addEventListener('change', renderAll);

  document.getElementById('ledgerTableBody').addEventListener('click', (e) => {
    const voidBtn = e.target.closest('[data-void-txn]');
    if (voidBtn) {
      appendEvent(EventTypes.TXN_VOIDED, { txnId: voidBtn.dataset.voidTxn });
      return;
    }
    const restoreBtn = e.target.closest('[data-restore-txn]');
    if (restoreBtn) {
      appendEvent(EventTypes.TXN_RESTORED, { txnId: restoreBtn.dataset.restoreTxn });
    }
  });

  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const projection = DoubleEntryLedger.project(state.accounts, state.events);
    const lines = ['txn_id,occurred_at,status,kind,note,account_id,amount_minor,currency'];
    for (const p of projection.postings) {
      const t = projection.transactions[p.txnId];
      lines.push(
        `${t.txnId},${new Date(t.occurredAtMs).toISOString()},${
          t.isVoided ? 'VOIDED' : 'ACTIVE'
        },${t.kind},"${(t.note || '').replace(/"/g, '""')}",${p.accountId},${p.amountMinor},${p.currency}`
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paskas-ledger-${state.activeBookId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Wallet Reconciliation Form
  document.getElementById('reconcileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const walletId = document.getElementById('reconWalletSelect').value;
    const actualMinor = Number.parseInt(
      document.getElementById('reconActualAmount').value,
      10
    );
    if (!Number.isSafeInteger(actualMinor)) return;

    const projection = DoubleEntryLedger.project(state.accounts, state.events);
    const balances = DoubleEntryLedger.computeWalletBalances(state.accounts, projection);
    const currentBal = balances[walletId] || 0;
    const delta = actualMinor - currentBal;
    if (delta === 0) {
      showAlert('Saldo dompet sudah sesuai dengan saldo nyata (selisih Rp 0).');
      return;
    }

    appendEvent(EventTypes.TXN_CREATED, {
      txnId: `recon-${Date.now()}`,
      kind: delta > 0 ? 'INCOME' : 'EXPENSE',
      walletAccountId: walletId,
      categoryAccountId: delta > 0 ? 'cat-gaji' : 'cat-admin',
      amountMinor: Math.abs(delta),
      currency: 'IDR',
      occurredAt: Date.now(),
      note: 'Penyesuaian Rekonsiliasi Saldo Dompet',
      source: TxnSource.MANUAL,
    });
    document.getElementById('reconActualAmount').value = '';
  });

  // Zakat Nisab Input
  document.getElementById('zakatNisabInput').addEventListener('input', renderAll);

  // Split Bill Form
  document.getElementById('splitBillForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const total = Number.parseInt(document.getElementById('splitTotalInput').value, 10);
    const people = document
      .getElementById('splitParticipantsInput')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (total <= 0 || people.length === 0) return;
    state.splitShares = DoubleEntryLedger.splitBillEqually(total, people);
    renderSocialAndUmkm();
  });

  // Debt Partial Payment & WhatsApp Reminder Generator
  document.getElementById('debtsList').addEventListener('click', (e) => {
    const payBtn = e.target.closest('[data-pay-debt]');
    if (payBtn) {
      const id = payBtn.dataset.payDebt;
      state.debts = state.debts.map((d) => {
        if (d.debtId !== id) return d;
        const payAmount = Math.min(50_000, d.remainingMinor);
        return DoubleEntryLedger.applyDebtPayment(d, payAmount);
      });
      renderAll();
      return;
    }

    const waBtn = e.target.closest('[data-wa-debt]');
    if (waBtn) {
      const debt = state.debts.find((d) => d.debtId === waBtn.dataset.waDebt);
      if (!debt) return;
      const draftMsg = DebtAndSplitBillManager.buildWhatsAppReminderDraft(
        debt,
        waBtn.dataset.waTone,
        formatIdr(debt.remainingMinor),
        'BCA 1234567890'
      );
      document.getElementById('waReminderText').value = draftMsg;
      document.getElementById('waReminderBox').classList.remove('hidden');
    }
  });

  // Module Toggles
  document.getElementById('moduleSwitchesList').addEventListener('change', (e) => {
    const chk = e.target.closest('[data-toggle-module]');
    if (!chk) return;
    state.enabledModules[chk.dataset.toggleModule] = chk.checked;
  });
}

function switchTab(tabId) {
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabId}`);
    panel.classList.toggle('active', panel.id === `tab-${tabId}`);
  });
}

seedInitialEvents();
bindUiEvents();
renderAll();
