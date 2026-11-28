package com.example.grocerystore

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.grocerystore.ui.StoreViewModel
import com.example.grocerystore.ui.navigation.GroceryNavHost
import com.example.grocerystore.ui.theme.GroceryStoreTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val repository = (application as GroceryApp).repository
        setContent {
            GroceryStoreTheme {
                val storeViewModel: StoreViewModel = viewModel(factory = StoreViewModel.factory(repository))
                GroceryNavHost(viewModel = storeViewModel)
            }
        }
    }
}
