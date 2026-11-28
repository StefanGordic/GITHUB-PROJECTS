package com.example.ekuvar.TestingClasses

class LoginClassForTesting {

    fun loginForTesting(username: String, password: String): String {
        val correctUsername = "admin"
        val correctPassword = "password123$"
        var result = ""

        if(username.isEmpty()){
            result = "Username polje je prazno"
        }else if(password.isEmpty()){
            result = "Password polje je prazno"
        }
        else if (username != correctUsername){
            result = "Pogresan username"
        }else if (password != correctPassword){
            result = "Pogresan password"
        }

        return result
    }
}