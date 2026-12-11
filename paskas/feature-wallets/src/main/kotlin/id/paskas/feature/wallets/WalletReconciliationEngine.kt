package id.paskas.feature.wallets

import id.paskas.core.eventlog.Event
import id.paskas.core.eventlog.EventTypes
import id.paskas.core.eventlog.HybridLogicalClock
import java.util.UUID

/**
 * Deterministic Wallet Reconciliation engine:
 * Compares user-entered actual physical/bank balance against computed ledger balance
 * and creates an explicit adjustment event (never silently overwrites balances).
 */
object WalletReconciliationEngine {
    fun buildReconciliationAdjustmentEvent(
        bookId: String,
        walletAccountId: String,
        differenceCategoryAccountId: String,
        computedBalanceMinor: Long,
        actualBalanceMinor: Long,
        currency: String,
        deviceId: String,
        deviceSeq: Long,
        hlc: HybridLogicalClock,
        nowMs: Long = System.currentTimeMillis()
    ): Event? {
        val delta = actualBalanceMinor - computedBalanceMinor
        if (delta == 0L) return null

        val txnId = "recon-${UUID.randomUUID().toString().take(8)}"
        val kind = if (delta > 0L) "INCOME" else "EXPENSE"
        val absAmount = kotlin.math.abs(delta)
        val payload = """{"txnId":"$txnId","kind":"$kind","walletAccountId":"$walletAccountId","categoryAccountId":"$differenceCategoryAccountId","amountMinor":$absAmount,"currency":"$currency","occurredAt":$nowMs,"note":"Penyesuaian Rekonsiliasi Saldo"}"""

        return Event(
            eventId = "ev-${UUID.randomUUID().toString().take(8)}",
            bookId = bookId,
            deviceId = deviceId,
            deviceSeq = deviceSeq,
            hlc = hlc.now(nowMs),
            eventType = EventTypes.TXN_CREATED,
            payloadJson = payload,
            createdAtMs = nowMs
        )
    }
}
