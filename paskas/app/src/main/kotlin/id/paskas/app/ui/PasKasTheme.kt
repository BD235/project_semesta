package id.paskas.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Locale

val EmeraldPrimary = Color(0xFF0F766E)
val EmeraldDark = Color(0xFF115E59)
val EmeraldSurface = Color(0xFFF0FDFA)
val SlateBackground = Color(0xFFF8FAFC)
val SlateSurface = Color(0xFFFFFFFF)
val SlateTextPrimary = Color(0xFF0F172A)
val SlateTextSecondary = Color(0xFF475569)
val ExpenseRed = Color(0xFFDC2626)
val IncomeGreen = Color(0xFF059669)
val WarningAmber = Color(0xFFD97706)

private val PasKasColorScheme = lightColorScheme(
    primary = EmeraldPrimary,
    onPrimary = Color.White,
    primaryContainer = EmeraldSurface,
    onPrimaryContainer = EmeraldDark,
    secondary = SlateTextSecondary,
    background = SlateBackground,
    surface = SlateSurface,
    onBackground = SlateTextPrimary,
    onSurface = SlateTextPrimary,
    error = ExpenseRed
)

private val PasKasTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        letterSpacing = (-0.5).sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp
    )
)

@Composable
fun PasKasTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = PasKasColorScheme,
        typography = PasKasTypography,
        content = content
    )
}

/**
 * Formats integer minor units into Indonesian Rupiah currency format without floating-point errors.
 */
object CurrencyFormatter {
    private val idrFormat = NumberFormat.getNumberInstance(Locale("id", "ID"))

    fun formatIdr(amountMinor: Long, masked: Boolean = false): String {
        if (masked) return "Rp •••••••"
        val prefix = if (amountMinor < 0L) "-Rp " else "Rp "
        return prefix + idrFormat.format(kotlin.math.abs(amountMinor))
    }
}
