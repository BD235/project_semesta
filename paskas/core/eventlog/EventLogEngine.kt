package id.paskas.core.eventlog

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Spesifikasi Bagian 5.2: Struktur satu event append-only.
 */
@Serializable
data class Event(
    val id: String,
    @SerialName("book_id") val bookId: String,
    @SerialName("device_id") val deviceId: String,
    @SerialName("device_seq") val deviceSeq: Long,
    val hlc: String,
    val type: String,
    @SerialName("entity_id") val entityId: String,
    @SerialName("schema_version") val schemaVersion: Int = 1,
    val payload: String,
    @SerialName("created_at_ms") val createdAtMs: Long,
) : Comparable<Event> {
    /**
     * Bagian 5.4: Semua event diurutkan berdasarkan `hlc`, lalu `device_id` sebagai pemutus seri.
     */
    override fun compareTo(other: Event): Int {
        val hlcCmp = this.hlc.compareTo(other.hlc)
        if (hlcCmp != 0) return hlcCmp
        val devCmp = this.deviceId.compareTo(other.deviceId)
        if (devCmp != 0) return devCmp
        return this.deviceSeq.compareTo(other.deviceSeq)
    }
}

object EventTypes {
    const val BOOK_CREATED = "BookCreated"
    const val BOOK_UPDATED = "BookUpdated"
    const val BOOK_ARCHIVED = "BookArchived"

    const val ACCOUNT_CREATED = "AccountCreated"
    const val ACCOUNT_UPDATED = "AccountUpdated"
    const val ACCOUNT_ARCHIVED = "AccountArchived"

    const val TXN_CREATED = "TxnCreated"
    const val TXN_EDITED = "TxnEdited"
    const val TXN_VOIDED = "TxnVoided"
    const val TXN_RESTORED = "TxnRestored"

    const val BUDGET_SET = "BudgetSet"
    const val BUDGET_REMOVED = "BudgetRemoved"

    const val DEBT_CREATED = "DebtCreated"
    const val DEBT_UPDATED = "DebtUpdated"
    const val DEBT_PAYMENT_RECORDED = "DebtPaymentRecorded"
    const val DEBT_CLOSED = "DebtClosed"

    const val GOAL_SET = "GoalSet"
    const val GOAL_CONTRIBUTION = "GoalContribution"
    const val GOAL_CLOSED = "GoalClosed"

    const val RECURRING_RULE_SET = "RecurringRuleSet"
    const val RECURRING_RULE_STOPPED = "RecurringRuleStopped"

    const val CATEGORY_RULE_LEARNED = "CategoryRuleLearned"
    const val MODULE_TOGGLED = "ModuleToggled"
    const val SETTING_CHANGED = "SettingChanged"

    const val MEMBER_ADDED = "MemberAdded"
    const val MEMBER_REMOVED = "MemberRemoved"
    const val KEY_ROTATED = "KeyRotated"
}

class ClockDriftException(message: String) : IllegalStateException(message)

/**
 * Bagian 5.4: Hybrid Logical Clock (HLC).
 * Format kanonik: `<wallTimeMs15Digit>-<counter4Hex>-<deviceId>`
 * Menolak lompatan jam perangkat yang salah jauh (misalnya > 24 jam ke depan / tahun 2035).
 */
class HybridLogicalClock(
    private val deviceId: String,
    private var lastWallMs: Long = 0L,
    private var logicalCounter: Int = 0,
    private val maxDriftMs: Long = 24L * 60L * 60L * 1000L, // 24 jam
) {
    @Synchronized
    fun now(currentWallMs: Long): String {
        if (currentWallMs > lastWallMs) {
            lastWallMs = currentWallMs
            logicalCounter = 0
        } else {
            logicalCounter += 1
        }
        return format(lastWallMs, logicalCounter, deviceId)
    }

    @Synchronized
    fun receive(remoteHlc: String, localWallMs: Long): String {
        val parsed = parse(remoteHlc)
        if (parsed.wallMs - localWallMs > maxDriftMs) {
            throw ClockDriftException(
                "Jam perangkat lawan tidak wajar (selisih ${(parsed.wallMs - localWallMs) / 1000} detik ke masa depan): $remoteHlc"
            )
        }
        when {
            localWallMs > lastWallMs && localWallMs > parsed.wallMs -> {
                lastWallMs = localWallMs
                logicalCounter = 0
            }
            lastWallMs == parsed.wallMs -> {
                logicalCounter = maxOf(logicalCounter, parsed.counter) + 1
            }
            parsed.wallMs > lastWallMs -> {
                lastWallMs = parsed.wallMs
                logicalCounter = parsed.counter + 1
            }
            else -> {
                logicalCounter += 1
            }
        }
        return format(lastWallMs, logicalCounter, deviceId)
    }

    data class ParsedHlc(val wallMs: Long, val counter: Int, val deviceId: String)

    companion object {
        fun format(wallMs: Long, counter: Int, deviceId: String): String {
            val clampedCounter = counter.coerceIn(0, 0xFFFF)
            return "%015d-%04x-%s".format(wallMs, clampedCounter, deviceId)
        }

        fun parse(hlc: String): ParsedHlc {
            val firstDash = hlc.indexOf('-')
            val secondDash = hlc.indexOf('-', firstDash + 1)
            require(firstDash == 15 && secondDash == 20) { "Format HLC tidak valid: $hlc" }
            val wallMs = hlc.substring(0, 15).toLong()
            val counter = hlc.substring(16, 20).toInt(16)
            val devId = hlc.substring(21)
            return ParsedHlc(wallMs, counter, devId)
        }
    }
}
