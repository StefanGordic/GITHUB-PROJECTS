package com.example.grocerystore.data

import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.data.model.Product
import kotlinx.coroutines.flow.Flow

/**
 * Jedinstven pristup podacima prodavnice.
 * Aplikacija koristi [RoomStoreRepository] (lokalna SQLite baza),
 * a testovi i Compose preview koriste [InMemoryStoreRepository].
 */
interface StoreRepository {
    val products: List<Product>

    fun observeCart(): Flow<List<CartItem>>
    fun observeFavoriteIds(): Flow<Set<Int>>
    fun observeOrders(): Flow<List<Order>>

    suspend fun addToCart(productId: Int, quantity: Double)
    suspend fun updateCartQuantity(productId: Int, quantity: Double)
    suspend fun removeFromCart(productId: Int)
    suspend fun toggleFavorite(productId: Int)

    /** Pravi porudzbinu od sadrzaja korpe i prazni korpu. Vraca null ako je korpa prazna. */
    suspend fun checkout(): Order?
}
