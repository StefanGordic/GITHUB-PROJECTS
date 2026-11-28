package com.example.grocerystore.ui.screens

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.StarBorder
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.grocerystore.domain.Formatters
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.components.CartIconButton
import com.example.grocerystore.ui.components.EmptyState
import com.example.grocerystore.ui.components.GreenTopBar
import com.example.grocerystore.ui.components.MainBottomBar
import com.example.grocerystore.ui.navigation.Routes

@Composable
fun FavoritesScreen(
    viewModel: StoreViewModel,
    onBack: () -> Unit,
    onProductClick: (Int) -> Unit,
    onCartClick: () -> Unit,
    onTabSelected: (String) -> Unit,
) {
    val favorites by viewModel.favoriteProducts.collectAsStateWithLifecycle()
    val favoriteIds by viewModel.favoriteIds.collectAsStateWithLifecycle()
    val cartCount by viewModel.cartCount.collectAsStateWithLifecycle()

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            GreenTopBar(
                title = "Omiljeni",
                onBack = onBack,
                actions = { CartIconButton(count = cartCount, onClick = onCartClick) },
            )
        },
        bottomBar = {
            MainBottomBar(
                currentRoute = Routes.FAVORITES,
                favoritesCount = favoriteIds.size,
                onTabSelected = onTabSelected,
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        ProductGrid(
            products = favorites,
            favoriteIds = favoriteIds,
            contentPadding = padding,
            header = {
                SectionHeader(title = "Vaši favoriti", subtitle = Formatters.products(favorites.size))
            },
            emptyContent = {
                EmptyState(
                    icon = Icons.Rounded.StarBorder,
                    title = "Još nemate omiljenih",
                    message = "Dodirnite zvezdicu na proizvodu i on će se sačuvati ovde, " +
                        "da ga brzo pronađete sledeći put.",
                    actionLabel = "Idi u prodavnicu",
                    onAction = { onTabSelected(Routes.STORE) },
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
