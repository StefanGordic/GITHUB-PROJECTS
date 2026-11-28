package com.example.grocerystore.data.model

data class CartItem(
    val product: Product,
    val quantity: Double,
) {
    val lineTotal: Double get() = product.price * quantity
}
