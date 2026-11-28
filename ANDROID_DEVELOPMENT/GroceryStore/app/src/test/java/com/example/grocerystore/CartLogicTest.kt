package com.example.grocerystore

import com.example.grocerystore.data.ProductCatalog
import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.MeasureUnit
import com.example.grocerystore.domain.CartLogic
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CartLogicTest {

    private val apple = ProductCatalog.findById(1)!!      // 129 RSD / kg
    private val pineapple = ProductCatalog.findById(10)!! // 349 RSD / kom

    @Test
    fun `nova korpa je prazna`() {
        val cart = emptyList<CartItem>()

        assertTrue(CartLogic.isEmpty(cart))
        assertEquals(0, CartLogic.itemCount(cart))
        assertEquals(0.0, CartLogic.total(cart), 0.001)
    }

    @Test
    fun `dodavanje proizvoda - korpa vise nije prazna`() {
        val cart = CartLogic.add(emptyList(), apple, 1.0)

        assertFalse(CartLogic.isEmpty(cart))
        assertTrue(CartLogic.contains(cart, apple.id))
        assertEquals(1, CartLogic.itemCount(cart))
        assertEquals(1.0, cart.single().quantity, 0.001)
    }

    @Test
    fun `dodavanje istog proizvoda dva puta sabira kolicinu`() {
        var cart = CartLogic.add(emptyList(), apple, 1.0)
        cart = CartLogic.add(cart, apple, 1.5)

        assertEquals(1, cart.size)
        assertEquals(2.5, cart.single().quantity, 0.001)
    }

    @Test
    fun `kolicina ispod minimuma se podize na minimum jedinice mere`() {
        val cart = CartLogic.add(emptyList(), pineapple, 0.2)

        assertEquals(MeasureUnit.PIECE.min, cart.single().quantity, 0.001)
    }

    @Test
    fun `ukupna cena se racuna kao zbir cena stavki`() {
        var cart = CartLogic.add(emptyList(), apple, 1.5)   // 1.5 * 129 = 193.5
        cart = CartLogic.add(cart, pineapple, 2.0)            // 2 * 349   = 698
        assertEquals(891.5, CartLogic.total(cart), 0.001)
    }

    @Test
    fun `brisanje proizvoda iz korpe`() {
        var cart = CartLogic.add(emptyList(), apple, 1.0)
        cart = CartLogic.add(cart, pineapple, 1.0)

        cart = CartLogic.remove(cart, apple.id)

        assertFalse(CartLogic.contains(cart, apple.id))
        assertTrue(CartLogic.contains(cart, pineapple.id))
    }

    @Test
    fun `brisanje jedinog proizvoda ostavlja praznu korpu`() {
        val cart = CartLogic.remove(CartLogic.add(emptyList(), apple, 1.0), apple.id)

        assertTrue(CartLogic.isEmpty(cart))
    }

    @Test
    fun `postavljanje kolicine na nulu uklanja proizvod`() {
        val cart = CartLogic.updateQuantity(CartLogic.add(emptyList(), apple, 1.0), apple.id, 0.0)

        assertTrue(CartLogic.isEmpty(cart))
    }

    @Test
    fun `izmena kolicine menja samo izabrani proizvod`() {
        var cart = CartLogic.add(emptyList(), apple, 1.0)
        cart = CartLogic.add(cart, pineapple, 1.0)

        cart = CartLogic.updateQuantity(cart, apple.id, 3.0)

        assertEquals(3.0, cart.first { it.product.id == apple.id }.quantity, 0.001)
        assertEquals(1.0, cart.first { it.product.id == pineapple.id }.quantity, 0.001)
    }

    @Test
    fun `povecanje i smanjenje kolicine koristi korak jedinice mere`() {
        assertEquals(1.5, CartLogic.increment(1.0, MeasureUnit.KG), 0.001)
        assertEquals(2.0, CartLogic.increment(1.0, MeasureUnit.PIECE), 0.001)
        assertEquals(1.0, CartLogic.decrement(1.5, MeasureUnit.KG), 0.001)
    }

    @Test
    fun `kolicina ne moze pasti ispod minimuma`() {
        assertEquals(0.5, CartLogic.decrement(0.5, MeasureUnit.KG), 0.001)
        assertEquals(1.0, CartLogic.decrement(1.0, MeasureUnit.PIECE), 0.001)
    }
}
