package id.paskas.feature.business

data class UmkmProduct(
    val productId: String,
    val name: String,
    val sellPriceMinor: Long,
    val cogsMinor: Long // Harga Pokok Penjualan (HPP)
)

data class UmkmSaleLine(
    val product: UmkmProduct,
    val quantity: Int
)

data class UmkmProfitSummary(
    val grossRevenueMinor: Long,
    val totalCogsMinor: Long,
    val grossProfitMinor: Long,
    val operatingExpenseMinor: Long,
    val netProfitMinor: Long
)

/**
 * Deterministic UMKM Freelancer/Micro-business POS & Profit Engine and Indonesian Local Tradition Planner.
 * Zero floating-point arithmetic.
 */
object UmkmPosAndProfitEngine {

    fun calculateProfitSummary(
        sales: List<UmkmSaleLine>,
        operatingExpenseMinor: Long
    ): UmkmProfitSummary {
        require(operatingExpenseMinor >= 0L) { "Operating expense must be non-negative" }
        var revenue = 0L
        var cogs = 0L
        for (line in sales) {
            require(line.quantity > 0) { "Sale quantity must be positive" }
            revenue += line.product.sellPriceMinor * line.quantity.toLong()
            cogs += line.product.cogsMinor * line.quantity.toLong()
        }
        val grossProfit = revenue - cogs
        val netProfit = grossProfit - operatingExpenseMinor
        return UmkmProfitSummary(
            grossRevenueMinor = revenue,
            totalCogsMinor = cogs,
            grossProfitMinor = grossProfit,
            operatingExpenseMinor = operatingExpenseMinor,
            netProfitMinor = netProfit
        )
    }

    /**
     * Calculates Zakat Maal (2.5% = 25 / 1000) deterministically in integer minor units
     * when net liquid assets exceed the Nisab threshold.
     */
    fun calculateZakatMaalMinor(
        netLiquidAssetsMinor: Long,
        nisabThresholdMinor: Long
    ): Long {
        if (netLiquidAssetsMinor < nisabThresholdMinor || netLiquidAssetsMinor <= 0L) return 0L
        return (netLiquidAssetsMinor * 25L) / 1_000L
    }
}
