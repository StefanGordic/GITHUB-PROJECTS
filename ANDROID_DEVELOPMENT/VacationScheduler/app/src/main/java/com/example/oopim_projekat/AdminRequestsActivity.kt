package com.example.oopim_projekat

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.widget.ArrayAdapter
import android.widget.Spinner
import android.widget.EditText
import android.widget.AdapterView
import android.widget.Button
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase

class AdminRequestsActivity : AppCompatActivity() {

    private lateinit var rvRequests: RecyclerView
    private lateinit var etDate: EditText
    private lateinit var spStatus: Spinner

    private lateinit var adapter: AdminRequestsAdapter

    private val requests = mutableListOf<LeaveRequest>()
    private val filteredRequests = mutableListOf<LeaveRequest>()

    private val database =
        FirebaseDatabase.getInstance().reference

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(
            R.layout.activity_all_requests
        )

        HeaderHelper.loadHeader(this)

        rvRequests = findViewById(R.id.rvAllRequests)
        etDate = findViewById(R.id.etAllRequestsDate)
        spStatus = findViewById(R.id.spAllRequestsStatus)
        adapter =
            AdminRequestsAdapter(
                filteredRequests
            ) { request ->

                val intent =
                    Intent(
                        this,
                        AdminRequestDetailsActivity::class.java
                    )

                intent.putExtra(
                    "requestId",
                    request.requestId
                )

                startActivity(intent)
            }

        rvRequests.layoutManager = LinearLayoutManager(this)

        rvRequests.adapter = adapter

        findViewById<Button>(R.id.btnBackRequests).setOnClickListener {
            finish()
        }

        setupSpinner()
        setupSearch()
        loadRequests()
    }

    private fun setupSpinner() {

        val statuses = listOf(
            "Svi",
            "NA_CEKANJU",
            "ODOBREN",
            "ODBIJEN"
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

    private fun setupSearch() {

        etDate.addTextChangedListener(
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
                    applyFilters()
                }

                override fun afterTextChanged(
                    s: Editable?
                ) {
                }
            }
        )
    }

    private fun loadRequests() {

        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                requests.clear()

                snapshot.children.forEach {

                    val request =
                        it.getValue(
                            LeaveRequest::class.java
                        )

                    if (request != null) {
                        requests.add(request)
                    }
                }

                requests.sortByDescending { it.createdAt }

                applyFilters()
            }
    }

    private fun applyFilters() {

        val searchDate =
            etDate.text.toString()
                .trim()
                .lowercase()

        val selectedStatus =
            spStatus.selectedItem.toString()

        filteredRequests.clear()

        filteredRequests.addAll(

            requests.filter { request ->

                val dateMatch =

                    searchDate.isEmpty()
                            ||
                            request.dateFrom.lowercase()
                                .contains(searchDate)
                            ||
                            request.dateTo.lowercase()
                                .contains(searchDate)

                val statusMatch =

                    selectedStatus == "Svi"
                            ||
                            request.status ==
                            selectedStatus

                dateMatch &&
                        statusMatch
            }
        )

        adapter.notifyDataSetChanged()
    }

    override fun onResume() {
        super.onResume()
        loadRequests()
    }
}