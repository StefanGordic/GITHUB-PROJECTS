package com.example.grocerystore.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Receipt
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.grocerystore.ui.navigation.Routes
import com.example.grocerystore.ui.theme.Honey

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab(Routes.STORE, "Prodavnica", Icons.Rounded.Storefront),
    Tab(Routes.FAVORITES, "Omiljeni", Icons.Rounded.Star),
    Tab(Routes.ORDERS, "Porudžbine", Icons.Rounded.Receipt),
)

/** Donji meni: Prodavnica / Omiljeni / Porudzbine. */
@Composable
fun MainBottomBar(
    currentRoute: String,
    favoritesCount: Int,
    onTabSelected: (String) -> Unit,
) {
    NavigationBar(
        containerColor = MaterialTheme.colorScheme.surface,
        tonalElevation = 0.dp,
    ) {
        tabs.forEach { tab ->
            NavigationBarItem(
                selected = currentRoute == tab.route,
                onClick = { if (currentRoute != tab.route) onTabSelected(tab.route) },
                icon = {
                    if (tab.route == Routes.FAVORITES && favoritesCount > 0) {
                        BadgedBox(badge = {
                            Badge(containerColor = Honey, contentColor = Color.White) {
                                Text(favoritesCount.toString())
                            }
                        }) { Icon(tab.icon, contentDescription = null) }
                    } else {
                        Icon(tab.icon, contentDescription = null)
                    }
                },
                label = { Text(tab.label) },
                colors = NavigationBarItemDefaults.colors(
                    selectedIconColor = MaterialTheme.colorScheme.primary,
                    selectedTextColor = MaterialTheme.colorScheme.primary,
                    indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                ),
            )
        }
    }
}
