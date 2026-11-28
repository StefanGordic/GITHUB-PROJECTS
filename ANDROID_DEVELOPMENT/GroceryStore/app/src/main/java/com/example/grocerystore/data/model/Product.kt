package com.example.grocerystore.data.model

enum class Category(val label: String, val emoji: String) {
    FRUIT("Voće", "🍎"),
    VEGETABLE("Povrće", "🥕"),
}

/**
 * Jedinica mere u kojoj se proizvod prodaje.
 * [step] je korak za +/- dugmad, a [min] najmanja kolicina koja moze da se naruci.
 */
enum class MeasureUnit(val label: String, val step: Double, val min: Double) {
    KG("kg", 0.5, 0.5),
    PIECE("kom", 1.0, 1.0),
    PACK("pak", 1.0, 1.0),
    BUNCH("veza", 1.0, 1.0),
}

data class Product(
    val id: Int,
    val name: String,
    val category: Category,
    val shortDescription: String,
    val description: String,
    val price: Double,
    val unit: MeasureUnit,
    val imageUrl: String,
    val origin: String,
    val emoji: String,
)
