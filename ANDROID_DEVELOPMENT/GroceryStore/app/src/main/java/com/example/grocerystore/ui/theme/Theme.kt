package com.example.grocerystore.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val LightColors = lightColorScheme(
    primary = Forest,
    onPrimary = Color.White,
    primaryContainer = Mint,
    onPrimaryContainer = ForestDark,
    secondary = Leaf,
    onSecondary = Color.White,
    secondaryContainer = Mint,
    onSecondaryContainer = ForestDark,
    tertiary = Honey,
    onTertiary = Color.White,
    tertiaryContainer = HoneyLight,
    onTertiaryContainer = Color(0xFF5A3A00),
    background = Cream,
    onBackground = Ink,
    surface = Color.White,
    onSurface = Ink,
    surfaceVariant = Mint,
    onSurfaceVariant = InkSoft,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF2F7F1),
    surfaceContainer = Color(0xFFEDF4EC),
    surfaceContainerHigh = Color(0xFFE7F0E6),
    surfaceContainerHighest = Color(0xFFE1ECE0),
    outline = Sage,
    outlineVariant = Color(0xFFD5E5D8),
    error = Tomato,
)

private val DarkColors = darkColorScheme(
    primary = Sage,
    onPrimary = ForestDark,
    primaryContainer = Forest,
    onPrimaryContainer = Mint,
    secondary = Leaf,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFF2A4A36),
    onSecondaryContainer = Mint,
    tertiary = Honey,
    onTertiary = Color(0xFF3D2700),
    tertiaryContainer = Color(0xFF5A3A00),
    onTertiaryContainer = HoneyLight,
    background = NightBackground,
    onBackground = Color(0xFFE3EDE5),
    surface = NightSurface,
    onSurface = Color(0xFFE3EDE5),
    surfaceVariant = NightSurfaceHigh,
    onSurfaceVariant = Color(0xFFB4C4B9),
    surfaceContainerLowest = NightBackground,
    surfaceContainerLow = NightSurface,
    surfaceContainer = NightSurface,
    surfaceContainerHigh = NightSurfaceHigh,
    surfaceContainerHighest = Color(0xFF284032),
    outline = Color(0xFF52705C),
    outlineVariant = Color(0xFF2F4A39),
    error = Color(0xFFF2A79C),
)

private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

@Composable
fun GroceryStoreTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = AppTypography,
        shapes = AppShapes,
        content = content,
    )
}
