package com.example.grocerystore.data.model

/** Jedna stavka porudzbine. Cuva kopiju naziva i cene u trenutku kupovine. */
data class OrderLine(
    val productId: Int,
    val productName: String,
    val imageUrl: String,
    val unit: MeasureUnit,
    val unitPrice: Double,
    val quantity: Double,
) {
    val lineTotal: Double get() = unitPrice * quantity
}

data class Order(
    val id: Long,
    val createdAt: Long,
    val lines: List<OrderLine>,
    val total: Double,
)
