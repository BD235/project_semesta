package id.paskas.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Aturan Bisnis 1: Uang disimpan sebagai bilangan bulat satuan terkecil (Long)
 * beserta kode mata uang. Tidak ada Float/Double untuk nilai uang.
 */
@Serializable
data class Money(
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("currency_code") val currencyCode: String = "IDR",
) {
    init {
        require(currencyCode.isNotBlank()) { "Kode mata uang tidak boleh kosong" }
    }

    operator fun plus(other: Money): Money {
        requireSameCurrency(other)
        return copy(amountMinor = Math.addExact(amountMinor, other.amountMinor))
    }

    operator fun minus(other: Money): Money {
        requireSameCurrency(other)
        return copy(amountMinor = Math.subtractExact(amountMinor, other.amountMinor))
    }

    operator fun unaryMinus(): Money = copy(amountMinor = Math.negateExact(amountMinor))

    fun isZero(): Boolean = amountMinor == 0L

    private fun requireSameCurrency(other: Money) {
        require(currencyCode == other.currencyCode) {
            "Tidak dapat menggabungkan mata uang berbeda: $currencyCode vs ${other.currencyCode}"
        }
    }

    companion object {
        fun idr(amount: Long): Money = Money(amountMinor = amount, currencyCode = "IDR")
        fun zero(currencyCode: String = "IDR"): Money = Money(0L, currencyCode)
    }
}

@Serializable
enum class BookKind { PERSONAL, FAMILY, BUSINESS }

@Serializable
data class Book(
    val id: String,
    val name: String,
    val kind: BookKind = BookKind.PERSONAL,
    val currencyCode: String = "IDR",
    val archived: Boolean = false,
)

@Serializable
enum class AccountKind { WALLET, INCOME_CAT, EXPENSE_CAT }

@Serializable
enum class WalletType { CASH, BANK, EWALLET, CREDIT_CARD, PAYLATER }

@Serializable
data class Account(
    val id: String,
    @SerialName("book_id") val bookId: String,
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
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
enum class TxnKind { INCOME, EXPENSE, TRANSFER }

@Serializable
enum class TxnSource { MANUAL, AI_TEXT, AI_VOICE, OCR, NOTIFICATION, RECURRING, IMPORT }

@Serializable
data class Posting(
    @SerialName("account_id") val accountId: String,
    @SerialName("amount_minor") val amountMinor: Long,
)

@Serializable
data class Txn(
    val id: String,
    @SerialName("book_id") val bookId: String,
    val kind: TxnKind,
    @SerialName("occurred_at_ms") val occurredAtMs: Long,
    val note: String = "",
    val source: TxnSource = TxnSource.MANUAL,
    val confidence: Double? = null,
    @SerialName("attachment_path") val attachmentPath: String? = null,
    @SerialName("merchant_key") val merchantKey: String? = null,
    val postings: List<Posting>,
    val voided: Boolean = false,
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
enum class BudgetPeriod { MONTH, WEEK }

@Serializable
data class Budget(
    val id: String,
    @SerialName("book_id") val bookId: String,
    @SerialName("account_id") val accountId: String,
    val period: BudgetPeriod = BudgetPeriod.MONTH,
    @SerialName("limit_minor") val limitMinor: Long,
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
enum class DebtDirection { I_OWE, OWED_TO_ME }

@Serializable
data class Debt(
    val id: String,
    @SerialName("book_id") val bookId: String,
    val direction: DebtDirection,
    @SerialName("person_name") val personName: String,
    val phone: String? = null,
    @SerialName("principal_minor") val principalMinor: Long,
    @SerialName("due_at_ms") val dueAtMs: Long? = null,
    val closed: Boolean = false,
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
data class DebtPayment(
    val id: String,
    @SerialName("debt_id") val debtId: String,
    @SerialName("txn_id") val txnId: String? = null,
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("paid_at_ms") val paidAtMs: Long,
)

@Serializable
data class Goal(
    val id: String,
    @SerialName("book_id") val bookId: String,
    val name: String,
    @SerialName("target_minor") val targetMinor: Long,
    @SerialName("target_date_ms") val targetDateMs: Long? = null,
    val closed: Boolean = false,
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
data class GoalContribution(
    val id: String,
    @SerialName("goal_id") val goalId: String,
    @SerialName("amount_minor") val amountMinor: Long,
    @SerialName("at_ms") val atMs: Long,
)

@Serializable
enum class RecurringFrequency { DAILY, WEEKLY, MONTHLY, YEARLY }

@Serializable
data class RecurringRule(
    val id: String,
    @SerialName("book_id") val bookId: String,
    @SerialName("template_payload") val templatePayload: String,
    val frequency: RecurringFrequency,
    @SerialName("day_param") val dayParam: Int? = null,
    @SerialName("next_run_ms") val nextRunMs: Long,
    val stopped: Boolean = false,
    @SerialName("last_hlc") val lastHlc: String = "",
)

@Serializable
data class CategoryRule(
    @SerialName("merchant_key") val merchantKey: String,
    @SerialName("book_id") val bookId: String,
    @SerialName("account_id") val accountId: String,
    @SerialName("hit_count") val hitCount: Int = 1,
)

@Serializable
enum class ModuleKey(val defaultEnabled: Boolean, val title: String, val description: String) {
    CORE(true, "Inti Keuangan", "Multi-dompet, pindah dompet, anggaran, dan laporan dasar"),
    AI_LIGHT(true, "AI Lokal Ringan", "Input teks/suara, scan struk OCR, kategori belajar, streak"),
    BANK_NOTIFICATIONS(false, "Baca Notifikasi Bank", "Tangkap notifikasi transaksi bank & e-wallet otomatis"),
    CLOUD_SYNC(false, "Sinkronisasi Antar-HP", "Sinkronisasi terenkripsi ujung-ke-ujung via Drive/WebDAV/QR"),
    MULTI_BOOK(false, "Multi-Buku Kas", "Pisahkan buku kas Pribadi, Keluarga, dan Usaha"),
    CREDIT_CARD(false, "Kartu Kredit & PayLater", "Pantau sisa limit, tanggal cetak tagihan, dan jatuh tempo"),
    DEBTS(false, "Utang-Piutang & WhatsApp", "Catat piutang, cicilan, strategi pelunasan, & draf tagih WA"),
    SPLIT_BILL(false, "Split Bill", "Bagi tagihan makan/belanja per orang dengan pembulatan presisi"),
    ARISAN(false, "Arisan", "Jadwal putaran, status bayar, dan giliran penerima"),
    GOALS(false, "Tujuan Keuangan", "Target dana darurat, DP rumah, liburan & simulasi tabungan"),
    LOCAL_TRADITIONS(false, "Pengingat Tradisi Lokal", "Hitung dan ingatkan Zakat, Kurban, THR, dan Pajak"),
    MULTI_CURRENCY(false, "Multi-Mata Uang", "Catatan lintas mata uang dengan kurs referensi"),
    SHARED_WALLET(false, "Dompet Bersama", "Kolaborasi keuangan pasangan atau keluarga"),
    AI_ASSISTANT(false, "Chat Asisten AI", "Tanya data pengeluaran dengan bahasa sehari-hari"),
    SMART_INSIGHTS(false, "Analisis Cerdas", "Deteksi kebocoran halus, transaksi ganda, & skor kesehatan"),
    RECONCILIATION(false, "Rekonsiliasi Saldo", "Cocokkan saldo aplikasi dengan saldo riil bank"),
    MUTATION_IMPORT(false, "Impor Mutasi", "Impor CSV/PDF mutasi m-banking dengan pemetaan kategori"),
    NET_WORTH(false, "Net Worth & Aset", "Pantau emas, reksadana, properti dikurangi kewajiban utang"),
    WEB_DASHBOARD(false, "Web Dashboard Lokal", "Tampilan layar lebar yang berjalan lokal di browser"),
    UMKM_MODE(false, "Mode UMKM", "Catat penjualan, harga modal vs jual, stok, & laba-rugi")
}
