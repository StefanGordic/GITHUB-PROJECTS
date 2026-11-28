package com.example.oopim_projekat

data class LeaveRequest(
    var requestId: String = "",
    var username: String = "",
    var firstName: String = "",
    var lastName: String = "",
    var tag: String = "",
    var type: String = "",
    var dateFrom: String = "",
    var dateTo: String = "",
    var reason: String = "",
    var status: String = "NA_CEKANJU",
    var daysCount: Int = 0,
    var createdAt: Long = 0L,
    var adminComment: String = "",
    var reviewedAt: Long = 0L
)