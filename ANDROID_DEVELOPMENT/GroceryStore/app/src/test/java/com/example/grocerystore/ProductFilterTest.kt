package com.example.grocerystore

import com.example.grocerystore.data.ProductCatalog
import com.example.grocerystore.data.model.Category
import com.example.grocerystore.domain.ProductFilter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ProductFilterTest {

    private val products = ProductCatalog.products

    private fun names(query: String, category: Category? = null) =
        ProductFilter.filter(products, query, category).map { it.name }

    @Test
    fun `prazna pretraga vraca sve proizvode`() {
        assertEquals(products.size, ProductFilter.filter(products, "", null).size)
    }

    @Test
    fun `pretraga samo od razmaka vraca sve proizvode`() {
        assertEquals(products.size, ProductFilter.filter(products, "   ", null).size)
    }

    @Test
    fun `pretraga pronalazi proizvod po nazivu`() {
        assertEquals(listOf("Jabuka"), names("jabuka"))
    }

    @Test
    fun `pretraga ne razlikuje velika i mala slova`() {
        assertEquals(listOf("Banana"), names("BaNaNa"))
    }

    @Test
    fun `pretraga radi i sa delom reci`() {
        // "luk" -> Crni luk i Beli luk
        assertEquals(setOf("Crni luk", "Beli luk"), names("luk").toSet())
    }

    @Test
    fun `pretraga ignorise kvacice`() {
        assertEquals(listOf("Šargarepa"), names("sargarepa"))
        assertEquals(listOf("Grožđe"), names("grozdje"))
        assertEquals(listOf("Grožđe"), names("grozde"))
        assertEquals(listOf("Trešnja"), names("tresnja"))
    }

    @Test
    fun `pretraga bez rezultata vraca praznu listu`() {
        assertTrue(names("čokolada").isEmpty())
    }

    @Test
    fun `filter voce vraca samo voce`() {
        val result = ProductFilter.filter(products, "", Category.FRUIT)

        assertTrue(result.isNotEmpty())
        assertTrue(result.all { it.category == Category.FRUIT })
    }

    @Test
    fun `filter povrce vraca samo povrce`() {
        val result = ProductFilter.filter(products, "", Category.VEGETABLE)

        assertTrue(result.isNotEmpty())
        assertTrue(result.all { it.category == Category.VEGETABLE })
    }

    @Test
    fun `pretraga i filter rade zajedno`() {
        // Paradajz je povrce, pa ga nema medju vocem
        assertTrue(names("paradajz", Category.FRUIT).isEmpty())
        assertEquals(listOf("Paradajz"), names("paradajz", Category.VEGETABLE))
    }

    @Test
    fun `voce i povrce zajedno cine ceo katalog`() {
        val fruits = ProductFilter.filter(products, "", Category.FRUIT).size
        val vegetables = ProductFilter.filter(products, "", Category.VEGETABLE).size

        assertEquals(products.size, fruits + vegetables)
    }
}
