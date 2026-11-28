package com.example.oopim_projekat

import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase
import java.text.SimpleDateFormat
import java.time.LocalDate
import java.util.Locale

class AdminRequestDetailsActivity : AppCompatActivity() {

    private val database = FirebaseDatabase.getInstance().reference
    private var requestId = ""
    private val dateFormat = SimpleDateFormat("dd.MM.yyyy.", Locale.getDefault())
    private lateinit var request: LeaveRequest

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_admin_request_details)
        HeaderHelper.loadHeader(this)

        requestId = intent.getStringExtra("requestId") ?: ""
        if (requestId.isEmpty()) {
            finish()
            return
        }

        loadRequest()

        findViewById<Button>(R.id.btnApprove).setOnClickListener { approveRequest() }
        findViewById<Button>(R.id.btnReject).setOnClickListener { showRejectDialog() }
        findViewById<Button>(R.id.btnBack).setOnClickListener { finish() }
    }

    private fun loadRequest() {
        database.child("leaveRequests")
            .child(requestId)
            .get()
            .addOnSuccessListener { snapshot ->
                val loadedRequest = snapshot.getValue(LeaveRequest::class.java)
                if (loadedRequest == null) {
                    finish()
                    return@addOnSuccessListener
                }
                request = loadedRequest
                fillData()
            }
    }

    private fun fillData() {
        findViewById<TextView>(R.id.tvEmployee).text = "${request.firstName} ${request.lastName}"
        findViewById<TextView>(R.id.tvTag).text = "Tag: ${request.tag}"
        findViewById<TextView>(R.id.tvType).text = "Tip: ${request.type}"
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

        val btnApprove = findViewById<Button>(R.id.btnApprove)
        val btnReject = findViewById<Button>(R.id.btnReject)
        if (request.status == "NA_CEKANJU") {
            btnApprove.visibility = View.VISIBLE
            btnReject.visibility = View.VISIBLE
        } else {
            btnApprove.visibility = View.GONE
            btnReject.visibility = View.GONE
        }
    }

    private fun approveRequest() {
        if (request.status != "NA_CEKANJU") {
            Toast.makeText(this, "Zahtev je vec obradjen", Toast.LENGTH_SHORT).show()
            return
        }

        checkUserOverlapBeforeApproval { overlap ->
            if (overlap) {
                Toast.makeText(
                    this,
                    "Korisnik vec ima odobren zahtev koji se preklapa sa ovim periodom.",
                    Toast.LENGTH_LONG
                ).show()
                return@checkUserOverlapBeforeApproval
            }

            checkMinimumWorkersBeforeApproval { allowed ->
                if (!allowed) {
                    return@checkMinimumWorkersBeforeApproval
                }
                approveRequestAfterChecks()
            }
        }
    }

    private fun checkUserOverlapBeforeApproval(callback: (Boolean) -> Unit) {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->
                var overlap = false
                for (child in snapshot.children) {
                    val other = child.getValue(LeaveRequest::class.java) ?: continue
                    if (other.requestId == request.requestId) continue
                    if (other.username != request.username) continue
                    if (other.status != "ODOBREN") continue
                    if (datesOverlap(request.dateFrom, request.dateTo, other.dateFrom, other.dateTo)) {
                        overlap = true
                        break
                    }
                }
                callback(overlap)
            }
            .addOnFailureListener {
                callback(true)
            }
    }

    private fun checkMinimumWorkersBeforeApproval(callback: (Boolean) -> Unit) {
        database.child("positions")
            .child(request.tag)
            .child("minWorkers")
            .get()
            .addOnSuccessListener { minSnapshot ->
                val minWorkers = minSnapshot.getValue(Int::class.java) ?: 1

                database.child("users")
                    .get()
                    .addOnSuccessListener { usersSnapshot ->
                        val usersInTag = mutableListOf<User>()
                        usersSnapshot.children.forEach {
                            val user = it.getValue(User::class.java)
                            if (user != null && user.tag == request.tag) {
                                usersInTag.add(user)
                            }
                        }

                        database.child("leaveRequests")
                            .get()
                            .addOnSuccessListener { requestsSnapshot ->
                                val approvedLeaves = mutableListOf<LeaveRequest>()
                                requestsSnapshot.children.forEach {
                                    val leave = it.getValue(LeaveRequest::class.java)
                                    if (leave != null && leave.status == "ODOBREN" && leave.tag == request.tag) {
                                        approvedLeaves.add(leave)
                                    }
                                }

                                if (validateEveryDay(usersInTag, approvedLeaves, minWorkers)) {
                                    callback(true)
                                } else {
                                    Toast.makeText(
                                        this,
                                        "Minimalan broj radnika bi bio prekoracen.",
                                        Toast.LENGTH_LONG
                                    ).show()
                                    callback(false)
                                }
                            }
                    }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri proveri radnika", Toast.LENGTH_SHORT).show()
                callback(false)
            }
    }

    private fun validateEveryDay(
        users: List<User>,
        approvedLeaves: List<LeaveRequest>,
        minWorkers: Int
    ): Boolean {
        val newStart = parseDate(request.dateFrom) ?: return false
        val newEnd = parseDate(request.dateTo) ?: return false

        val calendar = java.util.Calendar.getInstance()
        calendar.time = newStart

        while (!calendar.time.after(newEnd)) {
            if (isNonWorkingDay(calendar)) {
                calendar.add(java.util.Calendar.DAY_OF_MONTH, 1)
                continue
            }

            val current = calendar.time
            val absentUsers = mutableSetOf<String>()

            approvedLeaves.forEach { leave ->
                val start = parseDate(leave.dateFrom) ?: return@forEach
                val end = parseDate(leave.dateTo) ?: return@forEach
                if (!current.before(start) && !current.after(end)) {
                    absentUsers.add(leave.username)
                }
            }

            absentUsers.add(request.username)
            val available = users.size - absentUsers.size

            if (available < minWorkers) {
                return false
            }

            calendar.add(java.util.Calendar.DAY_OF_MONTH, 1)
        }

        return true
    }

    private fun calculateWorkingDays(
        dateFrom: String,
        dateTo: String
    ): Int {
        val start = parseDate(dateFrom) ?: return 0
        val end = parseDate(dateTo) ?: return 0

        val calendar = java.util.Calendar.getInstance()
        calendar.time = start

        var workingDays = 0

        while (!calendar.time.after(end)) {
            if (!isNonWorkingDay(calendar)) {
                workingDays++
            }
            calendar.add(java.util.Calendar.DAY_OF_MONTH, 1)
        }

        return workingDays
    }

    private fun approveRequestAfterChecks() {
        database.child("users")
            .child(request.username)
            .get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java) ?: return@addOnSuccessListener

                val isVacation =
                    request.type.equals("Odmor", ignoreCase = true) ||
                            request.type.equals("ODMOR", ignoreCase = true)

                val realDaysCount =
                    if (isVacation) {
                        calculateWorkingDays(
                            request.dateFrom,
                            request.dateTo
                        )
                    } else {
                        request.daysCount
                    }

                if (isVacation && realDaysCount == 0) {
                    Toast.makeText(
                        this,
                        "Zahtev ne sadrzi radne dane (vikendi i praznici se ne racunaju).",
                        Toast.LENGTH_LONG
                    ).show()
                    return@addOnSuccessListener
                }

                if (isVacation && user.vacationDays < realDaysCount) {
                    Toast.makeText(
                        this,
                        "Korisnik nema dovoljno dana odmora",
                        Toast.LENGTH_LONG
                    ).show()
                    return@addOnSuccessListener
                }

                val updates = hashMapOf<String, Any>(
                    "leaveRequests/$requestId/status" to "ODOBREN",
                    "leaveRequests/$requestId/reviewedAt" to System.currentTimeMillis(),
                    "leaveRequests/$requestId/daysCount" to realDaysCount
                )

                if (isVacation) {
                    val newDays = user.vacationDays - realDaysCount
                    updates["users/${request.username}/vacationDays"] = newDays
                }

                database.updateChildren(updates)
                    .addOnSuccessListener {
                        request.status = "ODOBREN"
                        request.daysCount = realDaysCount

                        createUserNotification(request, true, "")
                        VacationNotificationHelper.createDueVacationNotificationsForUser(this, request.username)

                        Toast.makeText(this, "Zahtev odobren", Toast.LENGTH_SHORT).show()
                        finish()
                    }
                    .addOnFailureListener {
                        Toast.makeText(this, "Greska pri odobravanju zahteva", Toast.LENGTH_SHORT).show()
                    }
            }
    }

    private fun rejectRequest(adminComment: String) {
        if (request.status != "NA_CEKANJU") {
            Toast.makeText(this, "Zahtev je vec obradjen", Toast.LENGTH_SHORT).show()
            return
        }

        val updates = hashMapOf<String, Any>()
        updates["status"] = "ODBIJEN"
        updates["adminComment"] = adminComment
        updates["reviewedAt"] = System.currentTimeMillis()

        database.child("leaveRequests")
            .child(request.requestId)
            .updateChildren(updates)

        createUserNotification(request, false, adminComment)

        Toast.makeText(this, "Zahtev odbijen", Toast.LENGTH_SHORT).show()
        finish()
    }

    private fun datesOverlap(
        firstStart: String,
        firstEnd: String,
        secondStart: String,
        secondEnd: String
    ): Boolean {
        val fs = parseDate(firstStart) ?: return false
        val fe = parseDate(firstEnd) ?: return false
        val ss = parseDate(secondStart) ?: return false
        val se = parseDate(secondEnd) ?: return false
        return !fs.after(se) && !ss.after(fe)
    }

    private fun parseDate(value: String): java.util.Date? {
        return try {
            dateFormat.parse(value)
        } catch (e: Exception) {
            null
        }
    }

    private fun showRejectDialog() {
        val input = EditText(this)
        input.hint = "Unesite razlog odbijanja"

        AlertDialog.Builder(this)
            .setTitle("Odbijanje zahteva")
            .setMessage("Molimo unesite obrazlozenje.")
            .setView(input)
            .setCancelable(false)
            .setPositiveButton("Odbij", null)
            .setNegativeButton("Otkazi", null)
            .create()
            .apply {
                setOnShowListener {
                    getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                        val comment = input.text.toString().trim()
                        if (comment.isEmpty()) {
                            input.error = "Obrazlozenje je obavezno"
                            return@setOnClickListener
                        }
                        dismiss()
                        rejectRequest(comment)
                    }
                }
            }.show()
    }

    private fun createUserNotification(
        request: LeaveRequest,
        approved: Boolean,
        comment: String
    ) {
        val id = database.child("notifications").push().key ?: return
        val title = if (approved) "Zahtev odobren" else "Zahtev odbijen"
        val message = if (approved) {
            "Vas zahtev za ${request.type} je odobren."
        } else {
            "Vas zahtev je odbijen.\n\nRazlog:\n$comment"
        }

        val notification = mapOf(
            "notificationId" to id,
            "username" to request.username,
            "requestId" to request.requestId,
            "title" to title,
            "message" to message,
            "status" to "NOVO",
            "createdAt" to System.currentTimeMillis()
        )

        database.child("notifications")
            .child(id)
            .setValue(notification)
    }

    private fun isNonWorkingDay(calendar: java.util.Calendar): Boolean {
        val dayOfWeek = calendar.get(java.util.Calendar.DAY_OF_WEEK)
        if (dayOfWeek == java.util.Calendar.SATURDAY || dayOfWeek == java.util.Calendar.SUNDAY) return true
        val localDate = LocalDate.of(
            calendar.get(java.util.Calendar.YEAR),
            calendar.get(java.util.Calendar.MONTH) + 1,
            calendar.get(java.util.Calendar.DAY_OF_MONTH)
        )
        return Holidays.isHoliday(localDate)
    }
}