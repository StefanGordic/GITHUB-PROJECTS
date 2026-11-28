package com.example.grocerystore.data

import androidx.room.withTransaction
import com.example.grocerystore.data.local.CartItemEntity
import com.example.grocerystore.data.local.FavoriteEntity
import com.example.grocerystore.data.local.GroceryDatabase
import com.example.grocerystore.data.local.OrderEntity
import com.example.grocerystore.data.local.OrderItemEntity
import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.MeasureUnit
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.data.model.OrderLine
import com.example.grocerystore.data.model.Product
import com.example.grocerystore.domain.CartLogic
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class RoomStoreRepository(
    private val db: GroceryDatabase,
    override val products: List<Product> = ProductCatalog.products,
) : StoreRepository {

    private val productsById = products.associateBy { it.id }

    override fun observeCart(): Flow<List<CartItem>> =
        db.cartDao().observeAll().map { rows ->
            rows.mapNotNull { row -> productsById[row.productId]?.let { CartItem(it, row.quantity) } }
        }

    override fun observeFavoriteIds(): Flow<Set<Int>> =
        db.favoriteDao().observeIds().map { it.toSet() }

    override fun observeOrders(): Flow<List<Order>> =
        db.orderDao().observeOrders().map { list ->
            list.map { row ->
                Order(
                    id = row.order.id,
                    createdAt = row.order.createdAt,
                    total = row.order.total,
                    lines = row.items.map {
                        OrderLine(
                            productId = it.productId,
                            productName = it.productName,
                            imageUrl = it.imageUrl,
                            unit = MeasureUnit.valueOf(it.unit),
                            unitPrice = it.unitPrice,
                            quantity = it.quantity,
                        )
                    },
                )
            }
        }

    override suspend fun addToCart(productId: Int, quantity: Double) {
        val product = productsById[productId] ?: return
        db.withTransaction {
            val current = db.cartDao().get(productId)?.quantity ?: 0.0
            val added = CartLogic.normalizeQuantity(quantity, product.unit)
            db.cartDao().upsert(CartItemEntity(productId, current + added))
        }
    }

    override suspend fun updateCartQuantity(productId: Int, quantity: Double) {
        val product = productsById[productId] ?: return
        if (quantity <= 0.0) {
            db.cartDao().delete(productId)
        } else {
            db.cartDao().upsert(
                CartItemEntity(productId, CartLogic.normalizeQuantity(quantity, product.unit)),
            )
        }
    }

    override suspend fun removeFromCart(productId: Int) {
        db.cartDao().delete(productId)
    }

    override suspend fun toggleFavorite(productId: Int) {
        db.withTransaction {
            val dao = db.favoriteDao()
            if (dao.isFavorite(productId)) dao.delete(productId) else dao.insert(FavoriteEntity(productId))
        }
    }

    override suspend fun checkout(): Order? = db.withTransaction {
        val items = db.cartDao().getAll()
            .mapNotNull { row -> productsById[row.productId]?.let { CartItem(it, row.quantity) } }
        if (CartLogic.isEmpty(items)) return@withTransaction null

        val createdAt = System.currentTimeMillis()
        val total = CartLogic.total(items)
        val orderId = db.orderDao().insertOrder(OrderEntity(createdAt = createdAt, total = total))
        val lines = items.map {
            OrderLine(
                productId = it.product.id,
                productName = it.product.name,
                imageUrl = it.product.imageUrl,
                unit = it.product.unit,
                unitPrice = it.product.price,
                quantity = it.quantity,
            )
        }
        db.orderDao().insertItems(
            lines.map {
                OrderItemEntity(
                    orderId = orderId,
                    productId = it.productId,
                    productName = it.productName,
                    imageUrl = it.imageUrl,
                    unit = it.unit.name,
                    unitPrice = it.unitPrice,
                    quantity = it.quantity,
                )
            },
        )
        db.cartDao().clear()
        Order(id = orderId, createdAt = createdAt, lines = lines, total = total)
    }
}
