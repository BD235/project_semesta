package id.paskas.feature.quickentry

/**
 * Built-in integer calculator for Quick Entry ("25000 + 12000 - 5000" -> 32000L).
 * Evaluates addition, subtraction, and multiplication deterministically without floating point.
 */
object QuickEntryCalculator {
    fun evaluateExpressionMinor(expression: String): Long {
        val cleaned = expression.replace(".", "").replace(" ", "")
        if (cleaned.isBlank()) return 0L

        var total = 0L
        var currentNumber = 0L
        var lastOperator = '+'

        for (i in cleaned.indices) {
            val ch = cleaned[i]
            if (ch.isDigit()) {
                currentNumber = currentNumber * 10L + (ch - '0')
            }
            if (!ch.isDigit() || i == cleaned.lastIndex) {
                when (lastOperator) {
                    '+' -> total += currentNumber
                    '-' -> total -= currentNumber
                    '*', 'x', 'X' -> total *= currentNumber
                }
                lastOperator = ch
                currentNumber = 0L
            }
        }
        return total.coerceAtLeast(0L)
    }
}
