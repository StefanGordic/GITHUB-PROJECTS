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

class AdminNotificationsActivity : AppCompatActivity() {

    private lateinit var rvNotifications: RecyclerView
    private lateinit var spStatus: Spinner
    private lateinit var adapter: AdminNotificationsAdapter

    private val database = FirebaseDatabase.getInstance().reference
    private val notifications = mutableListOf<AdminNotification>()
    private val filteredNotifications = mutableListOf<AdminNotification>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_all_notifications)

        HeaderHelper.loadHeader(this)

        rvNotifications = findViewById(R.id.rvAllNotifications)
        spStatus = findViewById(R.id.spAllNotificationStatus)

        findViewById<Button>(R.id.btnBackAllNotifications).setOnClickListener {
            finish()
        }

        adapter = AdminNotificationsAdapter(filteredNotifications) { notification ->
            if (notification.requestId.isNotEmpty()) {
                val intent = Intent(this, AdminRequestDetailsActivity::class.java)
                intent.putExtra("requestId", notification.requestId)
                startActivity(intent)
            } else {
                Toast.makeText(this, notification.message, Toast.LENGTH_SHORT).show()
            }

            markAsRead(notification)
        }

        rvNotifications.layoutManager = LinearLayoutManager(this)
        rvNotifications.adapter = adapter

        setupSpinner()
        loadNotifications()
    }

    private fun setupSpinner() {
        val statuses = listOf("Sva", "NOVO", "PROCITANO")
        spStatus.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, statuses)

        spStatus.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: android.view.View?, position: Int, id: Long) {
                applyFilters()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
    }

    private fun loadNotifications() {
        database.child("adminNotifications")
            .get()
            .addOnSuccessListener { snapshot ->
                notifications.clear()
                for (child in snapshot.children) {
                    val notification = child.getValue(AdminNotification::class.java)
                    if (notification != null) {
                        if (notification.notificationId.isEmpty()) {
                            notification.notificationId = child.key ?: ""
                        }
                        notifications.add(notification)
                    }
                }
                notifications.sortByDescending { it.createdAt }
                applyFilters()
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju obavestenja", Toast.LENGTH_SHORT).show()
            }
    }

    private fun applyFilters() {
        val selectedStatus = spStatus.selectedItem?.toString() ?: "Sva"
        filteredNotifications.clear()
        filteredNotifications.addAll(
            notifications.filter { notification ->
                selectedStatus == "Sva" || notification.status == selectedStatus
            }
        )
        adapter.notifyDataSetChanged()
    }

    private fun markAsRead(notification: AdminNotification) {
        if (notification.notificationId.isEmpty() || notification.status == "PROCITANO") {
            return
        }

        database.child("adminNotifications")
            .child(notification.notificationId)
            .child("status")
            .setValue("PROCITANO")
            .addOnSuccessListener {
                notification.status = "PROCITANO"

                adapter.notifyDataSetChanged()
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri azuriranju statusa", Toast.LENGTH_SHORT).show()
            }
    }

    override fun onResume() {
        super.onResume()
        if (::adapter.isInitialized) {
            loadNotifications()
        }
    }
}