package id.paskas.core.test

import id.paskas.core.aicontract.DraftTransaction
import id.paskas.core.aicontract.DraftTxnKind
import id.paskas.core.aicontract.IndonesianAmountNormalizer
import id.paskas.core.aicontract.LocalAiDraftParser
import id.paskas.core.aicontract.confirmDraftToEvent
import id.paskas.core.crypto.BookCrypto
import id.paskas.core.eventlog.ClockDriftException
import id.paskas.core.eventlog.Event
import id.paskas.core.eventlog.EventTypes
import id.paskas.core.eventlog.HybridLogicalClock
import id.paskas.core.ledger.DoubleEntryLedger
import id.paskas.core.model.Account
import id.paskas.core.model.AccountType
import id.paskas.core.model.Budget
import id.paskas.core.model.BudgetAlertLevel
import id.paskas.core.model.CategoryRule
import id.paskas.core.model.Debt
import id.paskas.core.model.DebtDirection
import id.paskas.core.model.DebtStatus
import id.paskas.core.model.Money
import id.paskas.core.model.Posting
import id.paskas.core.model.TxnSource
import id.paskas.core.sync.DeviceSyncWatermark
import id.paskas.core.sync.SegmentSyncEngine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Test

/**
 * Comprehensive unit test suite verifying all 16 Business Rules (Section 6 of SPEC.md),
 * multi-device event log commutativity, AES-256-GCM segment sync, and AI draft confirmation guard.
 */
class BusinessRulesTest {

    private lateinit var accounts: Map<String, Account>
    private lateinit var hlcA: HybridLogicalClock
    private lateinit var hlcB: HybridLogicalClock

    @Before
    fun setUp() {
        hlcA = HybridLogicalClock(deviceId = "dev-a", initialPhysicalMs = 1_700_000_000_000L)
        hlcB = HybridLogicalClock(deviceId = "dev-b", initialPhysicalMs = 1_700_000_005_000L)

        accounts = listOf(
            Account(
                accountId = "acc-bca",
                bookId = "book-1",
                name = "BCA",
                type = AccountType.WALLET,
                currency = "IDR",
                openingBalanceMinor = 1_000_000L
            ),
            Account(
                accountId = "acc-cash",
                bookId = "book-1",
                name = "Tunai",
                type = AccountType.WALLET,
                currency = "IDR",
                openingBalanceMinor = 200_000L
            ),
            Account(
                accountId = "acc-cc",
                bookId = "book-1",
                name = "Kartu Kredit BCA",
                type = AccountType.CREDIT_CARD,
                currency = "IDR",
                openingBalanceMinor = 0L,
                creditLimitMinor = 10_000_000L
            ),
            Account(
                accountId = "cat-makan",
                bookId = "book-1",
                name = "Makan",
                type = AccountType.EXPENSE_CAT,
                currency = "IDR"
            ),
            Account(
                accountId = "cat-admin",
                bookId = "book-1",
                name = "Biaya Admin",
                type = AccountType.EXPENSE_CAT,
                currency = "IDR"
            ),
            Account(
                accountId = "cat-gaji",
                bookId = "book-1",
                name = "Gaji",
                type = AccountType.INCOME_CAT,
                currency = "IDR"
            )
        ).associateBy { it.accountId }
    }

    // Rule 6.1: Integer Minor Units & Currency Invariant
    @Test
    fun rule01_moneyUsesIntegerMinorUnitsAndRejectsCurrencyMismatch() {
        val a = Money(35_000L, "IDR")
        val b = Money(15_000L, "IDR")
        assertEquals(Money(50_000L, "IDR"), a + b)
        assertEquals(Money(20_000L, "IDR"), a - b)

        try {
            a + Money(100L, "USD")
            fail("Expected currency mismatch error")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message!!.contains("Currency mismatch"))
        }
    }

    // Rule 6.2: Double-Entry Zero-Sum Invariant
    @Test
    fun rule02_doubleEntryRejectsNonZeroSumPostings() {
        val unbalancedPostings = listOf(
            Posting("p1", "txn-1", "acc-bca", -35_000L, "IDR"),
            Posting("p2", "txn-1", "cat-makan", 30_000L, "IDR")
        )
        try {
            DoubleEntryLedger.validatePostings(unbalancedPostings, accounts)
            fail("Expected Double-entry invariant violation")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message!!.contains("Double-entry invariant violated"))
        }
    }

    // Rule 6.3: Sign Convention Invariant
    @Test
    fun rule03_signConventionsEnforcePositiveExpenseAndNegativeIncomePostings() {
        val wrongExpenseSign = listOf(
            Posting("p1", "txn-1", "acc-bca", 35_000L, "IDR"),
            Posting("p2", "txn-1", "cat-makan", -35_000L, "IDR")
        )
        try {
            DoubleEntryLedger.validatePostings(wrongExpenseSign, accounts)
            fail("Expected EXPENSE_CAT sign convention error")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message!!.contains("EXPENSE_CAT posting must be positive"))
        }

        val wrongIncomeSign = listOf(
            Posting("p3", "txn-2", "acc-bca", -5_000_000L, "IDR"),
            Posting("p4", "txn-2", "cat-gaji", 5_000_000L, "IDR")
        )
        try {
            DoubleEntryLedger.validatePostings(wrongIncomeSign, accounts)
            fail("Expected INCOME_CAT sign convention error")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message!!.contains("INCOME_CAT posting must be negative"))
        }
    }

    // Rule 6.4: Expense Example (Makan Rp35.000 from BCA)
    @Test
    fun rule04_expenseDecreasesWalletAndIncreasesExpenseCategory() {
        val (_, postings) = DoubleEntryLedger.buildExpense(
            txnId = "txn-exp-1",
            bookId = "book-1",
            walletAccountId = "acc-bca",
            expenseCategoryAccountId = "cat-makan",
            amountMinor = 35_000L,
            currency = "IDR",
            occurredAtMs = 1_700_000_000_000L,
            createdHlc = hlcA.now(1_700_000_000_000L),
            note = "Makan siang"
        )
        DoubleEntryLedger.validatePostings(postings, accounts)
        val bcaPosting = postings.first { it.accountId == "acc-bca" }
        val makanPosting = postings.first { it.accountId == "cat-makan" }
        assertEquals(-35_000L, bcaPosting.amountMinor)
        assertEquals(35_000L, makanPosting.amountMinor)
        assertEquals(0L, postings.sumOf { it.amountMinor })
    }

    // Rule 6.5: Income Example (Salary Rp5.000.000 to BCA)
    @Test
    fun rule05_incomeIncreasesWalletAndDecreasesIncomeCategory() {
        val (_, postings) = DoubleEntryLedger.buildIncome(
            txnId = "txn-inc-1",
            bookId = "book-1",
            walletAccountId = "acc-bca",
            incomeCategoryAccountId = "cat-gaji",
            amountMinor = 5_000_000L,
            currency = "IDR",
            occurredAtMs = 1_700_000_000_000L,
            createdHlc = hlcA.now(1_700_000_000_000L),
            note = "Gaji Bulanan"
        )
        DoubleEntryLedger.validatePostings(postings, accounts)
        assertEquals(5_000_000L, postings.first { it.accountId == "acc-bca" }.amountMinor)
        assertEquals(-5_000_000L, postings.first { it.accountId == "cat-gaji" }.amountMinor)
        assertEquals(0L, postings.sumOf { it.amountMinor })
    }

    // Rule 6.6: Transfer / Cash Withdrawal Never Counts as Income or Expense
    @Test
    fun rule06_walletTransferDoesNotChangeTotalIncomeOrTotalExpense() {
        val events = listOf(
            Event(
                eventId = "ev-1",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = hlcA.now(1_700_000_001_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-trf","kind":"TRANSFER","fromAccountId":"acc-bca","toAccountId":"acc-cash","amountMinor":500000,"currency":"IDR","occurredAt":1700000001000,"note":"Tarik Tunai ATM"}""",
                createdAtMs = 1_700_000_001_000L
            )
        )
        val projection = DoubleEntryLedger.project(accounts, events)
        val balances = DoubleEntryLedger.computeWalletBalances(accounts, projection)

        assertEquals(500_000L, balances["acc-bca"]) // 1.000.000 - 500.000
        assertEquals(700_000L, balances["acc-cash"]) // 200.000 + 500.000
        assertEquals(0L, DoubleEntryLedger.computeTotalIncome(accounts, projection, 0L, Long.MAX_VALUE))
        assertEquals(0L, DoubleEntryLedger.computeTotalExpense(accounts, projection, 0L, Long.MAX_VALUE))
    }

    // Rule 6.7: Transfer with Admin Fee
    @Test
    fun rule07_transferWithAdminFeeRecordsOnlyFeeAsExpense() {
        val events = listOf(
            Event(
                eventId = "ev-1",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = hlcA.now(1_700_000_001_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-trf-fee","kind":"TRANSFER","fromAccountId":"acc-bca","toAccountId":"acc-cash","amountMinor":500000,"adminFeeMinor":2500,"adminFeeCategoryAccountId":"cat-admin","currency":"IDR","occurredAt":1700000001000,"note":"Transfer + Admin"}""",
                createdAtMs = 1_700_000_001_000L
            )
        )
        val projection = DoubleEntryLedger.project(accounts, events)
        val balances = DoubleEntryLedger.computeWalletBalances(accounts, projection)

        assertEquals(497_500L, balances["acc-bca"]) // 1.000.000 - 502.500
        assertEquals(700_000L, balances["acc-cash"]) // 200.000 + 500.000
        assertEquals(2_500L, DoubleEntryLedger.computeTotalExpense(accounts, projection, 0L, Long.MAX_VALUE))
    }

    // Rule 6.8: Voided Transaction Excluded from Balances &Void Beats Concurrent Edit
    @Test
    fun rule08_voidedTransactionExcludedFromBalancesAndBeatsEditUntilRestored() {
        val h1 = hlcA.now(1_700_000_001_000L)
        val h2Void = hlcA.now(1_700_000_002_000L)
        val h3Edit = hlcB.now(1_700_000_003_000L)

        val events = mutableListOf(
            Event(
                eventId = "ev-create",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = h1,
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-1","kind":"EXPENSE","walletAccountId":"acc-bca","categoryAccountId":"cat-makan","amountMinor":35000,"currency":"IDR","occurredAt":1700000001000,"note":"Kopi"}""",
                createdAtMs = 1_700_000_001_000L
            ),
            Event(
                eventId = "ev-void",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 2L,
                hlc = h2Void,
                eventType = EventTypes.TXN_VOIDED,
                payloadJson = """{"txnId":"txn-1"}""",
                createdAtMs = 1_700_000_002_000L
            ),
            Event(
                eventId = "ev-edit",
                bookId = "book-1",
                deviceId = "dev-b",
                deviceSeq = 1L,
                hlc = h3Edit,
                eventType = EventTypes.TXN_EDITED,
                payloadJson = """{"txnId":"txn-1","amountMinor":45000,"note":"Kopi Spesial"}""",
                createdAtMs = 1_700_000_003_000L
            )
        )

        val projectionVoided = DoubleEntryLedger.project(accounts, events)
        assertTrue(projectionVoided.transactions["txn-1"]!!.isVoided)
        assertEquals(1_000_000L, DoubleEntryLedger.computeWalletBalances(accounts, projectionVoided)["acc-bca"])
        assertEquals(0L, DoubleEntryLedger.computeTotalExpense(accounts, projectionVoided, 0L, Long.MAX_VALUE))

        // Restore with an even newer HLC
        val h4Restore = hlcA.now(1_700_000_004_000L)
        events.add(
            Event(
                eventId = "ev-restore",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 3L,
                hlc = h4Restore,
                eventType = EventTypes.TXN_RESTORED,
                payloadJson = """{"txnId":"txn-1"}""",
                createdAtMs = 1_700_000_004_000L
            )
        )
        val projectionRestored = DoubleEntryLedger.project(accounts, events)
        assertFalse(projectionRestored.transactions["txn-1"]!!.isVoided)
        assertEquals(955_000L, DoubleEntryLedger.computeWalletBalances(accounts, projectionRestored)["acc-bca"])
    }

    // Rule 6.9: Wallet Balance = Opening Balance + Active Postings
    @Test
    fun rule09_walletBalanceEqualsOpeningBalancePlusActivePostings() {
        val events = listOf(
            Event(
                eventId = "ev-1",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = hlcA.now(1_700_000_001_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-1","kind":"INCOME","walletAccountId":"acc-bca","categoryAccountId":"cat-gaji","amountMinor":250000,"currency":"IDR","occurredAt":1700000001000}""",
                createdAtMs = 1_700_000_001_000L
            ),
            Event(
                eventId = "ev-2",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 2L,
                hlc = hlcA.now(1_700_000_002_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-2","kind":"EXPENSE","walletAccountId":"acc-bca","categoryAccountId":"cat-makan","amountMinor":50000,"currency":"IDR","occurredAt":1700000002000}""",
                createdAtMs = 1_700_000_002_000L
            )
        )
        val projection = DoubleEntryLedger.project(accounts, events)
        val balances = DoubleEntryLedger.computeWalletBalances(accounts, projection)
        assertEquals(1_200_000L, balances["acc-bca"]) // 1.000.000 + 250.000 - 50.000
    }

    // Rule 6.10: Credit Card & PayLater Remaining Limit
    @Test
    fun rule10_creditCardPurchaseAndRepaymentUpdateRemainingLimitAccurate() {
        val events = listOf(
            // Purchase Rp1.500.000 with Credit Card
            Event(
                eventId = "ev-cc-buy",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = hlcA.now(1_700_000_001_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-cc-1","kind":"EXPENSE","walletAccountId":"acc-cc","categoryAccountId":"cat-makan","amountMinor":1500000,"currency":"IDR","occurredAt":1700000001000}""",
                createdAtMs = 1_700_000_001_000L
            ),
            // Pay Credit Card bill Rp500.000 from BCA (Transfer BCA -> CC)
            Event(
                eventId = "ev-cc-pay",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 2L,
                hlc = hlcA.now(1_700_000_002_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-cc-2","kind":"TRANSFER","fromAccountId":"acc-bca","toAccountId":"acc-cc","amountMinor":500000,"currency":"IDR","occurredAt":1700000002000}""",
                createdAtMs = 1_700_000_002_000L
            )
        )
        val projection = DoubleEntryLedger.project(accounts, events)
        val balances = DoubleEntryLedger.computeWalletBalances(accounts, projection)
        val ccBalance = balances.getValue("acc-cc")
        assertEquals(-1_000_000L, ccBalance)

        val remainingLimit = DoubleEntryLedger.computeCreditCardRemainingLimit(
            accounts.getValue("acc-cc"),
            ccBalance
        )
        assertEquals(9_000_000L, remainingLimit)
    }

    // Rule 6.11: Category Budget & Alert Thresholds (Green / Yellow / Red)
    @Test
    fun rule11_budgetComputesPeriodSpendAndAlertThresholds() {
        val budget = Budget(
            budgetId = "bdg-makan",
            bookId = "book-1",
            categoryAccountId = "cat-makan",
            periodKey = "2026-11",
            limitMinor = 100_000L,
            currency = "IDR",
            rollover = false
        )
        val events = listOf(
            Event(
                eventId = "ev-1",
                bookId = "book-1",
                deviceId = "dev-a",
                deviceSeq = 1L,
                hlc = hlcA.now(1_700_000_001_000L),
                eventType = EventTypes.TXN_CREATED,
                payloadJson = """{"txnId":"txn-1","kind":"EXPENSE","walletAccountId":"acc-bca","categoryAccountId":"cat-makan","amountMinor":85000,"currency":"IDR","occurredAt":1700000001000}""",
                createdAtMs = 1_700_000_001_000L
            )
        )
        val projection = DoubleEntryLedger.project(accounts, events)
        val statusYellow = DoubleEntryLedger.computeBudgetStatus(
            budget = budget,
            projection = projection,
            periodStartMs = 1_700_000_000_000L,
            periodEndMs = 1_700_100_000_000L
        )
        assertEquals(85_000L, statusYellow.spentMinor)
        assertEquals(15_000L, statusYellow.remainingMinor)
        assertEquals(85, statusYellow.percentageUsed)
        assertEquals(BudgetAlertLevel.YELLOW, statusYellow.alertLevel)
    }

    // Rule 6.12: Debt Partial Payment & Overpayment Prevention
    @Test
    fun rule12_debtPartialPaymentsUpdateRemainingAndRejectOverpayment() {
        val initialDebt = Debt(
            debtId = "debt-1",
            bookId = "book-1",
            counterpartyName = "Budi",
            direction = DebtDirection.RECEIVABLE,
            principalMinor = 300_000L,
            remainingMinor = 300_000L,
            currency = "IDR",
            dueDateMs = null,
            status = DebtStatus.OPEN,
            note = "Pinjam makan"
        )
        val afterFirstPayment = DoubleEntryLedger.applyDebtPayment(initialDebt, 100_000L)
        assertEquals(200_000L, afterFirstPayment.remainingMinor)
        assertEquals(DebtStatus.OPEN, afterFirstPayment.status)

        try {
            DoubleEntryLedger.applyDebtPayment(afterFirstPayment, 250_000L)
            fail("Expected overpayment to be rejected")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message!!.contains("exceeds remaining debt"))
        }

        val paidOff = DoubleEntryLedger.applyDebtPayment(afterFirstPayment, 200_000L)
        assertEquals(0L, paidOff.remainingMinor)
        assertEquals(DebtStatus.PAID, paidOff.status)
    }

    // Rule 6.13: Split Bill Rounding Remainder Deterministic Allocation
    @Test
    fun rule13_splitBillAllocatesRoundingRemainderToFirstParticipant() {
        val shares = DoubleEntryLedger.splitBillEqually(
            totalMinor = 100_000L,
            participants = listOf("Andi", "Budi", "Citra")
        )
        assertEquals(33_334L, shares.getValue("Andi"))
        assertEquals(33_333L, shares.getValue("Budi"))
        assertEquals(33_333L, shares.getValue("Citra"))
        assertEquals(100_000L, shares.values.sum())
    }

    // Rule 6.14: Recurring Transaction Deterministic ID Prevents Duplicates
    @Test
    fun rule14_recurringTransactionIdIsDeterministicAcrossRunsAndDevices() {
        val id1 = DoubleEntryLedger.deriveRecurringTxnId("rule-kost-bulanan", "2026-11-01")
        val id2 = DoubleEntryLedger.deriveRecurringTxnId("rule-kost-bulanan", "2026-11-01")
        val idNextMonth = DoubleEntryLedger.deriveRecurringTxnId("rule-kost-bulanan", "2026-12-01")

        assertEquals(id1, id2)
        assertTrue(id1 != idNextMonth)
    }

    // Rule 6.15: Multi-Device Event Log Commutativity, Encrypted Segments & Clock Drift Guard
    @Test
    fun rule15_multiDeviceEventMergeIsCommutativeAndEncryptsSegments() {
        val evA1 = Event(
            eventId = "ev-a1",
            bookId = "book-1",
            deviceId = "dev-a",
            deviceSeq = 1L,
            hlc = hlcA.now(1_700_000_010_000L),
            eventType = EventTypes.TXN_CREATED,
            payloadJson = """{"txnId":"txn-a1","kind":"EXPENSE","walletAccountId":"acc-bca","categoryAccountId":"cat-makan","amountMinor":35000,"currency":"IDR","occurredAt":1700000010000}""",
            createdAtMs = 1_700_000_010_000L
        )
        val evB1 = Event(
            eventId = "ev-b1",
            bookId = "book-1",
            deviceId = "dev-b",
            deviceSeq = 1L,
            hlc = hlcB.now(1_700_000_012_000L),
            eventType = EventTypes.TXN_CREATED,
            payloadJson = """{"txnId":"txn-b1","kind":"INCOME","walletAccountId":"acc-bca","categoryAccountId":"cat-gaji","amountMinor":500000,"currency":"IDR","occurredAt":1700000012000}""",
            createdAtMs = 1_700_000_012_000L
        )

        val projAB = DoubleEntryLedger.project(accounts, listOf(evA1, evB1))
        val projBA = DoubleEntryLedger.project(accounts, listOf(evB1, evA1))

        assertEquals(
            DoubleEntryLedger.computeWalletBalances(accounts, projAB),
            DoubleEntryLedger.computeWalletBalances(accounts, projBA)
        )

        // Encrypted segment round-trip and idempotent merge
        val bookKey = BookCrypto.generateBookKey()
        val segmentA = SegmentSyncEngine.writeEncryptedSegment("book-1", "dev-a", 1, listOf(evA1), bookKey)
        val segmentB = SegmentSyncEngine.writeEncryptedSegment("book-1", "dev-b", 1, listOf(evB1), bookKey)

        val (mergedEvents, watermarks) = SegmentSyncEngine.mergeRemoteSegments(
            bookId = "book-1",
            bookKey = bookKey,
            existingEvents = emptyList(),
            watermarks = emptyMap(),
            incomingSegments = listOf(segmentB, segmentA, segmentA) // Duplicate segmentA ignored
        )
        assertEquals(2, mergedEvents.size)
        assertEquals(1L, watermarks.getValue("dev-a").lastSeenSeq)
        assertEquals(1L, watermarks.getValue("dev-b").lastSeenSeq)

        // Clock drift guard: reject remote HLC > 24 hours in the future (e.g. year 2035)
        val year2035Ms = 2_051_222_400_000L
        val futureHlc = "${year2035Ms.toString().padStart(15, '0')}-0000-dev-bad"
        try {
            hlcA.receive(futureHlc, localWallMs = 1_700_000_020_000L)
            fail("Expected ClockDriftException for year 2035 timestamp")
        } catch (expected: ClockDriftException) {
            assertTrue(expected.message!!.contains("exceeds maximum allowed future drift"))
        }
    }

    // Rule 6.16: Indonesian Slang Normalizer & AI Draft Confirmation Guard
    @Test
    fun rule16_indonesianNormalizerAndAiDraftConfirmationGuard() {
        assertEquals(35_000L, IndonesianAmountNormalizer.parseAmountsMinor("makan 35rb").first())
        assertEquals(5_000L, IndonesianAmountNormalizer.parseAmountsMinor("parkir goceng").first())
        assertEquals(10_000L, IndonesianAmountNormalizer.parseAmountsMinor("kopi ceban").first())
        assertEquals(1_500_000L, IndonesianAmountNormalizer.parseAmountsMinor("gaji 1,5 jt").first())

        val drafts = LocalAiDraftParser.parseTextToDrafts(
            input = "kopi 25rb, parkir 5rb, nasi padang 35rb pakai QRIS BCA",
            bookId = "book-1",
            accounts = accounts.values.toList(),
            learnedRules = listOf(CategoryRule("r1", "book-1", "parkir", "cat-makan", 1)),
            nowMs = 1_700_000_000_000L
        )
        assertEquals(3, drafts.size)
        assertTrue(drafts.all { !it.confirmed })
        assertEquals(25_000L, drafts[0].amountMinor)
        assertEquals(5_000L, drafts[1].amountMinor)
        assertEquals(35_000L, drafts[2].amountMinor)

        // Guard: unconfirmed draft MUST be rejected
        try {
            confirmDraftToEvent(drafts[0], "dev-a", 1L, hlcA)
            fail("Expected unconfirmed draft to be rejected")
        } catch (expected: IllegalStateException) {
            assertTrue(expected.message!!.contains("must be confirmed"))
        }

        // Confirmed draft produces a valid Event
        val confirmedDraft = drafts[0].copy(confirmed = true)
        val event = confirmDraftToEvent(confirmedDraft, "dev-a", 1L, hlcA)
        assertEquals(EventTypes.TXN_CREATED, event.eventType)
    }
}
