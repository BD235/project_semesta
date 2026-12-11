package id.paskas.feature.debts

import id.paskas.core.ledger.DoubleEntryLedger
import id.paskas.core.model.Debt
import id.paskas.core.model.DebtDirection

enum class ReminderTone {
    SOPAN,
    SANTAI,
    TEGAS
}

data class DebtLiabilityItem(
    val id: String,
    val name: String,
    val balanceMinor: Long,
    val annualInterestBps: Int, // basis points, e.g., 2400 = 24.00% p.a.
    val minimumMonthlyPaymentMinor: Long
)

data class PayoffSimulationResult(
    val strategyName: String,
    val orderedPayoffNames: List<String>,
    val estimatedMonths: Int,
    val totalInterestPaidMinor: Long
)

/**
 * Deterministic social finance & debt manager:
 * - Generates WhatsApp reminder drafts in 3 tones (Sopan, Santai, Tegas) ready for user review.
 * - Deterministic Avalanche (highest interest first) vs Snowball (smallest balance first) simulator.
 */
object DebtAndSplitBillManager {

    fun buildWhatsAppReminderDraft(
        debt: Debt,
        tone: ReminderTone,
        formattedAmount: String,
        accountNumberInfo: String = ""
    ): String {
        require(debt.direction == DebtDirection.RECEIVABLE) {
            "WhatsApp billing reminder is only applicable for RECEIVABLE (piutang)"
        }
        val paymentSuffix = if (accountNumberInfo.isNotBlank()) " Bisa transfer ke $accountNumberInfo ya." else ""
        return when (tone) {
            ReminderTone.SOPAN ->
                "Halo ${debt.counterpartyName}, semoga sehat selalu. Izin mengingatkan dengan sopan terkait sisa patungan/pinjaman (${debt.note}) sebesar $formattedAmount.$paymentSuffix Terima kasih banyak sebelumnya."
            ReminderTone.SANTAI ->
                "Halo ${debt.counterpartyName}! Sekadar ngingetin sisa patungan (${debt.note}) kemarin Rp/nominal $formattedAmount ya.$paymentSuffix Makasih!"
            ReminderTone.TEGAS ->
                "Selamat siang ${debt.counterpartyName}, mohon konfirmasi penyelesaian sisa pembayaran (${debt.note}) sebesar $formattedAmount sesuai kesepakatan.$paymentSuffix Terima kasih."
        }
    }

    /**
     * Deterministic comparison between Debt Avalanche (highest interest rate first)
     * and Debt Snowball (smallest balance first) using integer minor units only.
     */
    fun compareAvalancheVsSnowball(
        debts: List<DebtLiabilityItem>,
        monthlyBudgetMinor: Long
    ): Pair<PayoffSimulationResult, PayoffSimulationResult> {
        val avalancheOrder = debts.sortedWith(
            compareByDescending<DebtLiabilityItem> { it.annualInterestBps }.thenBy { it.balanceMinor }
        )
        val snowballOrder = debts.sortedWith(
            compareBy<DebtLiabilityItem> { it.balanceMinor }.thenByDescending { it.annualInterestBps }
        )
        return Pair(
            simulatePayoff("Avalanche (Bunga Tertinggi Dulu)", avalancheOrder, monthlyBudgetMinor),
            simulatePayoff("Snowball (Saldo Terkecil Dulu)", snowballOrder, monthlyBudgetMinor)
        )
    }

    private fun simulatePayoff(
        strategyName: String,
        orderedDebts: List<DebtLiabilityItem>,
        monthlyBudgetMinor: Long
    ): PayoffSimulationResult {
        if (orderedDebts.isEmpty() || monthlyBudgetMinor <= 0L) {
            return PayoffSimulationResult(strategyName, emptyList(), 0, 0L)
        }
        val balances = orderedDebts.map { it.balanceMinor }.toLongArray()
        val payoffOrder = mutableListOf<String>()
        var totalInterest = 0L
        var months = 0
        val maxMonths = 360

        while (balances.any { it > 0L } && months < maxMonths) {
            months += 1
            var remainingPool = monthlyBudgetMinor

            // Accrue monthly interest deterministically in integer minor units
            for (i in orderedDebts.indices) {
                if (balances[i] > 0L) {
                    val monthlyInterest = (balances[i] * orderedDebts[i].annualInterestBps) / (12L * 10_000L)
                    balances[i] += monthlyInterest
                    totalInterest += monthlyInterest
                }
            }

            // Pay minimums first
            for (i in orderedDebts.indices) {
                if (balances[i] > 0L && remainingPool > 0L) {
                    val payment = minOf(balances[i], orderedDebts[i].minimumMonthlyPaymentMinor, remainingPool)
                    balances[i] -= payment
                    remainingPool -= payment
                    if (balances[i] == 0L && orderedDebts[i].name !in payoffOrder) {
                        payoffOrder.add(orderedDebts[i].name)
                    }
                }
            }

            // Direct remaining budget to priority target
            for (i in orderedDebts.indices) {
                if (balances[i] > 0L && remainingPool > 0L) {
                    val extra = minOf(balances[i], remainingPool)
                    balances[i] -= extra
                    remainingPool -= extra
                    if (balances[i] == 0L && orderedDebts[i].name !in payoffOrder) {
                        payoffOrder.add(orderedDebts[i].name)
                    }
                }
            }
        }

        return PayoffSimulationResult(
            strategyName = strategyName,
            orderedPayoffNames = payoffOrder,
            estimatedMonths = months,
            totalInterestPaidMinor = totalInterest
        )
    }
}
