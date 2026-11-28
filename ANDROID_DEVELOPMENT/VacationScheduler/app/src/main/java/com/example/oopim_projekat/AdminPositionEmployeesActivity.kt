package com.example.oopim_projekat

import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase
import com.kizitonwose.calendar.core.CalendarDay
import com.kizitonwose.calendar.core.DayPosition
import com.kizitonwose.calendar.core.daysOfWeek
import com.kizitonwose.calendar.view.MonthDayBinder
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

class AdminPositionEmployeesActivity : AppCompatActivity() {

    private lateinit var layoutEmployees: LinearLayout
    private lateinit var tvSelectedDate: TextView
    private lateinit var tvPositionMonth: TextView
    private lateinit var calendarPosition: com.kizitonwose.calendar.view.CalendarView

    private val employees = mutableListOf<User>()
    private val allLeaveRequests = mutableListOf<LeaveRequest>()

    private val database = FirebaseDatabase.getInstance().reference

    private var tag = ""
    private var minWorkers = 1

    private val dateFormatter =
        DateTimeFormatter.ofPattern("dd.MM.yyyy.", Locale.getDefault())

    private var selectedLocalDate = LocalDate.now()
    private var selectedDate = selectedLocalDate.format(dateFormatter)

    private val currentMonth = YearMonth.now()
    private val startMonth = currentMonth.minusMonths(24)
    private val endMonth = currentMonth.plusMonths(24)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_position_employees)

        HeaderHelper.loadHeader(this)

        tag = intent.getStringExtra("tag") ?: ""

        findViewById<TextView>(R.id.tvPositionTitle).text =
            "Pozicija: $tag"

        tvSelectedDate = findViewById(R.id.tvSelectedDate)
        tvPositionMonth = findViewById(R.id.tvPositionMonth)
        calendarPosition = findViewById(R.id.calendarPosition)
        layoutEmployees = findViewById(R.id.layoutEmployees)

        tvSelectedDate.text =
            "Izabrani datum: $selectedDate"

        findViewById<Button>(R.id.btnBack).setOnClickListener {
            finish()
        }

        setupCalendar()
        loadData()
    }

    private fun setupCalendar() {
        val daysOfWeek =
            daysOfWeek(firstDayOfWeek = DayOfWeek.MONDAY)

        calendarPosition.dayBinder =
            object : MonthDayBinder<CalendarDayContainer> {

                override fun create(view: View): CalendarDayContainer {
                    return CalendarDayContainer(view)
                }

                override fun bind(
                    container: CalendarDayContainer,
                    data: CalendarDay
                ) {
                    bindCalendarDay(container, data)
                }
            }

        calendarPosition.setup(
            startMonth,
            endMonth,
            daysOfWeek.first()
        )

        calendarPosition.scrollToMonth(currentMonth)

        calendarPosition.monthScrollListener = { month ->
            tvPositionMonth.text =
                formatMonthTitle(month.yearMonth)
        }

        tvPositionMonth.text =
            formatMonthTitle(currentMonth)
    }

    private fun bindCalendarDay(
        container: CalendarDayContainer,
        data: CalendarDay
    ) {
        val date = data.date

        container.dayText.text =
            date.dayOfMonth.toString()

        container.dayText.setTextColor(
            getColor(android.R.color.black)
        )

        container.dayText.setBackgroundResource(
            R.drawable.bg_normal_day
        )

        container.dayText.alpha =
            if (data.position == DayPosition.MonthDate) {
                1f
            } else {
                0.25f
            }

        if (data.position != DayPosition.MonthDate) {
            container.view.setOnClickListener(null)
            return
        }

        if (isWeekend(date)) {
            container.dayText.setBackgroundResource(
                R.drawable.bg_position_weekend_day
            )

            container.view.setOnClickListener {
                selectedLocalDate = date
                selectedDate = date.format(dateFormatter)

                tvSelectedDate.text =
                    "Izabrani datum: $selectedDate - vikend se ne računa"

                refreshEmployees()
                calendarPosition.notifyCalendarChanged()
            }

            return
        }

        val availableWorkers =
            getAvailableWorkersCount(date)

        when {
            availableWorkers <= minWorkers -> {
                container.dayText.setBackgroundResource(
                    R.drawable.bg_position_no_worker_day
                )
            }

            availableWorkers == minWorkers + 1 -> {
                container.dayText.setBackgroundResource(
                    R.drawable.bg_position_one_worker_day
                )
            }

            availableWorkers > minWorkers + 1 -> {
                container.dayText.setBackgroundResource(
                    R.drawable.bg_position_many_workers_day
                )
            }
        }

        if (date == selectedLocalDate) {
            container.dayText.setTextColor(
                getColor(R.color.primary)
            )
        }

        container.view.setOnClickListener {
            selectedLocalDate = date
            selectedDate = date.format(dateFormatter)

            val available =
                getAvailableWorkersCount(date)

            tvSelectedDate.text =
                "Izabrani datum: $selectedDate | Prisutno: $available | Minimum: $minWorkers"

            refreshEmployees()
            calendarPosition.notifyCalendarChanged()
        }
    }

    private fun loadData() {
        loadMinWorkers()
        loadEmployees()
        loadLeaveRequests()
    }

    private fun loadMinWorkers() {
        database.child("positions")
            .child(tag)
            .child("minWorkers")
            .get()
            .addOnSuccessListener { snapshot ->
                minWorkers =
                    snapshot.getValue(Int::class.java) ?: 1

                refreshEmployees()
                refreshCalendar()
            }
            .addOnFailureListener {
                minWorkers = 1
                refreshEmployees()
                refreshCalendar()
            }
    }

    private fun loadEmployees() {
        database.child("users")
            .get()
            .addOnSuccessListener { snapshot ->

                employees.clear()

                for (child in snapshot.children) {
                    val user =
                        child.getValue(User::class.java)

                    if (user != null && user.tag == tag) {
                        if (user.username.isEmpty()) {
                            user.username = child.key ?: ""
                        }

                        employees.add(user)
                    }
                }

                employees.sortWith(
                    compareBy<User> { it.lastName }
                        .thenBy { it.firstName }
                )

                refreshEmployees()
                refreshCalendar()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greška pri učitavanju radnika",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun loadLeaveRequests() {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                allLeaveRequests.clear()

                for (child in snapshot.children) {
                    val request =
                        child.getValue(LeaveRequest::class.java)

                    if (
                        request != null &&
                        request.status == "ODOBREN" &&
                        request.tag == tag
                    ) {
                        if (request.requestId.isEmpty()) {
                            request.requestId = child.key ?: ""
                        }

                        allLeaveRequests.add(request)
                    }
                }

                refreshEmployees()
                refreshCalendar()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greška pri učitavanju odsustava",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun refreshEmployees() {
        if (!::layoutEmployees.isInitialized) {
            return
        }

        layoutEmployees.removeAllViews()

        val inflater = layoutInflater
        val absentUsernames =
            getAbsentUsernamesForDate(selectedLocalDate)

        val selectedIsWeekend =
            isWeekend(selectedLocalDate)

        for (user in employees) {
            val view =
                inflater.inflate(
                    R.layout.item_position_employee,
                    layoutEmployees,
                    false
                )

            val card =
                view.findViewById<View>(
                    R.id.layoutEmployeeCard
                )

            val tvName =
                view.findViewById<TextView>(
                    R.id.tvEmployeeName
                )

            val tvUsername =
                view.findViewById<TextView>(
                    R.id.tvEmployeeUsername
                )

            val tvVacation =
                view.findViewById<TextView>(
                    R.id.tvVacationDays
                )

            val tvTag =
                view.findViewById<TextView>(
                    R.id.tvEmployeeTag
                )

            val tvStatus =
                view.findViewById<TextView>(
                    R.id.tvAvailabilityStatus
                )

            tvName.text =
                "${user.firstName} ${user.lastName}"

            tvUsername.text =
                user.username

            tvVacation.text =
                "Preostalo dana odmora: ${user.vacationDays}"

            tvTag.text =
                "Pozicija: ${user.tag}"

            val absent =
                absentUsernames.contains(user.username)

            if (selectedIsWeekend) {
                card.setBackgroundResource(
                    R.drawable.bg_card
                )

                tvStatus.text =
                    "Vikend - ne računa se"

            } else if (absent) {
                card.setBackgroundResource(
                    R.drawable.bg_chip_rejected
                )

                tvStatus.text =
                    "Odsutan"

            } else {
                card.setBackgroundResource(
                    R.drawable.bg_chip_approved
                )

                tvStatus.text =
                    "Prisutan"
            }

            layoutEmployees.addView(view)
        }
    }

    private fun getAvailableWorkersCount(
        date: LocalDate
    ): Int {
        if (isWeekend(date)) {
            return 0
        }

        val absentUsernames =
            getAbsentUsernamesForDate(date)

        return employees.size - absentUsernames.size
    }

    private fun getAbsentUsernamesForDate(
        date: LocalDate
    ): Set<String> {
        val absentUsernames =
            mutableSetOf<String>()

        if (isWeekend(date)) {
            return absentUsernames
        }

        for (request in allLeaveRequests) {
            if (
                isDateInsideRange(
                    date,
                    request.dateFrom,
                    request.dateTo
                )
            ) {
                absentUsernames.add(request.username)
            }
        }

        return absentUsernames
    }

    private fun isDateInsideRange(
        selected: LocalDate,
        from: String,
        to: String
    ): Boolean {
        val fromDate =
            parseLocalDate(from) ?: return false

        val toDate =
            parseLocalDate(to) ?: return false

        return !selected.isBefore(fromDate) &&
                !selected.isAfter(toDate)
    }

    private fun parseLocalDate(
        value: String
    ): LocalDate? {
        return try {
            LocalDate.parse(value, dateFormatter)
        } catch (e: Exception) {
            null
        }
    }

    private fun isWeekend(
        date: LocalDate
    ): Boolean {
        return date.dayOfWeek == DayOfWeek.SATURDAY ||
                date.dayOfWeek == DayOfWeek.SUNDAY
    }

    private fun refreshCalendar() {
        if (!::calendarPosition.isInitialized) {
            return
        }

        calendarPosition.post {
            calendarPosition.notifyCalendarChanged()
            calendarPosition.invalidate()
        }
    }

    private fun formatMonthTitle(
        yearMonth: YearMonth
    ): String {
        val months = listOf(
            "Januar",
            "Februar",
            "Mart",
            "April",
            "Maj",
            "Jun",
            "Jul",
            "Avgust",
            "Septembar",
            "Oktobar",
            "Novembar",
            "Decembar"
        )

        return "${months[yearMonth.monthValue - 1]} ${yearMonth.year}"
    }

    override fun onResume() {
        super.onResume()

        HeaderHelper.loadHeader(this)

        if (::calendarPosition.isInitialized) {
            loadData()
        }
    }
}