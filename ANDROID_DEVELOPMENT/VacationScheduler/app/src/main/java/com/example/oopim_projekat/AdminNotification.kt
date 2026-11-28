package com.example.oopim_projekat

data class AdminNotification(
    var notificationId: String = "",
    var title: String = "",
    var message: String = "",
    var username: String = "",
    var requestId: String = "",
    var status: String = "NOVO",
    var createdAt: Long = 0L
)