package com.example.grocerystore

import android.app.Application
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.disk.DiskCache
import coil.memory.MemoryCache
import com.example.grocerystore.data.RoomStoreRepository
import com.example.grocerystore.data.StoreRepository
import com.example.grocerystore.data.local.GroceryDatabase
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Response

class GroceryApp : Application(), ImageLoaderFactory {

    /** Jedna instanca repozitorijuma za celu aplikaciju (jednostavan "DI"). */
    val repository: StoreRepository by lazy {
        RoomStoreRepository(GroceryDatabase.create(this))
    }

    /**
     * Wikimedia odbija zahteve sa podrazumevanim "okhttp" User-Agent-om (HTTP 403),
     * pa postavljamo opisni User-Agent i ponavljamo zahtev ako server vrati 429.
     * Slike se kesiraju na disku, pa se posle prvog ucitavanja rade i bez interneta.
     */
    override fun newImageLoader(): ImageLoader {
        val client = OkHttpClient.Builder()
            .addInterceptor(UserAgentAndRetryInterceptor())
            .build()

        return ImageLoader.Builder(this)
            .okHttpClient(client)
            .crossfade(true)
            .respectCacheHeaders(false)
            .memoryCache { MemoryCache.Builder(this).maxSizePercent(0.25).build() }
            .diskCache {
                DiskCache.Builder()
                    .directory(cacheDir.resolve("image_cache"))
                    .maxSizeBytes(50L * 1024 * 1024)
                    .build()
            }
            .build()
    }

    private class UserAgentAndRetryInterceptor : Interceptor {
        override fun intercept(chain: Interceptor.Chain): Response {
            val request = chain.request().newBuilder()
                .header("User-Agent", USER_AGENT)
                .build()

            var response = chain.proceed(request)
            var attempt = 0
            while (response.code == 429 && attempt < MAX_RETRIES) {
                response.close()
                attempt++
                Thread.sleep(RETRY_DELAY_MS * attempt)
                response = chain.proceed(request)
            }
            return response
        }
    }

    private companion object {
        // Po potrebi zamenite URL linkom ka svom repozitorijumu.
        const val USER_AGENT =
            "GroceryStoreDemo/1.0 (https://github.com/example/grocerystore-demo; educational Android demo)"
        const val MAX_RETRIES = 3
        const val RETRY_DELAY_MS = 1_500L
    }
}
