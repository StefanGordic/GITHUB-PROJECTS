package com.example.grocerystore.ui.navigation

import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.screens.CartScreen
import com.example.grocerystore.ui.screens.FavoritesScreen
import com.example.grocerystore.ui.screens.HomeScreen
import com.example.grocerystore.ui.screens.OrdersScreen
import com.example.grocerystore.ui.screens.ProductDetailScreen
import com.example.grocerystore.ui.screens.StoreScreen

@Composable
fun GroceryNavHost(
    viewModel: StoreViewModel,
    navController: NavHostController = rememberNavController(),
) {
    val goBack: () -> Unit = { navController.navigateUp() }

    // Prelazak izmedju tabova donjeg menija (Prodavnica / Omiljeni / Porudzbine).
    // Pocetna strana ostaje na dnu steka, pa "nazad" sa bilo kog taba vodi na nju.
    val navigateToTab: (String) -> Unit = { route ->
        navController.navigate(route) {
            popUpTo(Routes.HOME) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }
    val openCart: () -> Unit = { navController.navigate(Routes.CART) { launchSingleTop = true } }
    val openProduct: (Int) -> Unit = { id -> navController.navigate(Routes.product(id)) }

    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
        enterTransition = { fadeIn(tween(250)) + slideInHorizontally(tween(250)) { it / 10 } },
        exitTransition = { fadeOut(tween(200)) },
        popEnterTransition = { fadeIn(tween(250)) },
        popExitTransition = { fadeOut(tween(200)) + slideOutHorizontally(tween(250)) { it / 10 } },
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                onGoToStore = { navigateToTab(Routes.STORE) },
                onFavoritesClick = { navigateToTab(Routes.FAVORITES) },
                onOrdersClick = { navigateToTab(Routes.ORDERS) },
            )
        }
        composable(Routes.STORE) {
            StoreScreen(
                viewModel = viewModel,
                onBack = goBack,
                onProductClick = openProduct,
                onCartClick = openCart,
                onTabSelected = navigateToTab,
            )
        }
        composable(Routes.FAVORITES) {
            FavoritesScreen(
                viewModel = viewModel,
                onBack = goBack,
                onProductClick = openProduct,
                onCartClick = openCart,
                onTabSelected = navigateToTab,
            )
        }
        composable(Routes.ORDERS) {
            OrdersScreen(
                viewModel = viewModel,
                onBack = goBack,
                onCartClick = openCart,
                onTabSelected = navigateToTab,
            )
        }
        composable(
            route = Routes.PRODUCT,
            arguments = listOf(navArgument(Routes.PRODUCT_ARG) { type = NavType.IntType }),
        ) { entry ->
            ProductDetailScreen(
                productId = entry.arguments?.getInt(Routes.PRODUCT_ARG) ?: -1,
                viewModel = viewModel,
                onBack = goBack,
                onCartClick = openCart,
            )
        }
        composable(Routes.CART) {
            CartScreen(
                viewModel = viewModel,
                onBack = goBack,
                onGoToStore = {
                    navController.popBackStack(Routes.CART, inclusive = true)
                    navigateToTab(Routes.STORE)
                },
                onGoToOrders = {
                    navController.popBackStack(Routes.CART, inclusive = true)
                    navigateToTab(Routes.ORDERS)
                },
            )
        }
    }
}
