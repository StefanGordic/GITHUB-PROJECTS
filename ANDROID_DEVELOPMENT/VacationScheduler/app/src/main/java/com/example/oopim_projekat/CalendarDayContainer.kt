package com.example.oopim_projekat

import android.view.View
import android.widget.TextView
import com.kizitonwose.calendar.view.ViewContainer

class CalendarDayContainer(view: View) : ViewContainer(view) {

    val dayText = view.findViewById<TextView>(R.id.dayText)

}