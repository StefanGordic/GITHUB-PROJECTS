package com.example.oopim_projekat

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase
import java.util.regex.Pattern

class RegisterActivity : AppCompatActivity() {

    private lateinit var etRegisterUsername: EditText
    private lateinit var etFirstName: EditText
    private lateinit var etLastName: EditText
    private lateinit var etRegisterEmail: EditText
    private lateinit var etRegisterPassword: EditText
    private lateinit var btnRegister: Button
    private lateinit var btnGoToLogin: Button

    private val database = FirebaseDatabase.getInstance().reference

    private val passwordPattern = Pattern.compile("^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>/?]).{8,32}$")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_register)

        etRegisterUsername = findViewById(R.id.etRegisterUsername)
        etFirstName = findViewById(R.id.etFirstName)
        etLastName = findViewById(R.id.etLastName)
        etRegisterEmail = findViewById(R.id.etRegisterEmail)
        etRegisterPassword = findViewById(R.id.etRegisterPassword)
        btnRegister = findViewById(R.id.btnRegister)
        btnGoToLogin = findViewById(R.id.btnGoToLogin)

        btnRegister.setOnClickListener {
            registerUser()
        }

        btnGoToLogin.setOnClickListener {
            startActivity(Intent(this, LoginActivity::class.java))
            finish()
        }
    }

    private fun registerUser() {
        val username = etRegisterUsername.text.toString().trim()
        val firstName = etFirstName.text.toString().trim()
        val lastName = etLastName.text.toString().trim()
        val email = etRegisterEmail.text.toString().trim()
        val password = etRegisterPassword.text.toString().trim()

        if (username.isEmpty()) {
            etRegisterUsername.error = "Unesite korisnicko ime"
            etRegisterUsername.requestFocus()
            return
        }
        if (firstName.isEmpty()) {
            etFirstName.error = "Unesite ime"
            etFirstName.requestFocus()
            return
        }
        if (lastName.isEmpty()) {
            etLastName.error = "Unesite prezime"
            etLastName.requestFocus()
            return
        }
        if (email.isEmpty()) {
            etRegisterEmail.error = "Unesite email"
            etRegisterEmail.requestFocus()
            return
        }
        if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
            etRegisterEmail.error = "Neispravan email format"
            etRegisterEmail.requestFocus()
            return
        }
        if (password.isEmpty()) {
            etRegisterPassword.error = "Unesite lozinku"
            etRegisterPassword.requestFocus()
            return
        }

        if (!passwordPattern.matcher(password).matches()) {
            etRegisterPassword.error = "Lozinka mora imati 8-32 karaktera, bar jedno veliko slovo i jedan specijalni znak"
            etRegisterPassword.requestFocus()
            return
        }

        btnRegister.isEnabled = false
        btnRegister.text = "Registracija..."

        database.child("users")
            .child(username)
            .get()
            .addOnSuccessListener { snapshot ->

                if (snapshot.exists()) {
                    etRegisterUsername.error = "Korisnicko ime vec postoji"
                    etRegisterUsername.requestFocus()
                    btnRegister.isEnabled = true
                    btnRegister.text = "Registruj se"
                    return@addOnSuccessListener
                }

                val user = User(
                    username = username,
                    firstName = firstName,
                    lastName = lastName,
                    email = email,
                    password = password,
                    imageUrl = "https://static.thenounproject.com/png/4154905-200.png",
                    role = "employee",
                    tag = "IT",
                    vacationDays = 20
                )

                database.child("users")
                    .child(username)
                    .setValue(user)
                    .addOnSuccessListener {
                        Toast.makeText(
                            this,
                            "Uspesno ste se registrovali!",
                            Toast.LENGTH_LONG
                        ).show()
                        startActivity(Intent(this, LoginActivity::class.java))
                        finish()
                    }
                    .addOnFailureListener {
                        Toast.makeText(
                            this,
                            "Greška pri registraciji",
                            Toast.LENGTH_LONG
                        ).show()
                        btnRegister.isEnabled = true
                        btnRegister.text = "Registruj se"
                    }
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri povezivanju sa bazom",
                    Toast.LENGTH_LONG
                ).show()
                btnRegister.isEnabled = true
                btnRegister.text = "Registruj se"
            }
    }
}