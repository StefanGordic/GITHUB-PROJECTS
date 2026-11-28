package com.example.oopim_projekat

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.view.View
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import com.bumptech.glide.Glide
import com.google.firebase.database.FirebaseDatabase
import com.kizitonwose.calendar.core.DayPosition
import com.kizitonwose.calendar.core.daysOfWeek
import com.kizitonwose.calendar.view.MonthDayBinder
import java.text.SimpleDateFormat
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.abs

class LeaveRequestActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences
    private lateinit var spLeaveType: Spinner
    private lateinit var etDateFrom: EditText
    private lateinit var etDateTo: EditText
    private lateinit var etReason: EditText
    private lateinit var btnSubmitRequest: Button
    private lateinit var tvAvailableDays: TextView

    private var currentUser: User? = null
    private var selectedDateFrom: Long? = null
    private var selectedDateTo: Long? = null
    private var activeDateField: DateField = DateField.FROM

    private lateinit var calendarView: com.kizitonwose.calendar.view.CalendarView
    private lateinit var tvMonth: TextView
    private val leaveDays = mutableMapOf<LocalDate, LeaveRequest>()
    private val currentMonth = YearMonth.now()
    private val startMonth = currentMonth.minusMonths(24)
    private val endMonth = currentMonth.plusMonths(24)

    private val database = FirebaseDatabase.getInstance().reference
    private val dateFormat = SimpleDateFormat("dd.MM.yyyy.", Locale.getDefault())

    enum class DateField { FROM, TO }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_leave_request)

        HeaderHelper.loadHeader(this)

        prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)
        initViews()
        setupHeaderActions()
        setupSpinner()
        setupCalendar()
        loadLeaveRequests()
        loadUserData()
        setupSubmitButton()
    }

    private fun initViews() {
        calendarView = findViewById(R.id.calendarRequest)
        tvMonth = findViewById(R.id.tvMonth)
        spLeaveType = findViewById(R.id.spLeaveType)
        etDateFrom = findViewById(R.id.etDateFrom)
        etDateTo = findViewById(R.id.etDateTo)
        etReason = findViewById(R.id.etReason)
        btnSubmitRequest = findViewById(R.id.btnSubmitRequest)
        tvAvailableDays = findViewById(R.id.tvAvailableDays)

        etDateFrom.setOnClickListener {
            activeDateField = DateField.FROM
            Toast.makeText(this, "Izaberite datum pocetka na kalendaru", Toast.LENGTH_SHORT).show()
        }

        etDateTo.setOnClickListener {
            if (spLeaveType.selectedItem.toString() == "Slobodan dan") {
                Toast.makeText(
                    this,
                    "Za slobodan dan datum od i datum do moraju biti isti.",
                    Toast.LENGTH_SHORT
                ).show()
                return@setOnClickListener
            }
            activeDateField = DateField.TO
            Toast.makeText(this, "Izaberite datum zavrsetka na kalendaru", Toast.LENGTH_SHORT).show()
        }

        findViewById<Button>(R.id.btnBackLeaveRequest).setOnClickListener {
            finish()
        }
    }

    private fun setupHeaderActions() {
        val avatar = findViewById<ImageView>(R.id.ivHeaderUserAvatar)
        avatar.setOnClickListener {
            startActivity(Intent(this, EditUserActivity::class.java))
        }

        val btnSettings = findViewById<ImageButton>(R.id.btnSettings)
        btnSettings.setOnClickListener {
            startActivity(Intent(this, EditUserActivity::class.java))
        }

        val btnNotifications = findViewById<ImageButton>(R.id.btnNotifications)
        btnNotifications.setOnClickListener {
            startActivity(Intent(this, NotificationsActivity::class.java))
        }
    }

    private fun setupSpinner() {
        val leaveTypes = listOf("Odmor", "Bolovanje", "Slobodan dan")
        val adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, leaveTypes)
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        spLeaveType.adapter = adapter

        spLeaveType.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                when (spLeaveType.selectedItem.toString()) {
                    "Slobodan dan" -> {
                        etDateTo.isEnabled = false
                        etDateTo.alpha = 0.5f
                        if (selectedDateFrom != null) {
                            selectedDateTo = selectedDateFrom
                            etDateTo.setText(dateFormat.format(selectedDateFrom!!))
                        } else {
                            etDateTo.text.clear()
                        }
                    }
                    else -> {
                        etDateTo.isEnabled = true
                        etDateTo.alpha = 1f
                        selectedDateTo = null
                        etDateTo.text.clear()
                        activeDateField = DateField.FROM
                    }
                }
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
    }

    private fun setupCalendar() {
        val daysOfWeek = daysOfWeek(firstDayOfWeek = java.time.DayOfWeek.MONDAY)

        calendarView.dayBinder =
            object : MonthDayBinder<CalendarDayContainer> {

                override fun create(view: View): CalendarDayContainer {
                    return CalendarDayContainer(view)
                }

                override fun bind(
                    container: CalendarDayContainer,
                    data: com.kizitonwose.calendar.core.CalendarDay
                ) {
                    container.dayText.text = data.date.dayOfMonth.toString()

                    val dayOfWeek = data.date.dayOfWeek
                    val isWeekend = dayOfWeek == java.time.DayOfWeek.SATURDAY || dayOfWeek == java.time.DayOfWeek.SUNDAY
                    val request = leaveDays[data.date]
                    val isHoliday = Holidays.isHoliday(data.date)

                    when {
                        isHoliday -> {
                            container.dayText.setBackgroundResource(R.drawable.bg_holiday_day)
                            container.dayText.setTextColor(getColor(android.R.color.white))
                        }
                        isWeekend -> {
                            container.dayText.setBackgroundResource(R.drawable.bg_weekend)
                            container.dayText.setTextColor(getColor(R.color.rejected_text))
                        }
                        request != null -> {
                            val bgRes = when (request.status) {
                                "NA_CEKANJU" -> R.drawable.bg_pending_day
                                "ODOBREN" -> R.drawable.bg_approved_day
                                else -> R.drawable.bg_normal_day
                            }
                            container.dayText.setBackgroundResource(bgRes)
                            container.dayText.setTextColor(getColor(android.R.color.black))
                        }
                        else -> {
                            if (data.date == LocalDate.now()) {
                                container.dayText.setTextColor(getColor(R.color.blue))
                            } else {
                                container.dayText.setTextColor(getColor(android.R.color.black))
                            }
                            if (data.position == DayPosition.MonthDate) {
                                container.dayText.alpha = 1f
                            } else {
                                container.dayText.alpha = 0.25f
                            }
                            container.dayText.setBackgroundResource(R.drawable.bg_normal_day)
                        }
                    }

                    container.view.setOnClickListener {
                        val today = LocalDate.now()
                        if (data.date.isBefore(today)) {
                            Toast.makeText(
                                this@LeaveRequestActivity,
                                "Ne mozete odabrati datum pre danasnjeg.",
                                Toast.LENGTH_SHORT
                            ).show()
                            return@setOnClickListener
                        }

                        val selectedDate = data.date
                        val calendar = Calendar.getInstance()
                        calendar.set(selectedDate.year, selectedDate.monthValue - 1, selectedDate.dayOfMonth, 0, 0, 0)
                        calendar.set(Calendar.MILLISECOND, 0)
                        val millis = calendar.timeInMillis

                        when (activeDateField) {
                            DateField.FROM -> {
                                selectedDateFrom = millis
                                etDateFrom.setText(dateFormat.format(millis))

                                if (spLeaveType.selectedItem.toString() == "Slobodan dan") {
                                    selectedDateTo = millis
                                    etDateTo.setText(dateFormat.format(millis))
                                    activeDateField = DateField.FROM
                                    return@setOnClickListener
                                }

                                if (selectedDateTo != null && selectedDateTo!! < selectedDateFrom!!) {
                                    selectedDateTo = null
                                    etDateTo.text.clear()
                                }

                                activeDateField = DateField.TO
                                Toast.makeText(
                                    this@LeaveRequestActivity,
                                    "Sada izaberite datum zavrsetka",
                                    Toast.LENGTH_SHORT
                                ).show()
                            }
                            DateField.TO -> {
                                if (selectedDateFrom == null) {
                                    Toast.makeText(
                                        this@LeaveRequestActivity,
                                        "Prvo izaberite datum pocetka",
                                        Toast.LENGTH_SHORT
                                    ).show()
                                    activeDateField = DateField.FROM
                                    return@setOnClickListener
                                }
                                if (millis < selectedDateFrom!!) {
                                    Toast.makeText(
                                        this@LeaveRequestActivity,
                                        "Datum zavrsetka ne moze biti pre datuma pocetka",
                                        Toast.LENGTH_SHORT
                                    ).show()
                                    return@setOnClickListener
                                }
                                selectedDateTo = millis
                                etDateTo.setText(dateFormat.format(millis))
                                activeDateField = DateField.FROM
                            }
                        }
                    }
                }
            }

        calendarView.setup(startMonth, endMonth, daysOfWeek.first())
        calendarView.scrollToMonth(currentMonth)

        calendarView.monthScrollListener = {
            tvMonth.text = "${it.yearMonth.month.name.lowercase().replaceFirstChar { c -> c.uppercase() }} ${it.yearMonth.year}"
        }
        tvMonth.text = "${currentMonth.month.name.lowercase().replaceFirstChar { c -> c.uppercase() }} ${currentMonth.year}"
    }

    private fun loadLeaveRequests() {
        val username = getSharedPreferences("app_prefs", MODE_PRIVATE)
            .getString("username", "") ?: ""

        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->
                leaveDays.clear()

                val dateFormatter = DateTimeFormatter.ofPattern("dd.MM.yyyy.")

                for (child in snapshot.children) {
                    val request = child.getValue(LeaveRequest::class.java) ?: continue

                    if (request.username != username) continue
                    if (request.status != "ODOBREN" && request.status != "NA_CEKANJU") continue

                    try {
                        val start = LocalDate.parse(request.dateFrom, dateFormatter)
                        val end = LocalDate.parse(request.dateTo, dateFormatter)

                        var current = start
                        while (!current.isAfter(end)) {
                            leaveDays[current] = request
                            current = current.plusDays(1)
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                    }
                }

                calendarView.post {
                    calendarView.notifyCalendarChanged()
                    calendarView.invalidate()
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju zahteva", Toast.LENGTH_SHORT).show()
            }
    }

    private fun loadUserData() {
        val username = prefs.getString("username", null)
        if (username.isNullOrEmpty()) {
            Toast.makeText(this, "Korisnik nije prijavljen", Toast.LENGTH_SHORT).show()
            finish()
            return
        }
        database.child("users").child(username).get()
            .addOnSuccessListener { snapshot ->
                if (snapshot.exists()) {
                    val user = snapshot.getValue(User::class.java)
                    if (user != null) {
                        currentUser = user

                        findViewById<TextView>(R.id.tvHeaderUserName).text = "${user.firstName} ${user.lastName}"
                        findViewById<TextView>(R.id.tvHeaderUserTag).text = user.tag

                        tvAvailableDays.text = "Dostupno dana: ${user.vacationDays}"
                        if (user.imageUrl.isNotEmpty()) {
                            Glide.with(this)
                                .load(user.imageUrl)
                                .circleCrop()
                                .into(findViewById(R.id.ivHeaderUserAvatar))
                        }
                    }
                } else {
                    Toast.makeText(this, "Korisnik nije pronadjen", Toast.LENGTH_SHORT).show()
                    finish()
                }
            }
            .addOnFailureListener { Toast.makeText(this, "Greska pri ucitavanju profila", Toast.LENGTH_SHORT).show() }
    }

    private fun setupSubmitButton() {
        btnSubmitRequest.setOnClickListener { submitLeaveRequest() }
    }

    private fun submitLeaveRequest() {
        val user = currentUser
        if (user == null) {
            Toast.makeText(this, "Podaci korisnika nisu ucitani", Toast.LENGTH_SHORT).show()
            return
        }

        val dateFrom = selectedDateFrom
        val dateTo = selectedDateTo
        val leaveType = spLeaveType.selectedItem.toString()
        val reason = etReason.text.toString().trim()

        if (dateFrom == null) {
            Toast.makeText(this, "Izaberite datum pocetka", Toast.LENGTH_SHORT).show()
            return
        }
        if (dateTo == null) {
            Toast.makeText(this, "Izaberite datum zavrsetka", Toast.LENGTH_SHORT).show()
            return
        }
        if (reason.isEmpty()) {
            Toast.makeText(this, "Unesite obrazlozenje", Toast.LENGTH_SHORT).show()
            return
        }

        val daysCount = calculateDaysCount(dateFrom, dateTo)

        if (leaveType == "Odmor" && daysCount == 0) {
            Toast.makeText(
                this,
                "Izabrani period ne sadrzi radne dane. Subota i nedelja se ne racunaju.",
                Toast.LENGTH_LONG
            ).show()
            return
        }

        if (leaveType == "Odmor" && daysCount > user.vacationDays) {
            Toast.makeText(
                this,
                "Nemate dovoljno dostupnih dana za odmor",
                Toast.LENGTH_SHORT
            ).show()
            return
        }

        checkExistingLeave(user, dateFrom, dateTo) { hasOverlap ->
            if (hasOverlap) {
                Toast.makeText(
                    this,
                    "Vec imate zahtev (odobren ili na cekanju) u izabranom periodu.",
                    Toast.LENGTH_LONG
                ).show()
                return@checkExistingLeave
            }

            if (leaveType == "Odmor") {
                checkMinimumWorkers(
                    user,
                    dateFrom,
                    dateTo
                ) { allowed ->
                    if (!allowed) {
                        return@checkMinimumWorkers
                    }
                    saveLeaveRequest(
                        user,
                        leaveType,
                        reason,
                        dateFrom,
                        dateTo,
                        daysCount
                    )
                }
                return@checkExistingLeave
            }

            saveLeaveRequest(
                user,
                leaveType,
                reason,
                dateFrom,
                dateTo,
                daysCount
            )
        }
    }

    private fun checkExistingLeave(
        user: User,
        start: Long,
        end: Long,
        callback: (Boolean) -> Unit
    ) {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->
                var overlapFound = false
                for (child in snapshot.children) {
                    val request = child.getValue(LeaveRequest::class.java) ?: continue

                    if (request.username != user.username) continue
                    if (request.status != "ODOBREN" && request.status != "NA_CEKANJU") continue

                    val reqStart = parseDate(request.dateFrom)?.time ?: continue
                    val reqEnd = parseDate(request.dateTo)?.time ?: continue

                    if (periodsOverlap(start, end, reqStart, reqEnd)) {
                        overlapFound = true
                        break
                    }
                }
                callback(overlapFound)
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri proveri postojecih zahteva", Toast.LENGTH_SHORT).show()
                callback(true)
            }
    }

    private fun checkMinimumWorkers(
        user: User,
        dateFrom: Long,
        dateTo: Long,
        callback: (Boolean) -> Unit
    ) {
        database.child("positions")
            .child(user.tag)
            .child("minWorkers")
            .get()
            .addOnSuccessListener { minSnapshot ->
                val minWorkers = minSnapshot.getValue(Int::class.java) ?: 1

                database.child("users")
                    .get()
                    .addOnSuccessListener { usersSnapshot ->
                        val usersInTag = mutableListOf<User>()

                        usersSnapshot.children.forEach {
                            val worker = it.getValue(User::class.java)
                            if (worker != null && worker.tag == user.tag) {
                                usersInTag.add(worker)
                            }
                        }

                        database.child("leaveRequests")
                            .get()
                            .addOnSuccessListener { requestsSnapshot ->
                                val approvedLeaves = mutableListOf<LeaveRequest>()

                                requestsSnapshot.children.forEach {
                                    val leave = it.getValue(LeaveRequest::class.java)
                                    if (leave != null && leave.status == "ODOBREN" && leave.tag == user.tag) {
                                        approvedLeaves.add(leave)
                                    }
                                }

                                val allowed = validateEveryDay(
                                    usersInTag,
                                    approvedLeaves,
                                    user.username,
                                    dateFrom,
                                    dateTo,
                                    minWorkers
                                )

                                callback(allowed)
                            }
                            .addOnFailureListener {
                                Toast.makeText(this, "Greska pri ucitavanju zahteva", Toast.LENGTH_SHORT).show()
                                callback(false)
                            }
                    }
                    .addOnFailureListener {
                        Toast.makeText(this, "Greska pri ucitavanju korisnika", Toast.LENGTH_SHORT).show()
                        callback(false)
                    }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju minimalnog broja radnika", Toast.LENGTH_SHORT).show()
                callback(false)
            }
    }

    private fun saveLeaveRequest(
        user: User,
        leaveType: String,
        reason: String,
        dateFrom: Long,
        dateTo: Long,
        daysCount: Int
    ) {
        val requestId = database.child("leaveRequests").push().key
        if (requestId == null) {
            Toast.makeText(this, "Greska pri kreiranju zahteva", Toast.LENGTH_SHORT).show()
            return
        }

        val leaveRequest = LeaveRequest(
            requestId = requestId,
            username = user.username,
            firstName = user.firstName,
            lastName = user.lastName,
            tag = user.tag,
            type = leaveType,
            dateFrom = dateFormat.format(dateFrom),
            dateTo = dateFormat.format(dateTo),
            reason = reason,
            status = "NA_CEKANJU",
            daysCount = daysCount,
            createdAt = System.currentTimeMillis()
        )

        database.child("leaveRequests").child(requestId).setValue(leaveRequest)
            .addOnSuccessListener {
                createAdminNotification(user, leaveRequest)
                createUserNotification(user, leaveRequest)
                Toast.makeText(this, "Zahtev je uspesno poslat", Toast.LENGTH_SHORT).show()
                finish()
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri slanju zahteva", Toast.LENGTH_SHORT).show()
            }
    }

    private fun periodsOverlap(start1: Long, end1: Long, start2: Long, end2: Long): Boolean {
        return start1 <= end2 && end1 >= start2
    }

    private fun validateEveryDay(
        users: List<User>,
        approvedLeaves: List<LeaveRequest>,
        currentUsername: String,
        startMillis: Long,
        endMillis: Long,
        minWorkers: Int
    ): Boolean {
        val start = Instant.ofEpochMilli(startMillis).atZone(ZoneId.systemDefault()).toLocalDate()
        val end = Instant.ofEpochMilli(endMillis).atZone(ZoneId.systemDefault()).toLocalDate()

        var current = start
        while (!current.isAfter(end)) {
            if (isNonWorkingDay(current)) {
                current = current.plusDays(1)
                continue
            }

            val currentDate = Date.from(current.atStartOfDay(ZoneId.systemDefault()).toInstant())

            val absentUsers = mutableSetOf<String>()

            approvedLeaves.forEach { leave ->
                val leaveStart = parseDate(leave.dateFrom) ?: return@forEach
                val leaveEnd = parseDate(leave.dateTo) ?: return@forEach
                if (!currentDate.before(leaveStart) && !currentDate.after(leaveEnd)) {
                    absentUsers.add(leave.username)
                }
            }

            absentUsers.add(currentUsername)
            val available = users.size - absentUsers.size

            if (available < minWorkers) {
                Toast.makeText(
                    this,
                    "U izabranom periodu nema dovoljno radnika u sektoru ${currentUser?.tag}.",
                    Toast.LENGTH_LONG
                ).show()
                return false
            }

            current = current.plusDays(1)
        }

        return true
    }

    private fun parseDate(value: String): Date? {
        return try {
            dateFormat.parse(value)
        } catch (e: Exception) {
            null
        }
    }

    private fun createAdminNotification(user: User, request: LeaveRequest) {
        val notificationId = database.child("adminNotifications").push().key ?: return
        val notification = mapOf(
            "notificationId" to notificationId,
            "title" to "Novi zahtev za odsustvo",
            "message" to "${user.firstName} ${user.lastName} je poslao/la zahtev za ${request.type}",
            "username" to user.username,
            "requestId" to request.requestId,
            "status" to "NOVO",
            "createdAt" to System.currentTimeMillis()
        )
        database.child("adminNotifications")
            .child(notificationId)
            .setValue(notification)
    }

    private fun createUserNotification(user: User, request: LeaveRequest) {
        val notificationId = database.child("notifications").push().key ?: return
        val notification = mapOf(
            "notificationId" to notificationId,
            "username" to user.username,
            "title" to "Zahtev poslat",
            "message" to "Vas zahtev za ${request.type.lowercase()} je uspesno poslat i ceka odobrenje administratora.",
            "requestId" to request.requestId,
            "status" to "NOVO",
            "createdAt" to System.currentTimeMillis()
        )
        database.child("notifications")
            .child(notificationId)
            .setValue(notification)
    }

    private fun calculateDaysCount(dateFrom: Long, dateTo: Long): Int {
        val start = Instant.ofEpochMilli(dateFrom).atZone(ZoneId.systemDefault()).toLocalDate()
        val end = Instant.ofEpochMilli(dateTo).atZone(ZoneId.systemDefault()).toLocalDate()

        var workingDays = 0
        var current = start
        while (!current.isAfter(end)) {
            val isNonWorking = isNonWorkingDay(current)
            if (!isNonWorking) {
                workingDays++
            }
            current = current.plusDays(1)
        }
        return workingDays
    }

    private fun isNonWorkingDay(date: LocalDate): Boolean {
        val dayOfWeek = date.dayOfWeek
        if (dayOfWeek == java.time.DayOfWeek.SATURDAY || dayOfWeek == java.time.DayOfWeek.SUNDAY) {
            return true
        }
        val isHoliday = Holidays.isHoliday(date)
        if (isHoliday) {
        } else {
        }
        return isHoliday
    }

    override fun onResume() {
        super.onResume()
        HeaderHelper.loadHeader(this)
        loadLeaveRequests()
        loadUserData()
    }
}