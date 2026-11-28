package com.example.grocerystore.domain

import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.MeasureUnit
import com.example.grocerystore.data.model.Product
import kotlin.math.max
import kotlin.math.roundToLong

/**
 * Cista logika korpe (bez Android zavisnosti) kako bi mogla lako da se testira.
 */
object CartLogic {

    fun isEmpty(items: List<CartItem>): Boolean = items.isEmpty()

    /** Ukupna cena korpe, zaokruzena na 2 decimale. */
    fun total(items: List<CartItem>): Double = roundMoney(items.sumOf { it.lineTotal })

    /** Broj razlicitih proizvoda u korpi (za oznaku na ikonici korpe). */
    fun itemCount(items: List<CartItem>): Int = items.size

    fun contains(items: List<CartItem>, productId: Int): Boolean =
        items.any { it.product.id == productId }

    /**
     * Dodaje proizvod u korpu. Ako proizvod vec postoji, kolicine se sabiraju.
     * Kolicina manja od minimalne za tu jedinicu mere se podize na minimum.
     */
    fun add(items: List<CartItem>, product: Product, quantity: Double): List<CartItem> {
        val safeQuantity = normalizeQuantity(quantity, product.unit)
        val existing = items.firstOrNull { it.product.id == product.id }
        return if (existing == null) {
            items + CartItem(product, safeQuantity)
        } else {
            items.map {
                if (it.product.id == product.id) it.copy(quantity = it.quantity + safeQuantity) else it
            }
        }
    }

    /** Postavlja novu kolicinu; kolicina <= 0 uklanja proizvod iz korpe. */
    fun updateQuantity(items: List<CartItem>, productId: Int, quantity: Double): List<CartItem> =
        if (quantity <= 0.0) {
            remove(items, productId)
        } else {
            items.map {
                if (it.product.id == productId) {
                    it.copy(quantity = normalizeQuantity(quantity, it.product.unit))
                } else {
                    it
                }
            }
        }

    fun remove(items: List<CartItem>, productId: Int): List<CartItem> =
        items.filterNot { it.product.id == productId }

    fun increment(quantity: Double, unit: MeasureUnit): Double = quantity + unit.step

    /** Smanjuje kolicinu za jedan korak, ali nikad ispod minimuma jedinice mere. */
    fun decrement(quantity: Double, unit: MeasureUnit): Double = max(unit.min, quantity - unit.step)

    fun normalizeQuantity(quantity: Double, unit: MeasureUnit): Double = max(unit.min, quantity)

    fun roundMoney(amount: Double): Double = (amount * 100).roundToLong() / 100.0
}
