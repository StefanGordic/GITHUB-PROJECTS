package com.example.grocerystore.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.example.grocerystore.ui.theme.Mint

/**
 * Slika proizvoda sa interneta. Dok se slika ucitava (ili ako nema interneta)
 * prikazuje se emoji na blagoj zelenoj pozadini, pa ekran nikad nije "prazan".
 */
@Composable
fun ProductImage(
    imageUrl: String,
    emoji: String,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    emojiSize: TextUnit = 44.sp,
) {
    Box(
        modifier = modifier.background(
            Brush.linearGradient(listOf(Mint, Color(0xFFCFE6D5))),
        ),
        contentAlignment = Alignment.Center,
    ) {
        Text(text = emoji, fontSize = emojiSize)
        AsyncImage(
            model = ImageRequest.Builder(LocalContext.current)
                .data(imageUrl)
                .crossfade(true)
                .build(),
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = Modifier.matchParentSize(),
        )
    }
}
