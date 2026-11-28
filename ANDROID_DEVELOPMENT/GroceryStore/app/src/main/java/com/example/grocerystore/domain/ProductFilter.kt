package com.example.grocerystore.domain

import com.example.grocerystore.data.model.Category
import com.example.grocerystore.data.model.Product
import java.text.Normalizer

/**
 * Pretraga i filtriranje proizvoda.
 *
 * Pretraga ne razlikuje velika i mala slova i ignorise dijakritike,
 * pa "sargarepa" pronalazi "Šargarepa", a "grozde" pronalazi "Grožđe".
 */
object ProductFilter {

    fun filter(
        products: List<Product>,
        query: String,
        category: Category?,
    ): List<Product> {
        val normalizedQuery = normalize(query)
        return products.filter { product ->
            val matchesCategory = category == null || product.category == category
            val matchesQuery = normalizedQuery.isEmpty() ||
                normalize(product.name).contains(normalizedQuery)
            matchesCategory && matchesQuery
        }
    }

    fun normalize(text: String): String {
        // "đ" se ne razlaze kroz NFD, pa ga rucno menjamo; "dj" svodimo na "d"
        // kako bi i "grozdje" i "grozde" pronasli "Grožđe".
        val lower = text.trim().lowercase()
            .replace("đ", "d")
            .replace("dj", "d")
        val decomposed = Normalizer.normalize(lower, Normalizer.Form.NFD)
        return decomposed.replace(DIACRITICS, "")
    }

    private val DIACRITICS = "\\p{Mn}+".toRegex()
}
