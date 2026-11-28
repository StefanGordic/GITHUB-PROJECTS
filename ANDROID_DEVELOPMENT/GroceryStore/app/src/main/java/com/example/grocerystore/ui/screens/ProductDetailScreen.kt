package com.example.grocerystore.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AddShoppingCart
import androidx.compose.material.icons.rounded.LocalShipping
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.SearchOff
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.grocerystore.data.model.Product
import com.example.grocerystore.domain.CartLogic
import com.example.grocerystore.domain.Formatters
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.components.CartIconButton
import com.example.grocerystore.ui.components.EmptyState
import com.example.grocerystore.ui.components.FavoriteButton
import com.example.grocerystore.ui.components.ProductImage
import com.example.grocerystore.ui.components.QuantitySelector
import com.example.grocerystore.ui.components.Tag
import com.example.grocerystore.ui.theme.Forest

@Composable
fun ProductDetailScreen(
    productId: Int,
    viewModel: StoreViewModel,
    onBack: () -> Unit,
    onCartClick: () -> Unit,
) {
    val product = remember(productId) { viewModel.productById(productId) }
    if (product == null) {
        EmptyState(
            icon = Icons.Rounded.SearchOff,
            title = "Proizvod nije pronađen",
            message = "Ovaj proizvod više nije dostupan.",
            actionLabel = "Nazad",
            onAction = onBack,
        )
        return
    }

    val favoriteIds by viewModel.favoriteIds.collectAsStateWithLifecycle()
    val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()
    var quantity by rememberSaveable(productId) { mutableDoubleStateOf(product.unit.min) }

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    Scaffold(
        bottomBar = {
            AddToCartBar(
                total = CartLogic.roundMoney(product.price * quantity),
                onAddToCart = {
                    viewModel.addToCart(product, quantity)
                    showAddedSnackbar(scope, snackbarHostState, product, onCartClick, quantity)
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(bottom = padding.calculateBottomPadding())
                .verticalScroll(rememberScrollState()),
        ) {
            // Velika slika sa plutajucim dugmadima
            Box {
                ProductImage(
                    imageUrl = product.imageUrl,
                    emoji = product.emoji,
                    contentDescription = product.name,
                    emojiSize = 96.sp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(340.dp)
                        .clip(RoundedCornerShape(bottomStart = 36.dp, bottomEnd = 36.dp)),
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    RoundIconButton(
                        icon = Icons.AutoMirrored.Rounded.ArrowBack,
                        description = "Nazad",
                        onClick = onBack,
                    )
                    Spacer(Modifier.weight(1f))
                    FavoriteButton(
                        isFavorite = product.id in favoriteIds,
                        onToggle = { viewModel.toggleFavorite(product.id) },
                        size = 44.dp,
                    )
                    Spacer(Modifier.width(10.dp))
                    Surface(
                        shape = CircleShape,
                        color = Color.White.copy(alpha = 0.94f),
                        contentColor = Forest,
                        shadowElevation = 3.dp,
                        modifier = Modifier.size(44.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            CartIconButton(count = cartCount, onClick = onCartClick)
                        }
                    }
                }
            }

            ProductInfo(
                product = product,
                quantity = quantity,
                onDecrease = { quantity = CartLogic.decrement(quantity, product.unit) },
                onIncrease = { quantity = CartLogic.increment(quantity, product.unit) },
            )
        }
    }
}

@Composable
private fun ProductInfo(
    product: Product,
    quantity: Double,
    onDecrease: () -> Unit,
    onIncrease: () -> Unit,
) {
    Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 20.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Tag(text = "${product.category.emoji} ${product.category.label}")
            Spacer(Modifier.width(10.dp))
            Icon(
                Icons.Rounded.Place,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(16.dp),
            )
            Spacer(Modifier.width(2.dp))
            Text(
                text = product.origin,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(Modifier.height(12.dp))
        Text(text = product.name, style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(4.dp))
        Text(
            text = Formatters.pricePerUnit(product.price, product.unit),
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.primary,
            fontWeight = FontWeight.Bold,
        )

        Spacer(Modifier.height(24.dp))
        Text("Opis", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(6.dp))
        Text(
            text = product.description,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(24.dp))
        Card(
            shape = MaterialTheme.shapes.large,
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("Količina", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "Korak: ${Formatters.quantity(product.unit.step, product.unit)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                QuantitySelector(
                    quantity = quantity,
                    unit = product.unit,
                    onDecrease = onDecrease,
                    onIncrease = onIncrease,
                    large = true,
                )
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            InfoTile(Icons.Rounded.Spa, "Sveže", "Ubrano u poslednja 48h", Modifier.weight(1f))
            InfoTile(Icons.Rounded.LocalShipping, "Dostava", "Na vašoj adresi za 24h", Modifier.weight(1f))
        }
        Spacer(Modifier.height(8.dp))
    }
}

@Composable
private fun InfoTile(icon: ImageVector, title: String, text: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.primaryContainer,
        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
    ) {
        Column(Modifier.padding(14.dp)) {
            Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.height(6.dp))
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(text, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun AddToCartBar(total: Double, onAddToCart: () -> Unit) {
    Surface(
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 12.dp,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    "Ukupno",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    Formatters.price(total),
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                )
            }
            Button(
                onClick = onAddToCart,
                shape = CircleShape,
                modifier = Modifier.height(54.dp),
            ) {
                Icon(Icons.Rounded.AddShoppingCart, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Dodaj u korpu", style = MaterialTheme.typography.titleSmall)
            }
        }
    }
}

@Composable
private fun RoundIconButton(icon: ImageVector, description: String, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = Color.White.copy(alpha = 0.94f),
        contentColor = Forest,
        shadowElevation = 3.dp,
        modifier = Modifier.size(44.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = description)
        }
    }
}
