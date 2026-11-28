package com.example.oopim_projekat

data class User(
    var username: String = "",
    var firstName: String = "",
    var lastName: String = "",
    var email: String = "",
    var password: String = "",
    var imageUrl: String = "",
    var role: String = "employee",
    var tag: String = "IT",
    var vacationDays: Int = 20
)