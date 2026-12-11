package id.paskas.feature.notifications

import id.paskas.core.aicontract.DraftTransaction
import id.paskas.core.aicontract.DraftTxnKind
import id.paskas.core.aicontract.IndonesianAmountNormalizer
import id.paskas.core.model.TxnSource
import java.util.UUID

/**
 * Local on-device notification parser for Indonesian banking & e-wallet notifications
 * (BCA mobile, myBCA, Livin' by Mandiri, BRImo, BNI Mobile, GoPay, OVO, DANA, ShopeePay, QRIS).
 *
 * Non-negotiable contract:
 * - Always outputs DraftTransaction(confirmed = false, source = TxnSource.NOTIFICATION).
 * - Never auto-saves a transaction without user confirmation.
 */
object BankNotificationParser {

    private val SUPPORTED_PACKAGES = mapOf(
        "com.bca" to "BCA",
        "com.bca.mybca.omni.android" to "BCA",
        "id.bmri.livin" to "Mandiri",
        "id.co.bri.brimo" to "BRI",
        "src.com.bni" to "BNI",
        "com.gojek.app" to "GoPay",
        "ovo.id" to "OVO",
        "id.dana" to "DANA",
        "com.shopee.id" to "ShopeePay"
    )

    private val INCOME_KEYWORDS = listOf("kredit", "masuk", "diterima", "top up berhasil", "transfer masuk", "cr ")
    private val TRANSFER_KEYWORDS = listOf("tarik tunai", "transfer antar rekening sendiri")

    fun parseNotification(
        packageName: String,
        title: String,
        body: String,
        bookId: String,
        walletLookupByName: Map<String, String>,
        defaultWalletId: String,
        defaultExpenseCatId: String,
        defaultIncomeCatId: String,
        nowMs: Long = System.currentTimeMillis()
    ): DraftTransaction? {
        val combinedText = "$title - $body".trim()
        val amounts = IndonesianAmountNormalizer.parseAmountsMinor(combinedText)
        val primaryAmount = amounts.firstOrNull { it > 0L } ?: return null

        val bankLabel = SUPPORTED_PACKAGES[packageName] ?: detectProviderFromText(combinedText)
        val walletId = walletLookupByName.entries
            .firstOrNull { it.key.equals(bankLabel, ignoreCase = true) }
            ?.value ?: defaultWalletId

        val lower = combinedText.lowercase()
        val kind = when {
            TRANSFER_KEYWORDS.any { lower.contains(it) } -> DraftTxnKind.TRANSFER
            INCOME_KEYWORDS.any { lower.contains(it) } -> DraftTxnKind.INCOME
            else -> DraftTxnKind.EXPENSE
        }

        val categoryId = if (kind == DraftTxnKind.INCOME) defaultIncomeCatId else defaultExpenseCatId

        return DraftTransaction(
            draftId = "notif-${UUID.randomUUID().toString().take(8)}",
            bookId = bookId,
            kind = kind,
            walletAccountId = walletId,
            categoryAccountId = categoryId,
            amountMinor = primaryAmount,
            currency = "IDR",
            occurredAtMs = nowMs,
            note = "[$bankLabel] $title: $body".take(140),
            source = TxnSource.NOTIFICATION,
            confidencePermille = 880,
            confirmed = false
        )
    }

    private fun detectProviderFromText(text: String): String {
        val lower = text.lowercase()
        return when {
            lower.contains("qris") -> "QRIS"
            lower.contains("bca") -> "BCA"
            lower.contains("mandiri") || lower.contains("livin") -> "Mandiri"
            lower.contains("bri") || lower.contains("brimo") -> "BRI"
            lower.contains("bni") -> "BNI"
            lower.contains("gopay") -> "GoPay"
            lower.contains("ovo") -> "OVO"
            lower.contains("dana") -> "DANA"
            else -> "Bank/E-Wallet"
        }
    }
}
