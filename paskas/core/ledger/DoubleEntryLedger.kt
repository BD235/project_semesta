package id.paskas.core.ledger

import id.paskas.core.eventlog.Event
import id.paskas.core.eventlog.EventTypes
import id.paskas.core.model.*
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

@Serializable
data class TxnPayload(
    val kind: TxnKind,
    @SerialName("occurred_at_ms") val occurredAtMs: Long,
    val note: String = "",
    val source: TxnSource = TxnSource.MANUAL,
    val confidence: Double? = null,
    @SerialName("attachment_path") val attachmentPath: String? = null,
    @SerialName("merchant_key") val merchantKey: String? = null,
    val postings: List<Posting>,
)

@Serializable
data class AccountPayload(
    val kind: AccountKind,
    @SerialName("wallet_type") val walletType: WalletType? = null,
    val name: String,
    @SerialName("parent_id") val parentId: String? = null,
    val icon: String? = null,
    val color: String? = null,
    @SerialName("currency_code") val currencyCode: String = "IDR",
    @SerialName("opening_balance_minor") val openingBalanceMinor: Long = 0L,
    @SerialName("credit_limit_minor") val creditLimitMinor: Long? = null,
    @SerialName("billing_day") val billingDay: Int? = null,
    @SerialName("due_day") val dueDay: Int? = null,
    val archived: Boolean = false,
)

@Serializable
data class BudgetPayload(
    @SerialName("account_id") val accountId: String,
    val period: BudgetPeriod = BudgetPeriod.MONTH,
    @SerialName("limit_minor") val limitMinor: Long,
)

@Serializable
data class DebtPayload(
    val direction: DebtDirection,
    @SerialName("person_name") val personName: String,
    val phone: String? = null,
    @SerialName("principal_minor") val principalMinor: Long,
    @SerialName("due_at_ms") val dueAtMs: Long? = null,
)

@Serializable
data class DebtPaymentPayload(
    @SerialName("debt_id") val debtId: String,
    @SerialName("txn_id") val txnId: String? = null,
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("paid_at_ms") val paidAtMs: Long,
)

@Serializable
data class GoalPayload(
    val name: String,
    @SerialName("target_minor") val targetMinor: Long,
    @SerialName("target_date_ms") val targetDateMs: Long? = null,
)

@Serializable
data class GoalContributionPayload(
    @SerialName("goal_id") val goalId: String,
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("at_ms") val atMs: Long,
)

@Serializable
data class CategoryRulePayload(
    @SerialName("merchant_key") val merchantKey: String,
    @SerialName("account_id") val accountId: String,
)

@Serializable
data class ModuleTogglePayload(
    @SerialName("module_key") val moduleKey: String,
    val enabled: Boolean,
)

data class SplitShare(
    val personName: String,
    val amountMinor: Long,
)

data class BudgetStatus(
    val budget: Budget,
    val usedMinor: Long,
    val remainingMinor: Long,
    val usageRatio: Double,
    val alertLevel: String, // GREEN, YELLOW, RED
)

data class CreditCardStatus(
    val accountId: String,
    val balanceMinor: Long,
    val creditLimitMinor: Long,
    val remainingLimitMinor: Long,
)

/**
 * Mesin Inti Double-Entry Ledger & Proyeksi Event Log PasKas.
 * Mengimplementasikan seluruh 16 Aturan Bisnis Keuangan (Bagian 6 SPEC.md).
 */
class DoubleEntryLedger(
    private val json: Json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
) {
    /**
     * Aturan 2 & 3: Validasi prinsip double-entry (jumlah seluruh posting harus tepat 0).
     */
    fun validatePostings(postings: List<Posting>, accountsById: Map<String, Account>? = null) {
        require(postings.size >= 2) { "Transaksi double-entry wajib memiliki minimal 2 posting" }
        require(postings.none { it.amountMinor == 0L }) { "Nominal posting tidak boleh 0" }
        val sum = postings.fold(0L) { acc, p -> Math.addExact(acc, p.amountMinor) }
        require(sum == 0L) {
            "Transaksi tidak seimbang (prinsip double-entry dilanggar): jumlah posting = $sum (wajib 0)"
        }
        if (accountsById != null) {
            for (posting in postings) {
                val acc = accountsById[posting.accountId]
                    ?: throw IllegalArgumentException("Akun tidak ditemukan: ${posting.accountId}")
                when (acc.kind) {
                    AccountKind.EXPENSE_CAT -> require(posting.amountMinor > 0L) {
                        "Kategori pengeluaran (${acc.name}) wajib bernilai positif (+)"
                    }
                    AccountKind.INCOME_CAT -> require(posting.amountMinor < 0L) {
                        "Kategori pemasukan (${acc.name}) wajib bernilai negatif (-)"
                    }
                    AccountKind.WALLET -> Unit
                }
            }
        }
    }

    /**
     * Aturan 4: Pengeluaran dari dompet ke kategori pengeluaran.
     * Contoh: Rp35.000 dari BCA ke Makan -> BCA -35.000, Makan +35.000.
     */
    fun buildExpensePostings(walletId: String, expenseCategoryId: String, amountMinor: Long): List<Posting> {
        require(amountMinor > 0L) { "Nominal pengeluaran harus lebih besar dari 0" }
        return listOf(
            Posting(accountId = walletId, amountMinor = -amountMinor),
            Posting(accountId = expenseCategoryId, amountMinor = amountMinor),
        )
    }

    /**
     * Aturan 5: Pemasukan ke dompet dari kategori pemasukan.
     * Contoh: Gaji Rp5.000.000 ke BCA -> BCA +5.000.000, Gaji -5.000.000.
     */
    fun buildIncomePostings(walletId: String, incomeCategoryId: String, amountMinor: Long): List<Posting> {
        require(amountMinor > 0L) { "Nominal pemasukan harus lebih besar dari 0" }
        return listOf(
            Posting(accountId = walletId, amountMinor = amountMinor),
            Posting(accountId = incomeCategoryId, amountMinor = -amountMinor),
        )
    }

    /**
     * Aturan 6 & 7: Pindah dompet (transfer / tarik tunai) dengan dukungan biaya admin opsional.
     * Contoh: Tarik tunai Rp500.000 dari BCA ke Tunai -> BCA -500.000, Tunai +500.000.
     * Jika biaya admin Rp2.500 -> BCA -502.500, Tunai +500.000, Biaya Admin +2.500.
     */
    fun buildTransferPostings(
        fromWalletId: String,
        toWalletId: String,
        amountMinor: Long,
        adminFeeMinor: Long = 0L,
        adminFeeCategoryId: String? = null,
    ): List<Posting> {
        require(fromWalletId != toWalletId) { "Dompet asal dan tujuan tidak boleh sama" }
        require(amountMinor > 0L) { "Nominal transfer harus lebih besar dari 0" }
        require(adminFeeMinor >= 0L) { "Biaya admin tidak boleh negatif" }

        if (adminFeeMinor == 0L) {
            return listOf(
                Posting(accountId = fromWalletId, amountMinor = -amountMinor),
                Posting(accountId = toWalletId, amountMinor = amountMinor),
            )
        }
        require(!adminFeeCategoryId.isNullOrBlank()) {
            "Kategori biaya admin wajib diisi jika ada biaya admin"
        }
        return listOf(
            Posting(accountId = fromWalletId, amountMinor = -(amountMinor + adminFeeMinor)),
            Posting(accountId = toWalletId, amountMinor = amountMinor),
            Posting(accountId = adminFeeCategoryId, amountMinor = adminFeeMinor),
        )
    }

    /**
     * Aturan 13: Split bill merata atau proporsional.
     * Jumlah bagian semua orang sama persis dengan total; selisih pembulatan ditambahkan ke orang pertama.
     */
    fun calculateEqualSplitBill(totalMinor: Long, participants: List<String>): List<SplitShare> {
        require(totalMinor > 0L) { "Total split bill harus lebih besar dari 0" }
        require(participants.isNotEmpty()) { "Daftar peserta split bill tidak boleh kosong" }
        val count = participants.size.toLong()
        val baseShare = totalMinor / count
        val remainder = totalMinor % count
        return participants.mapIndexed { index, name ->
            val share = if (index == 0) baseShare + remainder else baseShare
            SplitShare(personName = name, amountMinor = share)
        }
    }

    /**
     * Aturan 14: ID transaksi berulang diturunkan secara deterministik dari ruleId + scheduledDateIso
     * sehingga tetap dibuat tepat 1 kali walaupun dieksekusi berulang di banyak HP.
     */
    fun deriveRecurringTxnId(ruleId: String, scheduledDateIso: String): String {
        val raw = "recurring:$ruleId:$scheduledDateIso"
        val digest = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(StandardCharsets.UTF_8))
        val hex = digest.joinToString("") { "%02x".format(it) }.take(24)
        return "txn-rec-$hex"
    }

    /**
     * Memproyeksikan daftar Event (dari berapa pun perangkat dan urutan kedatangan apa pun)
     * menjadi state buku kas yang deterministik (Aturan 8, 9, 10, 11, 12, 15).
     */
    fun projectEvents(events: Iterable<Event>): LedgerProjection {
        val sortedEvents = events.sorted()

        val accounts = linkedMapOf<String, Account>()
        val txns = linkedMapOf<String, Txn>()
        val voidedHlcByTxn = mutableMapOf<String, String>()
        val restoredHlcByTxn = mutableMapOf<String, String>()

        val budgets = linkedMapOf<String, Budget>()
        val debts = linkedMapOf<String, Debt>()
        val debtPayments = mutableListOf<DebtPayment>()
        val goals = linkedMapOf<String, Goal>()
        val goalContributions = mutableListOf<GoalContribution>()
        val categoryRules = linkedMapOf<String, CategoryRule>()
        val moduleSettings = linkedMapOf<String, Boolean>().apply {
            ModuleKey.entries.forEach { put(it.name, it.defaultEnabled) }
        }

        for (ev in sortedEvents) {
            when (ev.type) {
                EventTypes.ACCOUNT_CREATED, EventTypes.ACCOUNT_UPDATED -> {
                    val existing = accounts[ev.entityId]
                    if (existing == null || ev.hlc >= existing.lastHlc) {
                        val p = json.decodeFromString<AccountPayload>(ev.payload)
                        accounts[ev.entityId] = Account(
                            id = ev.entityId,
                            bookId = ev.bookId,
                            kind = p.kind,
                            walletType = p.walletType,
                            name = p.name,
                            parentId = p.parentId,
                            icon = p.icon,
                            color = p.color,
                            currencyCode = p.currencyCode,
                            openingBalanceMinor = p.openingBalanceMinor,
                            creditLimitMinor = p.creditLimitMinor,
                            billingDay = p.billingDay,
                            dueDay = p.dueDay,
                            archived = p.archived,
                            lastHlc = ev.hlc,
                        )
                    }
                }
                EventTypes.ACCOUNT_ARCHIVED -> {
                    val existing = accounts[ev.entityId]
                    if (existing != null && ev.hlc >= existing.lastHlc) {
                        accounts[ev.entityId] = existing.copy(archived = true, lastHlc = ev.hlc)
                    }
                }
                EventTypes.TXN_CREATED, EventTypes.TXN_EDITED -> {
                    val existing = txns[ev.entityId]
                    if (existing == null || ev.hlc >= existing.lastHlc) {
                        val p = json.decodeFromString<TxnPayload>(ev.payload)
                        validatePostings(p.postings)
                        txns[ev.entityId] = Txn(
                            id = ev.entityId,
                            bookId = ev.bookId,
                            kind = p.kind,
                            occurredAtMs = p.occurredAtMs,
                            note = p.note,
                            source = p.source,
                            confidence = p.confidence,
                            attachmentPath = p.attachmentPath,
                            merchantKey = p.merchantKey,
                            postings = p.postings,
                            voided = existing?.voided ?: false,
                            lastHlc = ev.hlc,
                        )
                    }
                }
                EventTypes.TXN_VOIDED -> {
                    val prevVoidHlc = voidedHlcByTxn[ev.entityId]
                    if (prevVoidHlc == null || ev.hlc >= prevVoidHlc) {
                        voidedHlcByTxn[ev.entityId] = ev.hlc
                    }
                }
                EventTypes.TXN_RESTORED -> {
                    val prevRestoreHlc = restoredHlcByTxn[ev.entityId]
                    if (prevRestoreHlc == null || ev.hlc >= prevRestoreHlc) {
                        restoredHlcByTxn[ev.entityId] = ev.hlc
                    }
                }
                EventTypes.BUDGET_SET -> {
                    val existing = budgets[ev.entityId]
                    if (existing == null || ev.hlc >= existing.lastHlc) {
                        val p = json.decodeFromString<BudgetPayload>(ev.payload)
                        budgets[ev.entityId] = Budget(
                            id = ev.entityId,
                            bookId = ev.bookId,
                            accountId = p.accountId,
                            period = p.period,
                            limitMinor = p.limitMinor,
                            lastHlc = ev.hlc,
                        )
                    }
                }
                EventTypes.BUDGET_REMOVED -> {
                    budgets.remove(ev.entityId)
                }
                EventTypes.DEBT_CREATED, EventTypes.DEBT_UPDATED -> {
                    val existing = debts[ev.entityId]
                    if (existing == null || ev.hlc >= existing.lastHlc) {
                        val p = json.decodeFromString<DebtPayload>(ev.payload)
                        debts[ev.entityId] = Debt(
                            id = ev.entityId,
                            bookId = ev.bookId,
                            direction = p.direction,
                            personName = p.personName,
                            phone = p.phone,
                            principalMinor = p.principalMinor,
                            dueAtMs = p.dueAtMs,
                            closed = existing?.closed ?: false,
                            lastHlc = ev.hlc,
                        )
                    }
                }
                EventTypes.DEBT_PAYMENT_RECORDED -> {
                    val p = json.decodeFromString<DebtPaymentPayload>(ev.payload)
                    require(p.amountMinor > 0L) { "Nominal pembayaran utang harus positif" }
                    val debt = debts[p.debtId]
                    if (debt != null) {
                        val alreadyPaid = debtPayments.filter { it.debtId == p.debtId }.sumOf { it.amountMinor }
                        val remainingBefore = (debt.principalMinor - alreadyPaid).coerceAtLeast(0L)
                        require(p.amountMinor <= remainingBefore) {
                            "Pembayaran (${p.amountMinor}) melebihi sisa utang ($remainingBefore)"
                        }
                    }
                    debtPayments.add(
                        DebtPayment(
                            id = ev.entityId,
                            debtId = p.debtId,
                            txnId = p.txnId,
                            amountMinor = p.amountMinor,
                            paidAtMs = p.paidAtMs,
                        )
                    )
                }
                EventTypes.DEBT_CLOSED -> {
                    val existing = debts[ev.entityId]
                    if (existing != null) {
                        debts[ev.entityId] = existing.copy(closed = true, lastHlc = ev.hlc)
                    }
                }
                EventTypes.GOAL_SET -> {
                    val existing = goals[ev.entityId]
                    if (existing == null || ev.hlc >= existing.lastHlc) {
                        val p = json.decodeFromString<GoalPayload>(ev.payload)
                        goals[ev.entityId] = Goal(
                            id = ev.entityId,
                            bookId = ev.bookId,
                            name = p.name,
                            targetMinor = p.targetMinor,
                            targetDateMs = p.targetDateMs,
                            closed = existing?.closed ?: false,
                            lastHlc = ev.hlc,
                        )
                    }
                }
                EventTypes.GOAL_CONTRIBUTION -> {
                    val p = json.decodeFromString<GoalContributionPayload>(ev.payload)
                    goalContributions.add(
                        GoalContribution(
                            id = ev.entityId,
                            goalId = p.goalId,
                            amountMinor = p.amountMinor,
                            atMs = p.atMs,
                        )
                    )
                }
                EventTypes.CATEGORY_RULE_LEARNED -> {
                    val p = json.decodeFromString<CategoryRulePayload>(ev.payload)
                    val key = p.merchantKey.lowercase().trim()
                    val prev = categoryRules[key]
                    categoryRules[key] = CategoryRule(
                        merchantKey = key,
                        bookId = ev.bookId,
                        accountId = p.accountId,
                        hitCount = (prev?.hitCount ?: 0) + 1,
                    )
                }
                EventTypes.MODULE_TOGGLED -> {
                    val p = json.decodeFromString<ModuleTogglePayload>(ev.payload)
                    moduleSettings[p.moduleKey] = p.enabled
                }
                else -> {
                    // Bagian 5.3: Aplikasi wajib mengabaikan dengan aman event yang belum dikenalnya
                }
            }
        }

        // Bagian 5.4 Aturan 2: TxnVoided mengalahkan TxnEdited yang lebih baru,
        // sampai ada TxnRestored yang memiliki HLC lebih baru daripada TxnVoided.
        for ((txnId, txn) in txns.entries) {
            val voidHlc = voidedHlcByTxn[txnId]
            val restoreHlc = restoredHlcByTxn[txnId]
            val isVoided = when {
                voidHlc == null -> false
                restoreHlc == null -> true
                else -> voidHlc > restoreHlc
            }
            txns[txnId] = txn.copy(voided = isVoided)
        }

        return LedgerProjection(
            accounts = accounts,
            transactions = txns.values.sortedByDescending { it.occurredAtMs },
            budgets = budgets.values.toList(),
            debts = debts.values.toList(),
            debtPayments = debtPayments,
            goals = goals.values.toList(),
            goalContributions = goalContributions,
            categoryRules = categoryRules,
            moduleSettings = moduleSettings,
        )
    }
}

class LedgerProjection(
    val accounts: Map<String, Account>,
    val transactions: List<Txn>,
    val budgets: List<Budget>,
    val debts: List<Debt>,
    val debtPayments: List<DebtPayment>,
    val goals: List<Goal>,
    val goalContributions: List<GoalContribution>,
    val categoryRules: Map<String, CategoryRule>,
    val moduleSettings: Map<String, Boolean>,
) {
    /**
     * Aturan 8 & 9: Saldo dompet = saldo awal + jumlah posting dompet itu dari transaksi yang tidak dibatalkan.
     */
    fun walletBalanceMinor(walletId: String): Long {
        val acc = accounts[walletId] ?: throw IllegalArgumentException("Dompet tidak ditemukan: $walletId")
        val delta = transactions
            .asSequence()
            .filter { !it.voided }
            .flatMap { it.postings.asSequence() }
            .filter { it.accountId == walletId }
            .fold(0L) { sum, p -> Math.addExact(sum, p.amountMinor) }
        return Math.addExact(acc.openingBalanceMinor, delta)
    }

    fun allWalletBalances(): Map<String, Long> =
        accounts.values
            .filter { it.kind == AccountKind.WALLET && !it.archived }
            .associate { it.id to walletBalanceMinor(it.id) }

    /**
     * Aturan 10: Kartu kredit / PayLater: saldo negatif berarti utang. Sisa limit = limit + saldo.
     */
    fun creditCardStatus(walletId: String): CreditCardStatus {
        val acc = accounts[walletId] ?: throw IllegalArgumentException("Akun kartu kredit tidak ditemukan: $walletId")
        val limit = acc.creditLimitMinor ?: 0L
        val balance = walletBalanceMinor(walletId)
        val remaining = Math.addExact(limit, balance)
        return CreditCardStatus(
            accountId = walletId,
            balanceMinor = balance,
            creditLimitMinor = limit,
            remainingLimitMinor = remaining,
        )
    }

    /**
     * Total pengeluaran dalam periode (hanya posting ke EXPENSE_CAT dari transaksi tidak batal).
     * Pindah dompet (TRANSFER) otomatis tidak dihitung kecuali ada posting Biaya Admin (EXPENSE_CAT).
     */
    fun totalExpenseMinor(startMs: Long = Long.MIN_VALUE, endMs: Long = Long.MAX_VALUE): Long =
        transactions
            .asSequence()
            .filter { !it.voided && it.occurredAtMs in startMs..endMs }
            .flatMap { it.postings.asSequence() }
            .filter { accounts[it.accountId]?.kind == AccountKind.EXPENSE_CAT }
            .fold(0L) { sum, p -> Math.addExact(sum, p.amountMinor) }

    /**
     * Total pemasukan dalam periode (nilai positif dari posting INCOME_CAT yang bertanda minus).
     */
    fun totalIncomeMinor(startMs: Long = Long.MIN_VALUE, endMs: Long = Long.MAX_VALUE): Long =
        transactions
            .asSequence()
            .filter { !it.voided && it.occurredAtMs in startMs..endMs }
            .flatMap { it.postings.asSequence() }
            .filter { accounts[it.accountId]?.kind == AccountKind.INCOME_CAT }
            .fold(0L) { sum, p -> Math.addExact(sum, -p.amountMinor) }

    /**
     * Aturan 11: Anggaran dihitung dari posting kategori pengeluaran dalam periode, bukan dari kolom tersimpan.
     */
    fun evaluateBudgets(startMs: Long = Long.MIN_VALUE, endMs: Long = Long.MAX_VALUE): List<BudgetStatus> {
        return budgets.map { b ->
            val used = transactions
                .asSequence()
                .filter { !it.voided && it.occurredAtMs in startMs..endMs }
                .flatMap { it.postings.asSequence() }
                .filter { it.accountId == b.accountId }
                .fold(0L) { sum, p -> Math.addExact(sum, p.amountMinor) }
            val remaining = b.limitMinor - used
            val ratio = if (b.limitMinor > 0) used.toDouble() / b.limitMinor.toDouble() else 0.0
            val level = when {
                ratio >= 1.0 -> "RED"
                ratio >= 0.8 -> "YELLOW"
                else -> "GREEN"
            }
            BudgetStatus(
                budget = b,
                usedMinor = used,
                remainingMinor = remaining,
                usageRatio = ratio,
                alertLevel = level,
            )
        }
    }

    /**
     * Aturan 12: Utang-piutang: pembayaran sebagian mengurangi sisa utang; sisa tidak boleh < 0.
     */
    fun remainingDebtMinor(debtId: String): Long {
        val debt = debts.find { it.id == debtId }
            ?: throw IllegalArgumentException("Utang tidak ditemukan: $debtId")
        if (debt.closed) return 0L
        val paid = debtPayments.filter { it.debtId == debtId }.sumOf { it.amountMinor }
        return (debt.principalMinor - paid).coerceAtLeast(0L)
    }

    fun goalProgressMinor(goalId: String): Long =
        goalContributions.filter { it.goalId == goalId }.sumOf { it.amountMinor }
}
