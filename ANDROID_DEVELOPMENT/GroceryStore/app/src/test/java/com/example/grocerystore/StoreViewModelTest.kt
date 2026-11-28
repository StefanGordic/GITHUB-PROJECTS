package com.example.grocerystore

import com.example.grocerystore.data.InMemoryStoreRepository
import com.example.grocerystore.data.model.Category
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.ui.StoreViewModel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Testira ViewModel zajedno sa repozitorijumom u memoriji -
 * isti tok kao u aplikaciji, samo bez Room baze.
 */
class StoreViewModelTest {

    @get:Rule
    val mainDispatcherRule = MainDispatcherRule()

    private lateinit var viewModel: StoreViewModel

    private val apple get() = viewModel.productById(1)!!
    private val carrot get() = viewModel.productById(15)!!

    @Before
    fun setUp() {
        viewModel = StoreViewModel(InMemoryStoreRepository(clock = { 1_000L }))
    }

    // ---------- Korpa ----------

    @Test
    fun `korpa je na pocetku prazna`() {
        assertTrue(viewModel.isCartEmpty())
        assertEquals(0, viewModel.cartCount.value)
        assertEquals(0.0, viewModel.cartTotal.value, 0.001)
    }

    @Test
    fun `proizvod je dodat u korpu`() {
        viewModel.addToCart(apple, 2.0)

        assertFalse(viewModel.isCartEmpty())
        val item = viewModel.cartItems.value.single()
        assertEquals(apple.id, item.product.id)
        assertEquals(2.0, item.quantity, 0.001)
        assertEquals(1, viewModel.cartCount.value)
        assertEquals(258.0, viewModel.cartTotal.value, 0.001)
    }

    @Test
    fun `isti proizvod dodat dva puta je jedna stavka sa zbirnom kolicinom`() {
        viewModel.addToCart(apple, 1.0)
        viewModel.addToCart(apple, 0.5)

        assertEquals(1, viewModel.cartCount.value)
        assertEquals(1.5, viewModel.cartItems.value.single().quantity, 0.001)
    }

    @Test
    fun `povecanje i smanjenje kolicine u korpi`() {
        viewModel.addToCart(apple, 1.0)

        viewModel.increaseQuantity(viewModel.cartItems.value.single())
        assertEquals(1.5, viewModel.cartItems.value.single().quantity, 0.001)

        viewModel.decreaseQuantity(viewModel.cartItems.value.single())
        assertEquals(1.0, viewModel.cartItems.value.single().quantity, 0.001)
    }

    @Test
    fun `brisanje proizvoda iz korpe`() {
        viewModel.addToCart(apple, 1.0)
        viewModel.addToCart(carrot, 1.0)

        viewModel.removeFromCart(apple.id)

        assertEquals(listOf(carrot.id), viewModel.cartItems.value.map { it.product.id })
    }

    @Test
    fun `ponisti vraca obrisanu stavku`() {
        viewModel.addToCart(apple, 2.5)
        val removed = viewModel.cartItems.value.single()

        viewModel.removeFromCart(apple.id)
        assertTrue(viewModel.isCartEmpty())

        viewModel.restoreCartItem(removed)
        assertEquals(2.5, viewModel.cartItems.value.single().quantity, 0.001)
    }

    // ---------- Placanje i porudzbine ----------

    @Test
    fun `placanje pravi porudzbinu i prazni korpu`() {
        viewModel.addToCart(apple, 1.0)
        viewModel.addToCart(carrot, 2.0)
        var placed: Order? = null

        viewModel.checkout { placed = it }

        assertNotNull(placed)
        assertTrue(viewModel.isCartEmpty())
        val order = viewModel.orders.value.single()
        assertEquals(placed, order)
        assertEquals(2, order.lines.size)
        assertEquals(129.0 + 2 * 89.0, order.total, 0.001)
    }

    @Test
    fun `placanje prazne korpe ne pravi porudzbinu`() {
        var placed: Order? = Order(0, 0, emptyList(), 0.0)

        viewModel.checkout { placed = it }

        assertNull(placed)
        assertTrue(viewModel.orders.value.isEmpty())
    }

    @Test
    fun `najnovija porudzbina je prva u listi`() {
        viewModel.addToCart(apple, 1.0)
        viewModel.checkout()
        viewModel.addToCart(carrot, 1.0)
        viewModel.checkout()

        val orders = viewModel.orders.value
        assertEquals(2, orders.size)
        assertEquals("Šargarepa", orders.first().lines.single().productName)
        assertEquals("Jabuka", orders.last().lines.single().productName)
    }

    // ---------- Omiljeni ----------

    @Test
    fun `klik na zvezdicu dodaje proizvod u omiljene`() {
        viewModel.toggleFavorite(apple.id)

        assertTrue(apple.id in viewModel.favoriteIds.value)
        assertEquals(listOf("Jabuka"), viewModel.favoriteProducts.value.map { it.name })
    }

    @Test
    fun `drugi klik na zvezdicu uklanja proizvod iz omiljenih`() {
        viewModel.toggleFavorite(apple.id)
        viewModel.toggleFavorite(apple.id)

        assertTrue(viewModel.favoriteIds.value.isEmpty())
        assertTrue(viewModel.favoriteProducts.value.isEmpty())
    }

    // ---------- Pretraga i filter ----------

    @Test
    fun `search bar filtrira proizvode`() {
        viewModel.onSearchQueryChange("ban")

        assertEquals("ban", viewModel.searchQuery.value)
        assertEquals(listOf("Banana"), viewModel.filteredProducts.value.map { it.name })
    }

    @Test
    fun `brisanje pretrage vraca sve proizvode`() {
        viewModel.onSearchQueryChange("ban")
        viewModel.onSearchQueryChange("")

        assertEquals(viewModel.allProducts.size, viewModel.filteredProducts.value.size)
    }

    @Test
    fun `filter kategorije prikazuje samo povrce`() {
        viewModel.onCategorySelected(Category.VEGETABLE)

        val result = viewModel.filteredProducts.value
        assertTrue(result.isNotEmpty())
        assertTrue(result.all { it.category == Category.VEGETABLE })
    }

    @Test
    fun `pretraga i kategorija zajedno`() {
        viewModel.onCategorySelected(Category.FRUIT)
        viewModel.onSearchQueryChange("krompir")

        assertTrue(viewModel.filteredProducts.value.isEmpty())

        viewModel.onCategorySelected(null)
        assertEquals(listOf("Krompir"), viewModel.filteredProducts.value.map { it.name })
    }
}
