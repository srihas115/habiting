package com.habiting.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.habiting.app.data.auth.AppearanceMode

@Immutable
data class HabitingColors(
    val background: Color,
    val surface: Color,
    val surfaceMuted: Color,
    val foreground: Color,
    val foregroundMuted: Color,
    val border: Color,
    val borderStrong: Color,
    val primary: Color,
    val primaryHover: Color,
    val onPrimary: Color,
    val habitProgress: Color,
    val habitTint: Color,
    val quitProgress: Color,
    val onQuit: Color,
    val quitTint: Color,
    val warning: Color,
    val warningTint: Color,
    val danger: Color,
    val onDanger: Color,
    val dangerTint: Color,
    val isDark: Boolean,
)

private val LightHabitingColors = HabitingColors(
    background = Color(0xFFF7F8FA),
    surface = Color(0xFFFFFFFF),
    surfaceMuted = Color(0xFFEEF0F3),
    foreground = Color(0xFF191B22),
    foregroundMuted = Color(0xFF606774),
    border = Color(0xFFDEE2E8),
    borderStrong = Color(0xFF88909D),
    primary = Color(0xFF16734B),
    primaryHover = Color(0xFF115D3C),
    onPrimary = Color(0xFFFFFFFF),
    habitProgress = Color(0xFF16734B),
    habitTint = Color(0xFFEAF3EE),
    quitProgress = Color(0xFF7153B7),
    onQuit = Color(0xFFFFFFFF),
    quitTint = Color(0xFFF0ECF8),
    warning = Color(0xFF8A5900),
    warningTint = Color(0xFFFAF3E4),
    danger = Color(0xFFB43246),
    onDanger = Color(0xFFFFFFFF),
    dangerTint = Color(0xFFFBECEE),
    isDark = false,
)

private val DarkHabitingColors = HabitingColors(
    background = Color(0xFF101113),
    surface = Color(0xFF191B1F),
    surfaceMuted = Color(0xFF23262C),
    foreground = Color(0xFFF2F3F5),
    foregroundMuted = Color(0xFFA8AFBC),
    border = Color(0xFF343840),
    borderStrong = Color(0xFF686F7D),
    primary = Color(0xFF63D6A0),
    primaryHover = Color(0xFF87E3B7),
    onPrimary = Color(0xFF10271C),
    habitProgress = Color(0xFF63D6A0),
    habitTint = Color(0xFF1D3027),
    quitProgress = Color(0xFFB39AE9),
    onQuit = Color(0xFF1B122E),
    quitTint = Color(0xFF2B253A),
    warning = Color(0xFFE8BA67),
    warningTint = Color(0xFF332712),
    danger = Color(0xFFF292A2),
    onDanger = Color(0xFF2C0D14),
    dangerTint = Color(0xFF381D23),
    isDark = true,
)

val LocalHabitingColors = staticCompositionLocalOf { LightHabitingColors }

private val HabitingTypography = Typography(
    displayLarge = TextStyle(
        fontSize = 48.sp,
        lineHeight = 52.sp,
        fontWeight = FontWeight.Medium,
        letterSpacing = (-1.4).sp,
        fontFeatureSettings = "tnum",
    ),
    headlineMedium = TextStyle(
        fontSize = 28.sp,
        lineHeight = 32.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.8).sp,
    ),
    titleMedium = TextStyle(
        fontSize = 18.sp,
        lineHeight = 25.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.2).sp,
    ),
    bodyLarge = TextStyle(
        fontSize = 16.sp,
        lineHeight = 24.sp,
        fontWeight = FontWeight.Normal,
    ),
    bodyMedium = TextStyle(
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Medium,
    ),
    labelMedium = TextStyle(
        fontSize = 12.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.Normal,
    ),
    labelSmall = TextStyle(
        fontSize = 11.sp,
        lineHeight = 16.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 1.2.sp,
    ),
)

@Composable
fun HabitingTheme(
    appearance: AppearanceMode = AppearanceMode.SYSTEM,
    content: @Composable () -> Unit,
) {
    val systemDark = isSystemInDarkTheme()
    val useDark = when (appearance) {
        AppearanceMode.SYSTEM -> systemDark
        AppearanceMode.LIGHT -> false
        AppearanceMode.DARK -> true
    }

    val colors = if (useDark) DarkHabitingColors else LightHabitingColors

    val materialScheme = if (useDark) {
        darkColorScheme(
            primary = colors.primary,
            onPrimary = colors.onPrimary,
            primaryContainer = colors.habitTint,
            onPrimaryContainer = colors.primary,
            secondary = colors.quitProgress,
            onSecondary = colors.onQuit,
            secondaryContainer = colors.quitTint,
            onSecondaryContainer = colors.quitProgress,
            background = colors.background,
            onBackground = colors.foreground,
            surface = colors.surface,
            onSurface = colors.foreground,
            surfaceVariant = colors.surfaceMuted,
            onSurfaceVariant = colors.foregroundMuted,
            outline = colors.borderStrong,
            outlineVariant = colors.border,
            error = colors.danger,
            onError = colors.onDanger,
            errorContainer = colors.dangerTint,
        )
    } else {
        lightColorScheme(
            primary = colors.primary,
            onPrimary = colors.onPrimary,
            primaryContainer = colors.habitTint,
            onPrimaryContainer = colors.primary,
            secondary = colors.quitProgress,
            onSecondary = colors.onQuit,
            secondaryContainer = colors.quitTint,
            onSecondaryContainer = colors.quitProgress,
            background = colors.background,
            onBackground = colors.foreground,
            surface = colors.surface,
            onSurface = colors.foreground,
            surfaceVariant = colors.surfaceMuted,
            onSurfaceVariant = colors.foregroundMuted,
            outline = colors.borderStrong,
            outlineVariant = colors.border,
            error = colors.danger,
            onError = colors.onDanger,
            errorContainer = colors.dangerTint,
        )
    }

    CompositionLocalProvider(LocalHabitingColors provides colors) {
        MaterialTheme(
            colorScheme = materialScheme,
            typography = HabitingTypography,
            content = content,
        )
    }
}
