package com.example.grocerystore.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.grocerystore.data.StoreRepository
import com.example.grocerystore.data.model.CartItem
import com.example.grocerystore.data.model.Category
import com.example.grocerystore.data.model.Order
import com.example.grocerystore.data.model.Product
import com.example.grocerystore.domain.CartLogic
import com.example.grocerystore.domain.ProductFilter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * Jedan ViewModel deljen izmedju svih ekrana - prodavnica je mala,
 * pa je ovako stanje (korpa, omiljeni, pretraga) uvek sinhronizovano.
 */
class StoreViewModel(private val repository: StoreRepository) : ViewModel() {

    val allProducts: List<Product> = repository.products

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedCategory = MutableStateFlow<Category?>(null)
    val selectedCategory: StateFlow<Category?> = _selectedCategory.asStateFlow()

    val filteredProducts: StateFlow<List<Product>> =
        combine(_searchQuery, _selectedCategory) { query, category ->
            ProductFilter.filter(allProducts, query, category)
        }.stateIn(viewModelScope, SharingStarted.Eagerly, allProducts)

    val favoriteIds: StateFlow<Set<Int>> = repository.observeFavoriteIds()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptySet())

    val favoriteProducts: StateFlow<List<Product>> = favoriteIds
        .map { ids -> allProducts.filter { it.id in ids } }
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val cartItems: StateFlow<List<CartItem>> = repository.observeCart()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val cartTotal: StateFlow<Double> = cartItems
        .map { CartLogic.total(it) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, 0.0)

    val cartCount: StateFlow<Int> = cartItems
        .map { CartLogic.itemCount(it) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, 0)

    val orders: StateFlow<List<Order>> = repository.observeOrders()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    fun productById(id: Int): Product? = allProducts.firstOrNull { it.id == id }

    fun isCartEmpty(): Boolean = CartLogic.isEmpty(cartItems.value)

    // ---------- Pretraga i filter ----------

    fun onSearchQueryChange(query: String) {
        _searchQuery.value = query
    }

    fun onCategorySelected(category: Category?) {
        _selectedCategory.value = category
    }

    // ---------- Korpa ----------

    fun addToCart(product: Product, quantity: Double) {
        viewModelScope.launch { repository.addToCart(product.id, quantity) }
    }

    fun increaseQuantity(item: CartItem) {
        val newQuantity = CartLogic.increment(item.quantity, item.product.unit)
        viewModelScope.launch { repository.updateCartQuantity(item.product.id, newQuantity) }
    }

    fun decreaseQuantity(item: CartItem) {
        val newQuantity = CartLogic.decrement(item.quantity, item.product.unit)
        viewModelScope.launch { repository.updateCartQuantity(item.product.id, newQuantity) }
    }

    fun removeFromCart(productId: Int) {
        viewModelScope.launch { repository.removeFromCart(productId) }
    }

    /** Vraca obrisanu stavku (za "Ponisti" u snackbar-u). */
    fun restoreCartItem(item: CartItem) {
        viewModelScope.launch { repository.addToCart(item.product.id, item.quantity) }
    }

    fun checkout(onResult: (Order?) -> Unit = {}) {
        viewModelScope.launch { onResult(repository.checkout()) }
    }

    // ---------- Omiljeni ----------

    fun toggleFavorite(productId: Int) {
        viewModelScope.launch { repository.toggleFavorite(productId) }
    }

    companion object {
        fun factory(repository: StoreRepository): ViewModelProvider.Factory = viewModelFactory {
            initializer { StoreViewModel(repository) }
        }
    }
}
