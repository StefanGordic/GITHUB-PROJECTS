package com.example.oopim_projekat

import android.content.Intent
import android.os.Bundle
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.Spinner
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase

class NotificationsActivity : AppCompatActivity() {

    private lateinit var rvNotifications: RecyclerView
    private lateinit var spStatus: Spinner
    private lateinit var adapter: NotificationsAdapter

    private val notifications =
        mutableListOf<AdminNotification>()

    private val filteredNotifications =
        mutableListOf<AdminNotification>()

    private val database =
        FirebaseDatabase.getInstance().reference

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_notifications)
        HeaderHelper.loadHeader(this)

        rvNotifications =
            findViewById(R.id.rvNotifications)

        spStatus =
            findViewById(R.id.spNotificationStatus)

        findViewById<Button>(
            R.id.btnBackNotifications
        ).setOnClickListener {
            finish()
        }

        adapter =
            NotificationsAdapter(
                filteredNotifications
            ) { notification ->

                markAsRead(notification)

                if (notification.requestId.isNotEmpty()) {

                    val intent =
                        Intent(
                            this,
                            UserRequestDetailsActivity::class.java
                        )

                    intent.putExtra(
                        "requestId",
                        notification.requestId
                    )

                    startActivity(intent)
                }
            }

        rvNotifications.layoutManager =
            LinearLayoutManager(this)

        rvNotifications.adapter =
            adapter

        setupSpinner()
        createVacationNotificationsAndLoad()
    }

    private fun setupSpinner() {
        val statuses =
            listOf(
                "Sva",
                "NOVO",
                "PROCITANO"
            )

        spStatus.adapter =
            ArrayAdapter(
                this,
                android.R.layout.simple_spinner_dropdown_item,
                statuses
            )

        spStatus.onItemSelectedListener =
            object : AdapterView.OnItemSelectedListener {

                override fun onItemSelected(
                    parent: AdapterView<*>?,
                    view: android.view.View?,
                    position: Int,
                    id: Long
                ) {
                    applyFilters()
                }

                override fun onNothingSelected(
                    parent: AdapterView<*>?
                ) {
                }
            }
    }

    private fun createVacationNotificationsAndLoad() {
        val username =
            getSharedPreferences(
                "app_prefs",
                MODE_PRIVATE
            ).getString(
                "username",
                ""
            ) ?: ""

        VacationNotificationHelper
            .createDueVacationNotificationsForUser(
                this,
                username
            ) {
                loadNotifications()
            }
    }

    private fun loadNotifications() {
        val username =
            getSharedPreferences(
                "app_prefs",
                MODE_PRIVATE
            ).getString(
                "username",
                ""
            ) ?: ""

        database.child("notifications")
            .get()
            .addOnSuccessListener { snapshot ->

                notifications.clear()

                for (child in snapshot.children) {
                    val notification =
                        child.getValue(
                            AdminNotification::class.java
                        )

                    if (
                        notification != null &&
                        notification.username == username
                    ) {
                        if (notification.notificationId.isEmpty()) {
                            notification.notificationId =
                                child.key ?: ""
                        }

                        notifications.add(notification)
                    }
                }

                notifications.sortByDescending {
                    it.createdAt
                }

                applyFilters()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri ucitavanju obavestenja",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun applyFilters() {
        if (
            !::adapter.isInitialized ||
            !::spStatus.isInitialized
        ) {
            return
        }

        val selectedStatus =
            spStatus.selectedItem?.toString() ?: "Sva"

        filteredNotifications.clear()

        filteredNotifications.addAll(
            notifications.filter { notification ->

                selectedStatus == "Sva" ||
                        notification.status == selectedStatus
            }
        )

        adapter.notifyDataSetChanged()
    }

    private fun markAsRead(
        notification: AdminNotification
    ) {

        if (
            notification.notificationId.isEmpty() ||
            notification.status == "PROCITANO"
        ) {
            return
        }

        database.child("notifications")
            .child(notification.notificationId)
            .child("status")
            .setValue("PROCITANO")

        notification.status = "PROCITANO"

        applyFilters()
    }

    override fun onResume() {
        super.onResume()
        HeaderHelper.loadHeader(this)
        createVacationNotificationsAndLoad()
    }
}