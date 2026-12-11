package id.paskas.core.aicontract

import id.paskas.core.eventlog.Event
import id.paskas.core.eventlog.EventTypes
import id.paskas.core.eventlog.HybridLogicalClock
import id.paskas.core.ledger.DoubleEntryLedger
import id.paskas.core.ledger.TxnPayload
import id.paskas.core.model.Posting
import id.paskas.core.model.TxnKind
import id.paskas.core.model.TxnSource
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

/**
 * Bagian 3.2 & Aturan Bisnis 16:
 * AI tidak pernah menghitung uang dan nominal tidak pernah diserahkan ke model LLM.
 * Semua ekspresi nominal Bahasa Indonesia ("35rb", "35k", "goceng", "ceban", "1,5 jt", "Rp 500.000")
 * dinormalisasi menjadi bilangan bulat Rupiah (Long) menggunakan kode deterministik.
 */
object IndonesianAmountNormalizer {
    private val SLANG_MAP = mapOf(
        "seceng" to 1_000L,
        "goceng" to 5_000L,
        "ceban" to 10_000L,
        "noban" to 20_000L,
        "goban" to 50_000L,
        "cepek" to 100_000L,
        "gopek" to 500_000L,
    )

    private val AMOUNT_WITH_UNIT_REGEX = Regex(
        """(?i)(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)\b"""
    )

    private val FORMATTED_RUPIAH_REGEX = Regex(
        """(?i)(?:rp\.?\s*)(\d{1,3}(?:\.\d{3})+|\d{4,})\b"""
    )

    private val PLAIN_THOUSANDS_REGEX = Regex(
        """\b(\d{1,3}(?:\.\d{3})+|\d{4,})\b"""
    )

    fun extractAmountMinor(text: String): Long? {
        val lower = text.lowercase()

        // 1. Cek kata slang nominal populer Indonesia
        for ((slang, value) in SLANG_MAP) {
            if (Regex("""\b$slang\b""").containsMatchIn(lower)) {
                return value
            }
        }

        // 2. Cek angka dengan satuan eksplisit: rb, ribu, k, jt, juta (misal: "35rb", "1,5 jt", "2.5juta")
        val unitMatch = AMOUNT_WITH_UNIT_REGEX.find(lower)
        if (unitMatch != null) {
            val rawNum = unitMatch.groupValues[1].replace(',', '.')
            val unit = unitMatch.groupValues[2].lowercase()
            val multiplier = when (unit) {
                "jt", "juta" -> 1_000_000.0
                else -> 1_000.0
            }
            val parsed = rawNum.toDoubleOrNull()
            if (parsed != null && parsed > 0) {
                return Math.round(parsed * multiplier)
            }
        }

        // 3. Cek format Rp 35.000 atau Rp50000
        val rpMatch = FORMATTED_RUPIAH_REGEX.find(lower)
        if (rpMatch != null) {
            val digits = rpMatch.groupValues[1].replace(".", "")
            return digits.toLongOrNull()
        }

        // 4. Cek angka ribuan bertitik atau >= 4 digit (misal: 35.000 atau 50000)
        val plainMatch = PLAIN_THOUSANDS_REGEX.find(lower)
        if (plainMatch != null) {
            val digits = plainMatch.groupValues[1].replace(".", "")
            return digits.toLongOrNull()
        }

        return null
    }
}

@Serializable
data class DraftTransaction(
    val id: String,
    @SerialName("book_id") val bookId: String,
    val kind: TxnKind,
    val note: String,
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("wallet_id") val walletId: String,
    @SerialName("counterpart_account_id") val counterpartAccountId: String,
    val source: TxnSource = TxnSource.AI_TEXT,
    val confidence: Double = 0.9,
    @SerialName("merchant_key") val merchantKey: String? = null,
    val confirmed: Boolean = false,
)

/**
 * Parser Aturan Lokal & Kontrak Konfirmasi Draf AI.
 * Mendukung ekstraksi banyak transaksi sekaligus dari satu kalimat:
 * Contoh: "kopi 25rb, parkir 5rb, nasi padang 35rb pakai QRIS BCA" -> 3 draf transaksi.
 */
class LocalAiDraftParser(
    private val ledger: DoubleEntryLedger = DoubleEntryLedger(),
    private val json: Json = Json { encodeDefaults = true },
) {
    private val WALLET_HINTS = listOf(
        "bca" to "wallet-bca",
        "qris bca" to "wallet-bca",
        "mandiri" to "wallet-mandiri",
        "bri" to "wallet-bri",
        "bni" to "wallet-bni",
        "gopay" to "wallet-gopay",
        "ovo" to "wallet-ovo",
        "dana" to "wallet-dana",
        "shopeepay" to "wallet-shopeepay",
        "tunai" to "wallet-cash",
        "cash" to "wallet-cash",
    )

    private val CATEGORY_HINTS = listOf(
        listOf("kopi", "nasi", "makan", "ayam", "bakso", "mie", "sate", "warteg", "gofood", "grabfood") to "cat-makan",
        listOf("parkir", "bensin", "pertamax", "pertalite", "ojol", "gojek", "grab", "tol", "kereta", "mrt") to "cat-transport",
        listOf("listrik", "token", "wifi", "indihome", "pulsa", "kuota", "pdam", "air") to "cat-tagihan",
        listOf("belanja", "indomaret", "alfamart", "supermarket", "tokopedia", "shopee") to "cat-belanja",
        listOf("gaji", "bonus", "thr", "komisi", "dividen") to "cat-gaji",
    )

    fun parseTextToDrafts(
        rawText: String,
        bookId: String,
        defaultWalletId: String = "wallet-cash",
        defaultExpenseCatId: String = "cat-makan",
        defaultIncomeCatId: String = "cat-gaji",
        learnedRules: Map<String, String> = emptyMap(),
    ): List<DraftTransaction> {
        val globalLower = rawText.lowercase()
        val detectedGlobalWallet = WALLET_HINTS
            .sortedByDescending { it.first.length }
            .firstOrNull { globalLower.contains(it.first) }
            ?.second ?: defaultWalletId

        val clauses = rawText
            .split(Regex("""[,;\n]+|\bdan\b"""))
            .map { it.trim() }
            .filter { it.isNotBlank() }

        val drafts = mutableListOf<DraftTransaction>()
        for ((index, clause) in clauses.withIndex()) {
            val amount = IndonesianAmountNormalizer.extractAmountMinor(clause) ?: continue
            val lowerClause = clause.lowercase()

            val clauseWallet = WALLET_HINTS
                .sortedByDescending { it.first.length }
                .firstOrNull { lowerClause.contains(it.first) }
                ?.second ?: detectedGlobalWallet

            val cleanNote = clause
                .replace(Regex("""(?i)\b(pakai|pake|via|dengan|dari|ke)\s+(qris\s+)?(bca|mandiri|bri|bni|gopay|ovo|dana|shopeepay|tunai|cash)\b"""), "")
                .replace(Regex("""(?i)(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(ribu|rb|k|juta|jt)\b"""), "")
                .replace(Regex("""(?i)\b(seceng|goceng|ceban|noban|goban|cepek|gopek)\b"""), "")
                .replace(Regex("""\s+"""), " ")
                .trim(' ', '-', ':')
                .ifBlank { "Transaksi" }

            val merchantKey = cleanNote.lowercase().replace(Regex("""[^a-z0-9]+"""), "_").trim('_')
            val isIncome = listOf("gaji", "terima", "masuk", "bonus", "thr").any { lowerClause.contains(it) }
            val isTransfer = listOf("tarik tunai", "pindah", "transfer ke").any { lowerClause.contains(it) }

            val kind: TxnKind
            val counterpartId: String
            when {
                isTransfer -> {
                    kind = TxnKind.TRANSFER
                    counterpartId = if (clauseWallet == "wallet-cash") "wallet-bca" else "wallet-cash"
                }
                isIncome -> {
                    kind = TxnKind.INCOME
                    counterpartId = defaultIncomeCatId
                }
                else -> {
                    kind = TxnKind.EXPENSE
                    val learnedCat = learnedRules[merchantKey]
                    val hintedCat = CATEGORY_HINTS.firstOrNull { (keywords, _) ->
                        keywords.any { lowerClause.contains(it) }
                    }?.second
                    counterpartId = learnedCat ?: hintedCat ?: defaultExpenseCatId
                }
            }

            drafts.add(
                DraftTransaction(
                    id = "draft-${index + 1}-$merchantKey",
                    bookId = bookId,
                    kind = kind,
                    note = cleanNote,
                    amountMinor = amount,
                    walletId = clauseWallet,
                    counterpartAccountId = counterpartId,
                    source = TxnSource.AI_TEXT,
                    confidence = 0.92,
                    merchantKey = merchantKey,
                    confirmed = false,
                )
            )
        }
        return drafts
    }

    /**
     * Aturan Bisnis 16: Draf AI yang belum dikonfirmasi pengguna (`confirmed == false`)
     * TIDAK PERNAH boleh diubah menjadi Event atau disimpan ke database.
     */
    fun confirmDraftToEvent(
        draft: DraftTransaction,
        eventId: String,
        txnId: String,
        deviceId: String,
        deviceSeq: Long,
        hlc: HybridLogicalClock,
        occurredAtMs: Long,
    ): Event {
        require(draft.confirmed) {
            "Pelanggaran Aturan Bisnis 16: Draf AI belum dikonfirmasi pengguna (confirmed == false)!"
        }
        val postings: List<Posting> = when (draft.kind) {
            TxnKind.EXPENSE -> ledger.buildExpensePostings(draft.walletId, draft.counterpartAccountId, draft.amountMinor)
            TxnKind.INCOME -> ledger.buildIncomePostings(draft.walletId, draft.counterpartAccountId, draft.amountMinor)
            TxnKind.TRANSFER -> ledger.buildTransferPostings(draft.walletId, draft.counterpartAccountId, draft.amountMinor)
        }
        ledger.validatePostings(postings)

        val payloadObj = TxnPayload(
            kind = draft.kind,
            occurredAtMs = occurredAtMs,
            note = draft.note,
            source = draft.source,
            confidence = draft.confidence,
            merchantKey = draft.merchantKey,
            postings = postings,
        )
        return Event(
            id = eventId,
            bookId = draft.bookId,
            deviceId = deviceId,
            deviceSeq = deviceSeq,
            hlc = hlc.now(occurredAtMs),
            type = EventTypes.TXN_CREATED,
            entityId = txnId,
            schemaVersion = 1,
            payload = json.encodeToString(payloadObj),
            createdAtMs = occurredAtMs,
        )
    }
}
