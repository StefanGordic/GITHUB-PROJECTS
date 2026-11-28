package com.example.oopim_projekat

import android.os.Bundle
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.Spinner
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase
import java.util.Calendar
import android.text.Editable
import android.text.TextWatcher

class AdminLeavesActivity : AppCompatActivity() {

    private lateinit var spLeaveYear: Spinner
    private lateinit var rvAllLeaves: RecyclerView
    private lateinit var adapter: AdminLeavesAdapter
    private lateinit var etLeaveMonth: EditText

    private val database =
        FirebaseDatabase.getInstance().reference

    private val allApprovedLeaves =
        mutableListOf<LeaveRequest>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_all_leaves)
        HeaderHelper.loadHeader(this)

        spLeaveYear = findViewById(R.id.spLeaveYear)
        etLeaveMonth = findViewById(R.id.etLeaveMonth)
        rvAllLeaves = findViewById(R.id.rvAllLeaves)
        adapter = AdminLeavesAdapter(mutableListOf())
        rvAllLeaves.layoutManager = LinearLayoutManager(this)
        rvAllLeaves.adapter = adapter

        findViewById<Button>(R.id.btnBackLeaves)
            .setOnClickListener {
                finish()
            }

        setupYearSpinner()

        etLeaveMonth.addTextChangedListener(
            object : TextWatcher {

                override fun beforeTextChanged(
                    s: CharSequence?,
                    start: Int,
                    count: Int,
                    after: Int
                ) {
                }

                override fun onTextChanged(
                    s: CharSequence?,
                    start: Int,
                    before: Int,
                    count: Int
                ) {
                    applyYearFilter()
                }

                override fun afterTextChanged(
                    s: Editable?
                ) {
                }
            }
        )

        loadApprovedLeaves()
    }

    private fun setupYearSpinner() {
        val currentYear =
            Calendar.getInstance()
                .get(Calendar.YEAR)

        val years =
            listOf(
                currentYear.toString(),
                (currentYear - 1).toString()
            )

        spLeaveYear.adapter =
            ArrayAdapter(
                this,
                android.R.layout.simple_spinner_dropdown_item,
                years
            )

        spLeaveYear.onItemSelectedListener =
            object : AdapterView.OnItemSelectedListener {

                override fun onItemSelected(
                    parent: AdapterView<*>?,
                    view: android.view.View?,
                    position: Int,
                    id: Long
                ) {
                    applyYearFilter()
                }

                override fun onNothingSelected(
                    parent: AdapterView<*>?
                ) {
                }
            }
    }

    private fun loadApprovedLeaves() {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                allApprovedLeaves.clear()

                for (child in snapshot.children) {
                    val request =
                        child.getValue(
                            LeaveRequest::class.java
                        )

                    if (
                        request != null &&
                        request.status == "ODOBREN"
                    ) {
                        allApprovedLeaves.add(request)
                    }
                }

                allApprovedLeaves.sortByDescending {
                    it.createdAt
                }

                applyYearFilter()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greška pri učitavanju odmora",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun applyYearFilter() {

        if (!::spLeaveYear.isInitialized) {
            return
        }

        val selectedYear =
            spLeaveYear.selectedItem?.toString() ?: ""

        val month =
            etLeaveMonth.text.toString().trim()

        val filtered =
            allApprovedLeaves.filter { leave ->

                val yearMatch =
                    leave.dateFrom.contains(selectedYear) ||
                            leave.dateTo.contains(selectedYear)

                val monthMatch =
                    month.isEmpty()
                            ||
                            leave.dateFrom.substring(3, 5) == month.padStart(2, '0')
                            ||
                            leave.dateTo.substring(3, 5) == month.padStart(2, '0')

                yearMatch && monthMatch
            }

        adapter.updateData(filtered)
    }

    override fun onResume() {
        super.onResume()

        if (::adapter.isInitialized) {
            loadApprovedLeaves()
        }
    }
}