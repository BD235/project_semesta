package id.paskas.feature.reports

import id.paskas.core.ledger.LedgerProjection
import id.paskas.core.model.Account
import id.paskas.core.model.AccountType

data class SmartAnomalyInsight(
    val categoryName: String,
    val currentPeriodSpendMinor: Long,
    val previousAverageSpendMinor: Long,
    val deltaPercentage: Int,
    val headlineId: String
)

/**
 * Deterministic Smart Insights & Export Engine:
 * - Detects category spending anomalies deterministically from SQL/ledger aggregates.
 * - Formats clean CSV exports for transactions and postings.
 */
object ReportsAndInsightsEngine {

    fun detectCategoryAnomalies(
        accounts: Map<String, Account>,
        currentSpendByCat: Map<String, Long>,
        historicalAverageByCat: Map<String, Long>,
        thresholdPercentIncrease: Int = 25
    ): List<SmartAnomalyInsight> {
        val insights = mutableListOf<SmartAnomalyInsight>()
        for ((catId, currentSpend) in currentSpendByCat) {
            val account = accounts[catId] ?: continue
            if (account.type != AccountType.EXPENSE_CAT) continue
            val avg = historicalAverageByCat[catId] ?: 0L
            if (avg <= 0L || currentSpend <= avg) continue

            val deltaPct = (((currentSpend - avg) * 100L) / avg).toInt()
            if (deltaPct >= thresholdPercentIncrease) {
                insights.add(
                    SmartAnomalyInsight(
                        categoryName = account.name,
                        currentPeriodSpendMinor = currentSpend,
                        previousAverageSpendMinor = avg,
                        deltaPercentage = deltaPct,
                        headlineId = "Pengeluaran ${account.name} naik $deltaPct% dibanding rata-rata bulan sebelumnya."
                    )
                )
            }
        }
        return insights.sortedByDescending { it.deltaPercentage }
    }

    fun exportTransactionsToCsv(
        accounts: Map<String, Account>,
        projection: LedgerProjection
    ): String {
        val sb = StringBuilder()
        sb.appendLine("txn_id,occurred_at_ms,status,note,account_name,account_type,amount_minor,currency")
        val postingsByTxn = projection.postings.groupBy { it.txnId }
        for (txn in projection.transactions.values.sortedBy { it.occurredAtMs }) {
            val status = if (txn.isVoided) "VOIDED" else "ACTIVE"
            val escapedNote = "\"" + txn.note.replace("\"", "\"\"") + "\""
            for (posting in postingsByTxn[txn.txnId].orEmpty()) {
                val acc = accounts[posting.accountId]
                val accName = "\"" + (acc?.name ?: posting.accountId).replace("\"", "\"\"") + "\""
                val accType = acc?.type?.name ?: "UNKNOWN"
                sb.appendLine("${txn.txnId},${txn.occurredAtMs},$status,$escapedNote,$accName,$accType,${posting.amountMinor},${posting.currency}")
            }
        }
        return sb.toString()
    }
}
