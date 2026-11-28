package com.example.oopim_projekat

import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase

class UserRequestDetailsActivity : AppCompatActivity() {

    private val database = FirebaseDatabase.getInstance().reference
    private lateinit var request: LeaveRequest
    private var requestId = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_user_request_details)

        HeaderHelper.loadHeader(this)

        requestId = intent.getStringExtra("requestId") ?: ""
        if (requestId.isEmpty()) {
            finish()
            return
        }

        findViewById<Button>(R.id.btnBack).setOnClickListener { finish() }
        findViewById<Button>(R.id.btnCancelRequest).setOnClickListener { showCancelDialog() }

        loadRequest()
    }

    private fun loadRequest() {
        database.child("leaveRequests")
            .child(requestId)
            .get()
            .addOnSuccessListener { snapshot ->
                val loaded = snapshot.getValue(LeaveRequest::class.java)
                if (loaded == null) {
                    Toast.makeText(this, "Zahtev nije pronadjen.", Toast.LENGTH_SHORT).show()
                    finish()
                    return@addOnSuccessListener
                }
                request = loaded
                fillData()
            }
    }

    private fun fillData() {
        val btnCancel = findViewById<Button>(R.id.btnCancelRequest)
        btnCancel.visibility = if (request.status == "NA_CEKANJU") View.VISIBLE else View.GONE

        findViewById<TextView>(R.id.tvEmployee).text = "${request.firstName} ${request.lastName}"
        findViewById<TextView>(R.id.tvTag).text = "Pozicija: ${request.tag}"
        findViewById<TextView>(R.id.tvType).text = "Tip odsustva: ${request.type}"
        findViewById<TextView>(R.id.tvDateFrom).text = "Od: ${request.dateFrom}"
        findViewById<TextView>(R.id.tvDateTo).text = "Do: ${request.dateTo}"
        findViewById<TextView>(R.id.tvDays).text = "Broj dana: ${request.daysCount}"

        val tvStatus = findViewById<TextView>(R.id.tvStatus)
        tvStatus.text = "Status: ${request.status}"
        when (request.status) {
            "ODOBREN" -> {
                tvStatus.setTextColor(getColor(R.color.approved_text))
                tvStatus.setBackgroundResource(R.drawable.bg_chip_approved)
            }
            "ODBIJEN" -> {
                tvStatus.setTextColor(getColor(R.color.rejected_text))
                tvStatus.setBackgroundResource(R.drawable.bg_chip_rejected)
            }
            else -> {
                tvStatus.setTextColor(getColor(R.color.pending_text))
                tvStatus.setBackgroundResource(R.drawable.bg_chip_pending)
            }
        }

        findViewById<TextView>(R.id.tvReason).text = request.reason

        val tvAdminCommentTitle = findViewById<TextView>(R.id.tvAdminCommentTitle)
        val tvAdminComment = findViewById<TextView>(R.id.tvAdminComment)
        if (request.status == "ODBIJEN" && request.adminComment.isNotBlank()) {
            tvAdminCommentTitle.visibility = View.VISIBLE
            tvAdminComment.visibility = View.VISIBLE
            tvAdminComment.text = request.adminComment
        } else {
            tvAdminCommentTitle.visibility = View.GONE
            tvAdminComment.visibility = View.GONE
        }
    }

    private fun showCancelDialog() {
        AlertDialog.Builder(this)
            .setTitle("Ponistavanje zahteva")
            .setMessage("Da li ste sigurni da zelite da ponistite zahtev?")
            .setPositiveButton("Ponisti") { _, _ -> deleteRequest() }
            .setNegativeButton("Odustani", null)
            .show()
    }

    private fun deleteRequest() {
        database.child("leaveRequests")
            .child(requestId)
            .removeValue()
            .addOnSuccessListener {
                deleteNotifications()
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska prilikom brisanja zahteva.", Toast.LENGTH_SHORT).show()
            }
    }

    private fun deleteNotifications() {
        deleteNotificationsFromNode("notifications") {
            deleteNotificationsFromNode("adminNotifications") {
                Toast.makeText(
                    this,
                    "Zahtev je uspesno ponisten.",
                    Toast.LENGTH_SHORT
                ).show()
                finish()
            }
        }
    }

    private fun deleteNotificationsFromNode(
        node: String,
        onFinished: () -> Unit
    ) {
        database.child(node)
            .get()
            .addOnSuccessListener { snapshot ->
                val updates = hashMapOf<String, Any?>()
                snapshot.children.forEach { child ->
                    val notification = child.getValue(AdminNotification::class.java)
                    if (notification != null && notification.requestId == requestId) {
                        updates[child.key!!] = null
                    }
                }

                database.child(node)
                    .updateChildren(updates)
                    .addOnSuccessListener {
                        onFinished()
                    }
                    .addOnFailureListener {
                        onFinished()
                    }
            }
            .addOnFailureListener {
                onFinished()
            }
    }
}