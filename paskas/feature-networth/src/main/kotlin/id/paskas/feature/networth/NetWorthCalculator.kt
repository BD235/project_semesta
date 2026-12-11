package id.paskas.feature.networth

import id.paskas.core.model.Account
import id.paskas.core.model.AccountType
import id.paskas.core.model.Debt
import id.paskas.core.model.DebtDirection
import id.paskas.core.model.DebtStatus

data class NetWorthBreakdown(
    val liquidCashMinor: Long,
    val nonLiquidAssetsMinor: Long,
    val receivablesMinor: Long,
    val creditCardLiabilitiesMinor: Long,
    val payablesMinor: Long,
    val totalAssetsMinor: Long,
    val totalLiabilitiesMinor: Long,
    val netWorthMinor: Long
)

/**
 * Deterministic Net Worth calculator combining liquid wallets, assets, receivables,
 * credit card balances, and open payable debts.
 */
object NetWorthCalculator {
    fun computeNetWorth(
        accounts: Map<String, Account>,
        walletBalances: Map<String, Long>,
        debts: List<Debt>
    ): NetWorthBreakdown {
        var liquidCash = 0L
        var nonLiquidAssets = 0L
        var ccLiabilities = 0L

        for ((id, account) in accounts) {
            val bal = walletBalances[id] ?: 0L
            when (account.type) {
                AccountType.WALLET -> liquidCash += bal
                AccountType.ASSET -> nonLiquidAssets += bal
                AccountType.CREDIT_CARD, AccountType.LIABILITY -> {
                    if (bal < 0L) ccLiabilities += kotlin.math.abs(bal)
                }
                else -> {}
            }
        }

        val receivables = debts
            .filter { it.status == DebtStatus.OPEN && it.direction == DebtDirection.RECEIVABLE }
            .sumOf { it.remainingMinor }

        val payables = debts
            .filter { it.status == DebtStatus.OPEN && it.direction == DebtDirection.PAYABLE }
            .sumOf { it.remainingMinor }

        val totalAssets = liquidCash + nonLiquidAssets + receivables
        val totalLiabilities = ccLiabilities + payables

        return NetWorthBreakdown(
            liquidCashMinor = liquidCash,
            nonLiquidAssetsMinor = nonLiquidAssets,
            receivablesMinor = receivables,
            creditCardLiabilitiesMinor = ccLiabilities,
            payablesMinor = payables,
            totalAssetsMinor = totalAssets,
            totalLiabilitiesMinor = totalLiabilities,
            netWorthMinor = totalAssets - totalLiabilities
        )
    }
}
