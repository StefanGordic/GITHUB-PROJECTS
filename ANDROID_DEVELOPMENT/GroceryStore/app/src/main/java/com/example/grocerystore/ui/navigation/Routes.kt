package com.example.grocerystore.ui.navigation

object Routes {
    const val HOME = "home"
    const val STORE = "store"
    const val FAVORITES = "favorites"
    const val ORDERS = "orders"
    const val CART = "cart"
    const val PRODUCT_ARG = "productId"
    const val PRODUCT = "product/{$PRODUCT_ARG}"

    fun product(id: Int) = "product/$id"
}
