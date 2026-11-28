package com.example.grocerystore.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.ShoppingCart
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.domain.Formatters
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.components.EmptyState
import com.example.grocerystore.ui.components.GreenTopBar
import com.example.grocerystore.ui.components.ProductImage
import com.example.grocerystore.ui.components.QuantitySelector
import kotlinx.coroutines.launch

@Composable
fun CartScreen(
    viewModel: StoreViewModel,
    onBack: () -> Unit,
    onGoToStore: () -> Unit,
    onGoToOrders: () -> Unit,
) {
    val items by viewModel.cartItems.collectAsStateWithLifecycle()
    val total by viewModel.cartTotal.collectAsStateWithLifecycle()

    var showConfirmDialog by remember { mutableStateOf(false) }
    var placedOrder by remember { mutableStateOf<Order?>(null) }

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = { GreenTopBar(title = "Korpa", onBack = onBack) },
        bottomBar = {
            if (items.isNotEmpty()) {
                CheckoutBar(total = total, onPay = { showConfirmDialog = true })
            }
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        if (items.isEmpty()) {
            EmptyState(
                icon = Icons.Rounded.ShoppingCart,
                title = "Vaša korpa je prazna",
                message = "Dodajte sveže voće i povrće iz prodavnice i ono će se pojaviti ovde.",
                actionLabel = "Idi u prodavnicu",
                onAction = onGoToStore,
                modifier = Modifier.padding(padding),
            )
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(
                    start = 16.dp,
                    end = 16.dp,
                    top = padding.calculateTopPadding() + 16.dp,
                    bottom = padding.calculateBottomPadding() + 16.dp,
                ),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    SectionHeader(title = "Vaše namirnice", subtitle = Formatters.products(items.size))
                }
                items(items, key = { it.product.id }) { item ->
                    CartItemRow(
                        item = item,
                        onIncrease = { viewModel.increaseQuantity(item) },
                        onDecrease = { viewModel.decreaseQuantity(item) },
                        onRemove = {
                            viewModel.removeFromCart(item.product.id)
                            scope.launch {
                                snackbarHostState.currentSnackbarData?.dismiss()
                                val result = snackbarHostState.showSnackbar(
                                    message = "${item.product.name} je uklonjen iz korpe",
                                    actionLabel = "Poništi",
                                )
                                if (result == SnackbarResult.ActionPerformed) {
                                    viewModel.restoreCartItem(item)
                                }
                            }
                        },
                    )
                }
                item { OrderSummary(total = total) }
            }
        }
    }

    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showConfirmDialog = false },
            icon = { Icon(Icons.Rounded.Payments, contentDescription = null) },
            title = { Text("Potvrda plaćanja") },
            text = {
                Text(
                    "Ukupno za plaćanje: ${Formatters.price(total)}\n\n" +
                        "Ovo je demo aplikacija – stvarno plaćanje se ne vrši, " +
                        "a porudžbina se čuva u listi vaših porudžbina.",
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showConfirmDialog = false
                        viewModel.checkout { order -> placedOrder = order }
                    },
                    shape = CircleShape,
                ) { Text("Plati") }
            },
            dismissButton = {
                TextButton(onClick = { showConfirmDialog = false }) { Text("Odustani") }
            },
        )
    }

    placedOrder?.let { order ->
        AlertDialog(
            onDismissRequest = {
                placedOrder = null
                onGoToStore()
            },
            icon = {
                Icon(
                    Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(48.dp),
                )
            },
            title = { Text("Hvala na kupovini!") },
            text = {
                Text(
                    "Porudžbina #${order.id} u iznosu od ${Formatters.price(order.total)} " +
                        "je uspešno plaćena. Možete je pogledati u listi porudžbina.",
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        placedOrder = null
                        onGoToOrders()
                    },
                    shape = CircleShape,
                ) { Text("Moje porudžbine") }
            },
            dismissButton = {
                TextButton(onClick = {
                    placedOrder = null
                    onGoToStore()
                }) { Text("Nastavi kupovinu") }
            },
        )
    }
}

@Composable
private fun CartItemRow(
    item: CartItem,
    onIncrease: () -> Unit,
    onDecrease: () -> Unit,
    onRemove: () -> Unit,
) {
    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ProductImage(
                imageUrl = item.product.imageUrl,
                emoji = item.product.emoji,
                contentDescription = item.product.name,
                emojiSize = 30.sp,
                modifier = Modifier
                    .size(84.dp)
                    .clip(RoundedCornerShape(18.dp)),
            )
            Spacer(Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.Top) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            item.product.name,
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            Formatters.pricePerUnit(item.product.price, item.product.unit),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    IconButton(onClick = onRemove, modifier = Modifier.size(32.dp)) {
                        Icon(
                            Icons.Rounded.DeleteOutline,
                            contentDescription = "Ukloni ${item.product.name} iz korpe",
                            tint = MaterialTheme.colorScheme.error,
                        )
                    }
                }
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    QuantitySelector(
                        quantity = item.quantity,
                        unit = item.product.unit,
                        onDecrease = onDecrease,
                        onIncrease = onIncrease,
                    )
                    Spacer(Modifier.weight(1f))
                    Text(
                        Formatters.price(item.lineTotal),
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}

@Composable
private fun OrderSummary(total: Double) {
    Surface(
        shape = MaterialTheme.shapes.large,
        color = MaterialTheme.colorScheme.primaryContainer,
        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            SummaryRow("Međuzbir", Formatters.price(total))
            SummaryRow("Dostava", "Besplatna")
            HorizontalDivider(
                modifier = Modifier.padding(vertical = 8.dp),
                color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f),
            )
            SummaryRow("Ukupno", Formatters.price(total), emphasized = true)
        }
    }
}

@Composable
private fun SummaryRow(label: String, value: String, emphasized: Boolean = false) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 3.dp),
    ) {
        Text(
            label,
            style = if (emphasized) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            modifier = Modifier.weight(1f),
        )
        Text(
            value,
            style = if (emphasized) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            fontWeight = if (emphasized) FontWeight.Bold else FontWeight.Normal,
        )
    }
}

@Composable
private fun CheckoutBar(total: Double, onPay: () -> Unit) {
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
                    "Za plaćanje",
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
                onClick = onPay,
                shape = CircleShape,
                modifier = Modifier.height(54.dp),
            ) {
                Icon(Icons.Rounded.Payments, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Plati", style = MaterialTheme.typography.titleSmall)
            }
        }
    }
}
