package com.example.oopim_projekat

import android.app.Dialog
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Button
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

class MainActivity : AppCompatActivity() {

    private lateinit var calendarView: com.kizitonwose.calendar.view.CalendarView
    private val currentMonth = YearMonth.now()
    private val startMonth = currentMonth.minusMonths(24)
    private val endMonth = currentMonth.plusMonths(24)
    private val database = FirebaseDatabase.getInstance().reference
    private val formatter = DateTimeFormatter.ofPattern("dd.MM.yyyy.")
    private val leaveDays = mutableMapOf<LocalDate, LeaveRequest>()
    private lateinit var tvMonth: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_home)

        HeaderHelper.loadHeader(this)

        tvMonth = findViewById(R.id.tvMonth)
        calendarView = findViewById(R.id.calendarHome)
        calendarView.dayViewResource = R.layout.calendar_day
        calendarView.monthScrollListener = {
            tvMonth.text =
                "${it.yearMonth.month.name.lowercase().replaceFirstChar { c -> c.uppercase() }} ${it.yearMonth.year}"
        }

        setupCalendar()
        createVacationNotifications()
        loadLeaveRequests()
        setupMainButtons()
    }

    private fun setupMainButtons() {
        findViewById<Button>(R.id.btnNewLeaveRequest).setOnClickListener {
            startActivity(Intent(this, LeaveRequestActivity::class.java))
        }

        findViewById<Button>(R.id.btnMyRequests).setOnClickListener {
            startActivity(Intent(this, MyRequestsActivity::class.java))
        }

        findViewById<Button>(R.id.btnChat).setOnClickListener {
            startActivity(Intent(this, ChatActivity::class.java))
        }
    }

    override fun onResume() {
        super.onResume()
        HeaderHelper.loadHeader(this)
        createVacationNotifications()
        loadLeaveRequests()
    }

    private fun setupCalendar() {
        val daysOfWeek = daysOfWeek(firstDayOfWeek = DayOfWeek.MONDAY)

        calendarView.dayBinder =
            object : MonthDayBinder<CalendarDayContainer> {

                override fun create(view: View): CalendarDayContainer {
                    return CalendarDayContainer(view)
                }

                override fun bind(
                    container: CalendarDayContainer,
                    data: CalendarDay
                ) {
                    container.dayText.text = data.date.dayOfMonth.toString()

                    val dayOfWeek = data.date.dayOfWeek
                    val isWeekend = dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY
                    val request = leaveDays[data.date]
                    val isHoliday = Holidays.isHoliday(data.date)

                    if (isHoliday) {
                        container.dayText.setBackgroundResource(R.drawable.bg_holiday_day)
                        container.dayText.setTextColor(getColor(android.R.color.white))

                        val holidayName = Holidays.getHolidayName(data.date) ?: "Državni praznik"
                        container.view.setOnClickListener {
                            showHolidayPopup(data.date, holidayName)
                        }
                        return
                    }

                    if (isWeekend) {
                        container.dayText.setBackgroundResource(R.drawable.bg_weekend)
                        container.dayText.setTextColor(getColor(R.color.rejected_text))
                        container.view.setOnClickListener {
                            Toast.makeText(this@MainActivity, "Vikend nije radni dan.", Toast.LENGTH_SHORT).show()
                        }
                        return
                    }

                    if (request != null) {
                        when (request.status) {
                            "NA_CEKANJU" -> container.dayText.setBackgroundResource(R.drawable.bg_pending_day)
                            "ODOBREN" -> container.dayText.setBackgroundResource(R.drawable.bg_approved_day)
                            else -> container.dayText.setBackgroundResource(R.drawable.bg_normal_day)
                        }
                        container.dayText.setTextColor(getColor(android.R.color.black))

                        container.view.setOnClickListener {
                            val intent = Intent(this@MainActivity, UserRequestDetailsActivity::class.java)
                            intent.putExtra("requestId", request.requestId)
                            startActivity(intent)
                        }
                        return
                    }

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

                    container.view.setOnClickListener {
                        Toast.makeText(this@MainActivity, "Nemate zahtev za ovaj datum.", Toast.LENGTH_SHORT).show()
                    }
                }
            }

        calendarView.setup(startMonth, endMonth, daysOfWeek.first())
        calendarView.scrollToMonth(currentMonth)
    }

    private fun showHolidayPopup(date: LocalDate, holidayName: String) {
        val dialog = Dialog(this)
        dialog.setContentView(R.layout.dialog_holiday_info)
        dialog.setCancelable(false)

        val displayMetrics = resources.displayMetrics
        val width = (displayMetrics.widthPixels * 0.8).toInt()
        dialog.window?.setLayout(width, android.view.ViewGroup.LayoutParams.WRAP_CONTENT)

        val tvName = dialog.findViewById<TextView>(R.id.tvHolidayName)
        val tvDate = dialog.findViewById<TextView>(R.id.tvHolidayDate)
        val btnClose = dialog.findViewById<Button>(R.id.btnCloseHoliday)

        tvName.text = holidayName
        tvDate.text = date.format(DateTimeFormatter.ofPattern("dd.MM.yyyy."))

        btnClose.setOnClickListener {
            dialog.dismiss()
        }

        dialog.show()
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
                Toast.makeText(this, "Greska pri ucitavanju zahteva: ${it.message}", Toast.LENGTH_SHORT).show()
            }
    }

    private fun createVacationNotifications() {
        val username = getSharedPreferences("app_prefs", MODE_PRIVATE)
            .getString("username", "") ?: ""

        VacationNotificationHelper
            .createDueVacationNotificationsForUser(this, username)
    }
}