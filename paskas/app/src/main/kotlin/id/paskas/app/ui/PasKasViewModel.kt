package id.paskas.app.ui

import androidx.lifecycle.ViewModel
import id.paskas.core.aicontract.DraftTransaction
import id.paskas.core.aicontract.DraftTxnKind
import id.paskas.core.aicontract.LocalAiDraftParser
import id.paskas.core.aicontract.confirmDraftToEvent
import id.paskas.core.eventlog.Event
import id.paskas.core.eventlog.EventTypes
import id.paskas.core.eventlog.HybridLogicalClock
import id.paskas.core.ledger.BudgetStatus
import id.paskas.core.ledger.DoubleEntryLedger
import id.paskas.core.ledger.LedgerProjection
import id.paskas.core.model.Account
import id.paskas.core.model.AccountType
import id.paskas.core.model.Budget
import id.paskas.core.model.CategoryRule
import id.paskas.core.model.Debt
import id.paskas.core.model.DebtDirection
import id.paskas.core.model.DebtStatus
import id.paskas.core.model.Goal
import id.paskas.core.model.ModuleKey
import id.paskas.core.model.TxnSource
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

data class PasKasUiState(
    val activeBookId: String = "book-personal",
    val activeBookName: String = "Pribadi",
    val accounts: Map<String, Account> = emptyMap(),
    val events: List<Event> = emptyList(),
    val projection: LedgerProjection = LedgerProjection(emptyMap(), emptyList()),
    val walletBalances: Map<String, Long> = emptyMap(),
    val totalIncomeMinor: Long = 0L,
    val totalExpenseMinor: Long = 0L,
    val budgets: List<Budget> = emptyList(),
    val budgetStatuses: List<BudgetStatus> = emptyList(),
    val debts: List<Debt> = emptyList(),
    val goals: List<Goal> = emptyList(),
    val learnedRules: List<CategoryRule> = emptyList(),
    val pendingDrafts: List<DraftTransaction> = emptyList(),
    val enabledModules: Map<ModuleKey, Boolean> = ModuleKey.entries.associateWith { it.enabledByDefault },
    val isBalanceMasked: Boolean = false,
    val lastErrorMessage: String? = null
)

/**
 * Deterministic StateFlow ViewModel enforcing SRP:
 * - All mutations append immutable Events ordered by HLC.
 * - All balances, budgets, and reports are derived from DoubleEntryLedger.project().
 * - AI drafts remain in pendingDrafts until explicitly confirmed by the user.
 */
class PasKasViewModel(
    private val hlc: HybridLogicalClock
) : ViewModel() {

    private var deviceSeq: Long = 0L
    private val _uiState = MutableStateFlow(createInitialState())
    val uiState: StateFlow<PasKasUiState> = _uiState.asStateFlow()

    private fun nextSeq(): Long {
        deviceSeq += 1
        return deviceSeq
    }

    fun recordExpense(
        walletAccountId: String,
        categoryAccountId: String,
        amountMinor: Long,
        note: String,
        occurredAtMs: Long = System.currentTimeMillis()
    ) {
        if (amountMinor <= 0L) {
            setError("Nominal pengeluaran harus lebih besar dari Rp 0")
            return
        }
        val state = _uiState.value
        val txnId = "txn-${UUID.randomUUID().toString().take(8)}"
        val payload = """{"txnId":"$txnId","kind":"EXPENSE","walletAccountId":"$walletAccountId","categoryAccountId":"$categoryAccountId","amountMinor":$amountMinor,"currency":"IDR","occurredAt":$occurredAtMs,"note":${escapeJson(note)}}"""
        appendEvent(EventTypes.TXN_CREATED, payload, occurredAtMs)
    }

    fun recordIncome(
        walletAccountId: String,
        categoryAccountId: String,
        amountMinor: Long,
        note: String,
        occurredAtMs: Long = System.currentTimeMillis()
    ) {
        if (amountMinor <= 0L) {
            setError("Nominal pemasukan harus lebih besar dari Rp 0")
            return
        }
        val txnId = "txn-${UUID.randomUUID().toString().take(8)}"
        val payload = """{"txnId":"$txnId","kind":"INCOME","walletAccountId":"$walletAccountId","categoryAccountId":"$categoryAccountId","amountMinor":$amountMinor,"currency":"IDR","occurredAt":$occurredAtMs,"note":${escapeJson(note)}}"""
        appendEvent(EventTypes.TXN_CREATED, payload, occurredAtMs)
    }

    fun recordTransfer(
        fromAccountId: String,
        toAccountId: String,
        amountMinor: Long,
        adminFeeMinor: Long = 0L,
        adminFeeCategoryAccountId: String? = "cat-admin",
        note: String = "Transfer Antar Dompet",
        occurredAtMs: Long = System.currentTimeMillis()
    ) {
        if (fromAccountId == toAccountId) {
            setError("Dompet asal dan tujuan tidak boleh sama")
            return
        }
        if (amountMinor <= 0L) {
            setError("Nominal transfer harus lebih besar dari Rp 0")
            return
        }
        val txnId = "txn-${UUID.randomUUID().toString().take(8)}"
        val feeField = if (adminFeeMinor > 0L && adminFeeCategoryAccountId != null) {
            ""","adminFeeMinor":$adminFeeMinor,"adminFeeCategoryAccountId":"$adminFeeCategoryAccountId""""
        } else ""
        val payload = """{"txnId":"$txnId","kind":"TRANSFER","fromAccountId":"$fromAccountId","toAccountId":"$toAccountId","amountMinor":$amountMinor$feeField,"currency":"IDR","occurredAt":$occurredAtMs,"note":${escapeJson(note)}}"""
        appendEvent(EventTypes.TXN_CREATED, payload, occurredAtMs)
    }

    fun voidTransaction(txnId: String) {
        appendEvent(EventTypes.TXN_VOIDED, """{"txnId":"$txnId"}""")
    }

    fun restoreTransaction(txnId: String) {
        appendEvent(EventTypes.TXN_RESTORED, """{"txnId":"$txnId"}""")
    }

    /**
     * Parses free-form text/voice/OCR input into unconfirmed DraftTransaction rows.
     * Never writes to the event log until confirmDraft() is called.
     */
    fun parseAiDraftsFromText(rawText: String, source: TxnSource = TxnSource.AI_TEXT) {
        val state = _uiState.value
        val parsed = LocalAiDraftParser.parseTextToDrafts(
            input = rawText,
            bookId = state.activeBookId,
            accounts = state.accounts.values.toList(),
            learnedRules = state.learnedRules,
            source = source
        )
        if (parsed.isEmpty()) {
            setError("Tidak ditemukan nominal uang pada teks. Contoh: 'kopi 25rb, parkir 5rb'")
            return
        }
        _uiState.update { it.copy(pendingDrafts = it.pendingDrafts + parsed, lastErrorMessage = null) }
    }

    fun confirmDraft(draftId: String) {
        val state = _uiState.value
        val draft = state.pendingDrafts.find { it.draftId == draftId } ?: return
        val confirmed = draft.copy(confirmed = true)
        val event = confirmDraftToEvent(
            draft = confirmed,
            deviceId = hlc.deviceId,
            deviceSeq = nextSeq(),
            hlc = hlc
        )
        _uiState.update { current ->
            val updatedEvents = current.events + event
            recomputeState(current.copy(
                events = updatedEvents,
                pendingDrafts = current.pendingDrafts.filterNot { it.draftId == draftId },
                lastErrorMessage = null
            ))
        }
    }

    fun discardDraft(draftId: String) {
        _uiState.update { current ->
            current.copy(pendingDrafts = current.pendingDrafts.filterNot { it.draftId == draftId })
        }
    }

    fun toggleModule(moduleKey: ModuleKey, enabled: Boolean) {
        _uiState.update { current ->
            current.copy(enabledModules = current.enabledModules + (moduleKey to enabled))
        }
    }

    fun togglePrivacyMask() {
        _uiState.update { it.copy(isBalanceMasked = !it.isBalanceMasked) }
    }

    fun clearError() {
        _uiState.update { it.copy(lastErrorMessage = null) }
    }

    private fun setError(message: String) {
        _uiState.update { it.copy(lastErrorMessage = message) }
    }

    private fun appendEvent(
        eventType: String,
        payloadJson: String,
        nowMs: Long = System.currentTimeMillis()
    ) {
        _uiState.update { current ->
            val event = Event(
                eventId = "ev-${UUID.randomUUID().toString().take(8)}",
                bookId = current.activeBookId,
                deviceId = hlc.deviceId,
                deviceSeq = nextSeq(),
                hlc = hlc.now(nowMs),
                eventType = eventType,
                payloadJson = payloadJson,
                createdAtMs = nowMs
            )
            recomputeState(current.copy(events = current.events + event, lastErrorMessage = null))
        }
    }

    private fun recomputeState(state: PasKasUiState): PasKasUiState {
        val projection = DoubleEntryLedger.project(state.accounts, state.events)
        val walletBalances = DoubleEntryLedger.computeWalletBalances(state.accounts, projection)
        val totalIncome = DoubleEntryLedger.computeTotalIncome(state.accounts, projection, 0L, Long.MAX_VALUE)
        val totalExpense = DoubleEntryLedger.computeTotalExpense(state.accounts, projection, 0L, Long.MAX_VALUE)
        val budgetStatuses = state.budgets.map { budget ->
            DoubleEntryLedger.computeBudgetStatus(budget, projection, 0L, Long.MAX_VALUE)
        }
        return state.copy(
            projection = projection,
            walletBalances = walletBalances,
            totalIncomeMinor = totalIncome,
            totalExpenseMinor = totalExpense,
            budgetStatuses = budgetStatuses
        )
    }

    private fun createInitialState(): PasKasUiState {
        val bookId = "book-personal"
        val accounts = listOf(
            Account("acc-bca", bookId, "BCA", AccountType.WALLET, "IDR", openingBalanceMinor = 4_500_000L),
            Account("acc-cash", bookId, "Tunai", AccountType.WALLET, "IDR", openingBalanceMinor = 650_000L),
            Account("acc-gopay", bookId, "GoPay", AccountType.WALLET, "IDR", openingBalanceMinor = 350_000L),
            Account("acc-cc-bca", bookId, "Kartu Kredit BCA", AccountType.CREDIT_CARD, "IDR", openingBalanceMinor = 0L, creditLimitMinor = 10_000_000L),
            Account("cat-makan", bookId, "Makan & Kopi", AccountType.EXPENSE_CAT, "IDR"),
            Account("cat-transport", bookId, "Transport & Parkir", AccountType.EXPENSE_CAT, "IDR"),
            Account("cat-tagihan", bookId, "Tagihan & Utilitas", AccountType.EXPENSE_CAT, "IDR"),
            Account("cat-admin", bookId, "Biaya Admin", AccountType.EXPENSE_CAT, "IDR"),
            Account("cat-gaji", bookId, "Gaji & Penghasilan", AccountType.INCOME_CAT, "IDR")
        ).associateBy { it.accountId }

        val budgets = listOf(
            Budget("bdg-makan", bookId, "cat-makan", "2026-11", 1_500_000L, "IDR"),
            Budget("bdg-transport", bookId, "cat-transport", "2026-11", 600_000L, "IDR"),
            Budget("bdg-tagihan", bookId, "cat-tagihan", "2026-11", 1_200_000L, "IDR")
        )

        val debts = listOf(
            Debt("debt-1", bookId, "Budi Santoso", DebtDirection.RECEIVABLE, 300_000L, 200_000L, "IDR", null, DebtStatus.OPEN, "Patungan futsal & makan")
        )

        val goals = listOf(
            Goal("goal-1", bookId, "Dana Darurat 6x", 30_000_000L, "IDR", null, "acc-bca")
        )

        val baseState = PasKasUiState(
            activeBookId = bookId,
            activeBookName = "Pribadi",
            accounts = accounts,
            budgets = budgets,
            debts = debts,
            goals = goals
        )
        return recomputeState(baseState)
    }

    private fun escapeJson(value: String): String =
        "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\""
}
