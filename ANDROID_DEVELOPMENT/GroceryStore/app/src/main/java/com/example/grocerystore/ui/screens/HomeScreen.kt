package com.example.grocerystore.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.Receipt
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.grocerystore.data.ProductCatalog
import com.example.grocerystore.ui.components.ProductImage
import com.example.grocerystore.ui.theme.Forest
import com.example.grocerystore.ui.theme.ForestDark
import com.example.grocerystore.ui.theme.GroceryStoreTheme
import com.example.grocerystore.ui.theme.Leaf

@Composable
fun HomeScreen(
    onGoToStore: () -> Unit,
    onFavoritesClick: () -> Unit,
    onOrdersClick: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ForestDark, Forest, Leaf))),
    ) {
        // Dekorativni krugovi u pozadini
        Box(
            Modifier
                .size(320.dp)
                .offset(x = 180.dp, y = (-80).dp)
                .background(Color.White.copy(alpha = 0.06f), CircleShape),
        )
        Box(
            Modifier
                .size(240.dp)
                .align(Alignment.BottomStart)
                .offset(x = (-90).dp, y = (-140).dp)
                .background(Color.White.copy(alpha = 0.05f), CircleShape),
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            // Logo
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(Color.White, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Rounded.Eco, contentDescription = null, tint = Forest)
                }
                Spacer(Modifier.width(12.dp))
                Text(
                    text = "Grocery Store",
                    style = MaterialTheme.typography.titleLarge,
                    color = Color.White,
                )
            }

            Spacer(Modifier.height(32.dp))

            // Kolaz slika proizvoda
            ProductCollage()

            Spacer(Modifier.height(32.dp))

            Text(
                text = "Sveže sa njive,\npravo na vaš sto",
                style = MaterialTheme.typography.displaySmall,
                color = Color.White,
            )
            Spacer(Modifier.height(12.dp))
            Text(
                text = "Pažljivo birano voće i povrće od lokalnih proizvođača. " +
                    "Naručite za par dodira i uživajte u pravom ukusu.",
                style = MaterialTheme.typography.bodyLarge,
                color = Color.White.copy(alpha = 0.85f),
            )
            Spacer(Modifier.height(36.dp))

            Button(
                onClick = onGoToStore,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(58.dp),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color.White,
                    contentColor = Forest,
                ),
            ) {
                Text("Idi u prodavnicu", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.width(8.dp))
                Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null)
            }
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                HomeLink(icon = Icons.Rounded.Star, text = "Omiljeni", onClick = onFavoritesClick)
                HomeLink(icon = Icons.Rounded.Receipt, text = "Moje porudžbine", onClick = onOrdersClick)
            }
        }
    }
}

@Composable
private fun ProductCollage() {
    val ids = listOf(4, 13, 1) // jagoda, paradajz, jabuka
    val products = ids.mapNotNull { ProductCatalog.findById(it) }
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(170.dp),
        contentAlignment = Alignment.Center,
    ) {
        products.forEachIndexed { index, product ->
            val size = if (index == 1) 150.dp else 112.dp
            val offsetX = when (index) {
                0 -> (-100).dp
                2 -> 100.dp
                else -> 0.dp
            }
            ProductImage(
                imageUrl = product.imageUrl,
                emoji = product.emoji,
                contentDescription = null,
                emojiSize = 40.sp,
                modifier = Modifier
                    .offset(x = offsetX, y = if (index == 1) 0.dp else 16.dp)
                    .size(size)
                    .clip(CircleShape)
                    .border(4.dp, Color.White, CircleShape),
            )
        }
    }
}

@Composable
private fun HomeLink(icon: ImageVector, text: String, onClick: () -> Unit) {
    TextButton(
        onClick = onClick,
        colors = ButtonDefaults.textButtonColors(contentColor = Color.White),
    ) {
        Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text(text)
    }
}

@Preview(showBackground = true)
@Composable
private fun HomeScreenPreview() {
    GroceryStoreTheme { HomeScreen({}, {}, {}) }
}
