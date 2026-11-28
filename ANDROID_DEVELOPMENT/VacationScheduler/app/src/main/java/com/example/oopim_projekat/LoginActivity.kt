package com.example.oopim_projekat

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase

class LoginActivity : AppCompatActivity() {

    private lateinit var etLoginUsername: EditText
    private lateinit var etLoginPassword: EditText
    private lateinit var btnLogin: Button
    private lateinit var tvRegisterLink: TextView

    private val database = FirebaseDatabase.getInstance().reference

    private lateinit var prefs: SharedPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_login)

        etLoginUsername = findViewById(R.id.etLoginUsername)
        etLoginPassword = findViewById(R.id.etLoginPassword)
        btnLogin = findViewById(R.id.btnLogin)
        tvRegisterLink = findViewById(R.id.tvRegisterLink)

        btnLogin.setOnClickListener {
            loginUser()
        }

        tvRegisterLink.setOnClickListener {
            startActivity(Intent(this, RegisterActivity::class.java))
        }
    }

    private fun loginUser() {
        val username = etLoginUsername.text.toString().trim()
        val password = etLoginPassword.text.toString().trim()

        if (username.isEmpty()) {
            etLoginUsername.error = "Unesite korisnicko ime"
            etLoginUsername.requestFocus()
            return
        }

        if (password.isEmpty()) {
            etLoginPassword.error = "Unesite lozinku"
            etLoginPassword.requestFocus()
            return
        }

        btnLogin.isEnabled = false
        btnLogin.text = "Prijava..."

        database.child("users")
            .child(username)
            .get()
            .addOnSuccessListener { snapshot ->

                if (!snapshot.exists()) {
                    Toast.makeText(
                        this,
                        "Korisnik ne postoji",
                        Toast.LENGTH_SHORT
                    ).show()
                    btnLogin.isEnabled = true
                    btnLogin.text = "Prijavi se"
                    return@addOnSuccessListener
                }

                val user = snapshot.getValue(User::class.java)

                if (user?.password == password) {

                    val prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)

                    prefs.edit()
                        .putString("username", user.username)
                        .apply()

                    VacationNotificationHelper
                        .createDueVacationNotificationsForUser(
                            this,
                            user.username
                        )

                    Toast.makeText(
                        this,
                        "Uspesno ste prijavljeni",
                        Toast.LENGTH_SHORT
                    ).show()
                    if (user.role == "admin") {

                        startActivity(
                            Intent(
                                this,
                                AdminHomeActivity::class.java
                            )
                        )

                    } else {

                        startActivity(
                            Intent(
                                this,
                                MainActivity::class.java
                            )
                        )
                    }

                    finish()

                } else {
                    etLoginPassword.error = "Pogresna lozinka"
                    etLoginPassword.requestFocus()
                    btnLogin.isEnabled = true
                    btnLogin.text = "Prijavi se"
                }
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri povezivanju sa bazom",
                    Toast.LENGTH_SHORT
                ).show()
                btnLogin.isEnabled = true
                btnLogin.text = "Prijavi se"
            }


    }
}