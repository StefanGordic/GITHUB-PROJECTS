package com.example.grocerystore.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/** Lokalna SQLite baza na uredjaju - nema nikakvog spoljnog servera. */
@Database(
    entities = [
        CartItemEntity::class,
        FavoriteEntity::class,
        OrderEntity::class,
        OrderItemEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
abstract class GroceryDatabase : RoomDatabase() {
    abstract fun cartDao(): CartDao
    abstract fun favoriteDao(): FavoriteDao
    abstract fun orderDao(): OrderDao

    companion object {
        fun create(context: Context): GroceryDatabase =
            Room.databaseBuilder(context, GroceryDatabase::class.java, "grocery_store.db")
                .fallbackToDestructiveMigration()
                .build()
    }
}
