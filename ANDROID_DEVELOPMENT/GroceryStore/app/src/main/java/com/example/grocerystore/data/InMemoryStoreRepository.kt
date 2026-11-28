package com.example.grocerystore.data

import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.data.model.OrderLine
import com.example.grocerystore.data.model.Product
import com.example.grocerystore.domain.CartLogic
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update

/** Repozitorijum koji sve drzi u memoriji - koristi se za testove i Compose preview. */
class InMemoryStoreRepository(
    override val products: List<Product> = ProductCatalog.products,
    private val clock: () -> Long = System::currentTimeMillis,
) : StoreRepository {

    private val cart = MutableStateFlow<List<CartItem>>(emptyList())
    private val favorites = MutableStateFlow<Set<Int>>(emptySet())
    private val orders = MutableStateFlow<List<Order>>(emptyList())
    private var nextOrderId = 1L

    override fun observeCart(): Flow<List<CartItem>> = cart
    override fun observeFavoriteIds(): Flow<Set<Int>> = favorites
    override fun observeOrders(): Flow<List<Order>> = orders

    override suspend fun addToCart(productId: Int, quantity: Double) {
        val product = products.firstOrNull { it.id == productId } ?: return
        cart.update { CartLogic.add(it, product, quantity) }
    }

    override suspend fun updateCartQuantity(productId: Int, quantity: Double) {
        cart.update { CartLogic.updateQuantity(it, productId, quantity) }
    }

    override suspend fun removeFromCart(productId: Int) {
        cart.update { CartLogic.remove(it, productId) }
    }

    override suspend fun toggleFavorite(productId: Int) {
        favorites.update { if (productId in it) it - productId else it + productId }
    }

    override suspend fun checkout(): Order? {
        val items = cart.value
        if (CartLogic.isEmpty(items)) return null
        val order = Order(
            id = nextOrderId++,
            createdAt = clock(),
            lines = items.map {
                OrderLine(
                    productId = it.product.id,
                    productName = it.product.name,
                    imageUrl = it.product.imageUrl,
                    unit = it.product.unit,
                    unitPrice = it.product.price,
                    quantity = it.quantity,
                )
            },
            total = CartLogic.total(items),
        )
        // Najnovija porudzbina ide na vrh liste
        orders.update { listOf(order) + it }
        cart.value = emptyList()
        return order
    }
}
