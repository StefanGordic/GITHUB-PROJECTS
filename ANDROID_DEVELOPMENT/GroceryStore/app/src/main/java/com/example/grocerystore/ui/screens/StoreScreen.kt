package com.example.grocerystore.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.calculateEndPadding
import androidx.compose.foundation.layout.calculateStartPadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SearchOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.grocerystore.data.model.Category
import com.example.grocerystore.data.model.Product
import com.example.grocerystore.domain.Formatters
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.components.CartIconButton
import com.example.grocerystore.ui.components.EmptyState
import com.example.grocerystore.ui.components.GreenHeader
import com.example.grocerystore.ui.components.MainBottomBar
import com.example.grocerystore.ui.components.ProductCard
import com.example.grocerystore.ui.navigation.Routes
import com.example.grocerystore.ui.theme.Forest
import com.example.grocerystore.ui.theme.InkSoft
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

@Composable
fun StoreScreen(
    viewModel: StoreViewModel,
    onBack: () -> Unit,
    onProductClick: (Int) -> Unit,
    onCartClick: () -> Unit,
    onTabSelected: (String) -> Unit,
) {
    val products by viewModel.filteredProducts.collectAsStateWithLifecycle()
    val query by viewModel.searchQuery.collectAsStateWithLifecycle()
    val category by viewModel.selectedCategory.collectAsStateWithLifecycle()
    val favoriteIds by viewModel.favoriteIds.collectAsStateWithLifecycle()
    val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            GreenHeader(
                onBack = onBack,
                center = {
                    SearchField(
                        query = query,
                        onQueryChange = viewModel::onSearchQueryChange,
                        modifier = Modifier.weight(1f),
                    )
                },
                actions = { CartIconButton(count = cartCount, onClick = onCartClick) },
                bottomContent = {
                    CategoryFilterRow(
                        selected = category,
                        onSelected = viewModel::onCategorySelected,
                        modifier = Modifier.padding(start = 12.dp, top = 4.dp),
                    )
                },
            )
        },
        bottomBar = {
            MainBottomBar(
                currentRoute = Routes.STORE,
                favoritesCount = favoriteIds.size,
                onTabSelected = onTabSelected,
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        ProductGrid(
            products = products,
            favoriteIds = favoriteIds,
            contentPadding = padding,
            header = {
                val title = category?.label ?: "Svi proizvodi"
                SectionHeader(title = title, subtitle = Formatters.products(products.size))
            },
            emptyContent = {
                EmptyState(
                    icon = Icons.Rounded.SearchOff,
                    title = "Nema rezultata",
                    message = if (query.isBlank()) {
                        "U ovoj kategoriji trenutno nema proizvoda."
                    } else {
                        "Nismo pronašli ništa za \"$query\". Pokušajte sa drugim pojmom."
                    },
                    actionLabel = "Poništi pretragu",
                    onAction = {
                        viewModel.onSearchQueryChange("")
                        viewModel.onCategorySelected(null)
                    },
                )
            },
            onProductClick = onProductClick,
            onToggleFavorite = viewModel::toggleFavorite,
            onQuickAdd = { product ->
                viewModel.addToCart(product, product.unit.min)
                showAddedSnackbar(scope, snackbarHostState, product, onCartClick)
            },
        )
    }
}

/** Mreza proizvoda - deli je ekran prodavnice i ekran omiljenih. */
@Composable
fun ProductGrid(
    products: List<Product>,
    favoriteIds: Set<Int>,
    contentPadding: PaddingValues,
    header: @Composable () -> Unit,
    emptyContent: @Composable () -> Unit,
    onProductClick: (Int) -> Unit,
    onToggleFavorite: (Int) -> Unit,
    onQuickAdd: (Product) -> Unit,
) {
    if (products.isEmpty()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(contentPadding),
        ) { emptyContent() }
        return
    }
    val layoutDirection = LocalLayoutDirection.current
    LazyVerticalGrid(
        columns = GridCells.Adaptive(minSize = 160.dp),
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = contentPadding.calculateStartPadding(layoutDirection) + 16.dp,
            end = contentPadding.calculateEndPadding(layoutDirection) + 16.dp,
            top = contentPadding.calculateTopPadding() + 8.dp,
            bottom = contentPadding.calculateBottomPadding() + 16.dp,
        ),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) { header() }
        items(products, key = { it.id }) { product ->
            ProductCard(
                product = product,
                isFavorite = product.id in favoriteIds,
                onClick = { onProductClick(product.id) },
                onToggleFavorite = { onToggleFavorite(product.id) },
                onQuickAdd = { onQuickAdd(product) },
            )
        }
    }
}

@Composable
fun SectionHeader(title: String, subtitle: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 8.dp, bottom = 2.dp),
        verticalAlignment = Alignment.Bottom,
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.headlineSmall,
            modifier = Modifier.weight(1f),
        )
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

fun showAddedSnackbar(
    scope: CoroutineScope,
    snackbarHostState: SnackbarHostState,
    product: Product,
    onCartClick: () -> Unit,
    quantity: Double = product.unit.min,
) {
    scope.launch {
        snackbarHostState.currentSnackbarData?.dismiss()
        val result = snackbarHostState.showSnackbar(
            message = "Dodato u korpu: ${product.name} · ${Formatters.quantity(quantity, product.unit)}",
            actionLabel = "Korpa",
            withDismissAction = true,
        )
        if (result == SnackbarResult.ActionPerformed) onCartClick()
    }
}

@Composable
private fun SearchField(
    query: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val keyboard = LocalSoftwareKeyboardController.current
    Surface(
        modifier = modifier.height(46.dp),
        shape = CircleShape,
        color = Color.White,
        contentColor = Forest,
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(start = 14.dp, end = 4.dp),
        ) {
            Icon(Icons.Rounded.Search, contentDescription = null, tint = InkSoft)
            Spacer(Modifier.width(8.dp))
            Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                if (query.isEmpty()) {
                    Text(
                        text = "Pretraži voće i povrće…",
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkSoft,
                    )
                }
                BasicTextField(
                    value = query,
                    onValueChange = onQueryChange,
                    singleLine = true,
                    textStyle = MaterialTheme.typography.bodyLarge.copy(color = Color(0xFF1A2B22)),
                    cursorBrush = SolidColor(Forest),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(onSearch = { keyboard?.hide() }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            if (query.isNotEmpty()) {
                IconButton(onClick = { onQueryChange("") }, modifier = Modifier.size(36.dp)) {
                    Icon(Icons.Rounded.Close, contentDescription = "Obriši pretragu", tint = InkSoft)
                }
            }
        }
    }
}

@Composable
private fun CategoryFilterRow(
    selected: Category?,
    onSelected: (Category?) -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        CategoryPill(text = "🧺 Sve", selected = selected == null, onClick = { onSelected(null) })
        Category.entries.forEach { category ->
            CategoryPill(
                text = "${category.emoji} ${category.label}",
                selected = selected == category,
                onClick = { onSelected(category) },
            )
        }
    }
}

@Composable
private fun CategoryPill(text: String, selected: Boolean, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = if (selected) Color.White else Color.White.copy(alpha = 0.15f),
        contentColor = if (selected) Forest else Color.White,
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelLarge,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
        )
    }
}
