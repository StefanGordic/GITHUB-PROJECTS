package com.example.grocerystore.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Receipt
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.grocerystore.data.ProductCatalog
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.data.model.OrderLine
import com.example.grocerystore.domain.Formatters
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.components.CartIconButton
import com.example.grocerystore.ui.components.EmptyState
import com.example.grocerystore.ui.components.GreenTopBar
import com.example.grocerystore.ui.components.MainBottomBar
import com.example.grocerystore.ui.components.ProductImage
import com.example.grocerystore.ui.components.Tag
import com.example.grocerystore.ui.navigation.Routes

@Composable
fun OrdersScreen(
    viewModel: StoreViewModel,
    onBack: () -> Unit,
    onCartClick: () -> Unit,
    onTabSelected: (String) -> Unit,
) {
    val orders by viewModel.orders.collectAsStateWithLifecycle()
    val favoriteIds by viewModel.favoriteIds.collectAsStateWithLifecycle()
    val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()

    Scaffold(
        topBar = {
            GreenTopBar(
                title = "Moje porudžbine",
                onBack = onBack,
                actions = { CartIconButton(count = cartCount, onClick = onCartClick) },
            )
        },
        bottomBar = {
            MainBottomBar(
                currentRoute = Routes.ORDERS,
                favoritesCount = favoriteIds.size,
                onTabSelected = onTabSelected,
            )
        },
    ) { padding ->
        if (orders.isEmpty()) {
            EmptyState(
                icon = Icons.Rounded.Receipt,
                title = "Još nema porudžbina",
                message = "Kada platite korpu, porudžbina će se pojaviti ovde " +
                    "zajedno sa svim stavkama i iznosom.",
                actionLabel = "Idi u prodavnicu",
                onAction = { onTabSelected(Routes.STORE) },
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
                    val spent = orders.sumOf { it.total }
                    SectionHeader(
                        title = "Istorija kupovine",
                        subtitle = "Ukupno ${Formatters.price(spent)}",
                    )
                }
                items(orders, key = { it.id }) { order -> OrderCard(order) }
            }
        }
    }
}

@Composable
private fun OrderCard(order: Order) {
    var expanded by rememberSaveable(order.id) { mutableStateOf(false) }
    val arrowRotation by animateFloatAsState(if (expanded) 180f else 0f, label = "arrow")

    Card(
        onClick = { expanded = !expanded },
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(MaterialTheme.colorScheme.primaryContainer, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Rounded.Receipt,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                    )
                }
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text("Porudžbina #${order.id}", style = MaterialTheme.typography.titleMedium)
                    Text(
                        Formatters.dateTime(order.createdAt),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Tag(text = "✓ Plaćeno")
            }

            Spacer(Modifier.height(14.dp))

            Row(verticalAlignment = Alignment.CenterVertically) {
                OrderThumbnails(order.lines)
                Spacer(Modifier.weight(1f))
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        Formatters.price(order.total),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            Formatters.orderItems(order.lines.size),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Icon(
                            Icons.Rounded.ExpandMore,
                            contentDescription = if (expanded) "Sakrij stavke" else "Prikaži stavke",
                            modifier = Modifier
                                .size(20.dp)
                                .rotate(arrowRotation),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            AnimatedVisibility(
                visible = expanded,
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut(),
            ) {
                Column {
                    HorizontalDivider(
                        modifier = Modifier.padding(vertical = 12.dp),
                        color = MaterialTheme.colorScheme.outlineVariant,
                    )
                    order.lines.forEach { line -> OrderLineRow(line) }
                }
            }
        }
    }
}

@Composable
private fun OrderThumbnails(lines: List<OrderLine>) {
    val visible = lines.take(4)
    val extra = lines.size - visible.size
    Box(modifier = Modifier.height(40.dp)) {
        visible.forEachIndexed { index, line ->
            ProductImage(
                imageUrl = line.imageUrl,
                emoji = emojiFor(line.productId),
                contentDescription = null,
                emojiSize = 16.sp,
                modifier = Modifier
                    .offset(x = (index * 28).dp)
                    .size(40.dp)
                    .clip(CircleShape)
                    .border(2.dp, MaterialTheme.colorScheme.surface, CircleShape),
            )
        }
        if (extra > 0) {
            Box(
                modifier = Modifier
                    .offset(x = (visible.size * 28).dp)
                    .size(40.dp)
                    .background(MaterialTheme.colorScheme.primaryContainer, CircleShape)
                    .border(2.dp, MaterialTheme.colorScheme.surface, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    "+$extra",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
        }
    }
}

@Composable
private fun OrderLineRow(line: OrderLine) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(emojiFor(line.productId), fontSize = 20.sp)
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
            Text(
                line.productName,
                style = MaterialTheme.typography.bodyLarge,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                "${Formatters.quantity(line.quantity, line.unit)} × ${Formatters.price(line.unitPrice)}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Text(
            Formatters.price(line.lineTotal),
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

private fun emojiFor(productId: Int): String = ProductCatalog.findById(productId)?.emoji ?: "🛒"
