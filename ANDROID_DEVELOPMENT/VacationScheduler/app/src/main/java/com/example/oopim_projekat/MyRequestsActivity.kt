package com.example.oopim_projekat

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase

class MyRequestsActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences
    private lateinit var rvRequests: RecyclerView
    private lateinit var etDateFilter: EditText
    private lateinit var spStatusFilter: Spinner
    private lateinit var btnBack: Button
    private lateinit var adapter: MyRequestsAdapter

    private val requests = mutableListOf<LeaveRequest>()
    private val filteredRequests = mutableListOf<LeaveRequest>()
    private val database = FirebaseDatabase.getInstance().reference

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_my_requests)

        prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)

        HeaderHelper.loadHeader(this)

        rvRequests = findViewById(R.id.rvMyRequests)
        etDateFilter = findViewById(R.id.etRequestFilterDate)
        spStatusFilter = findViewById(R.id.spRequestFilterStatus)
        btnBack = findViewById(R.id.btnBackRequests)

        adapter = MyRequestsAdapter(filteredRequests) { request ->
            val intent = Intent(this, UserRequestDetailsActivity::class.java)
            intent.putExtra("requestId", request.requestId)
            startActivity(intent)
        }

        rvRequests.layoutManager = LinearLayoutManager(this)
        rvRequests.adapter = adapter

        setupSpinner()
        loadRequests()

        btnBack.setOnClickListener { finish() }

        etDateFilter.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                applyFilters()
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        spStatusFilter.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: android.view.View?, position: Int, id: Long) {
                applyFilters()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
    }

    private fun setupSpinner() {
        val statuses = listOf("Svi", "NA_CEKANJU", "ODOBREN", "ODBIJEN")
        spStatusFilter.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, statuses)
    }

    private fun loadRequests() {
        val username = prefs.getString("username", null) ?: return
        database.child("leaveRequests").get().addOnSuccessListener { snapshot ->
            requests.clear()
            snapshot.children.forEach {
                val request = it.getValue(LeaveRequest::class.java)
                if (request != null) {
                    request.requestId = it.key ?: ""
                    if (request.username == username) {
                        requests.add(request)
                    }
                }
            }
            applyFilters()
        }
    }

    private fun applyFilters() {
        val dateFilter = etDateFilter.text.toString().trim().lowercase()
        val statusFilter = spStatusFilter.selectedItem.toString()
        filteredRequests.clear()
        filteredRequests.addAll(
            requests.filter { request ->
                val statusMatch = statusFilter == "Svi" || request.status == statusFilter
                val dateMatch = dateFilter.isEmpty() ||
                        request.dateFrom.lowercase().contains(dateFilter) ||
                        request.dateTo.lowercase().contains(dateFilter)
                statusMatch && dateMatch
            }
        )
        adapter.notifyDataSetChanged()
    }

    override fun onResume() {
        super.onResume()
        HeaderHelper.loadHeader(this)
        if (::adapter.isInitialized) {
            loadRequests()
        }
    }
}