package com.example.ekuvar.mainActivities

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.example.ekuvar.R
import com.google.android.material.textfield.TextInputLayout
import com.google.firebase.database.FirebaseDatabase

class LoginPage : AppCompatActivity() {

    lateinit var loginEmailR: TextInputLayout
    lateinit var loginPasswordR: TextInputLayout
    lateinit var loginButton:Button
    lateinit var firebaseDatabase: FirebaseDatabase
    lateinit var sharedPreferences: SharedPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_login_page)

        loginEmailR = findViewById(R.id.loginEmail)
        loginPasswordR = findViewById(R.id.loginPassword)
        loginButton = findViewById(R.id.button_login)

        firebaseDatabase = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        sharedPreferences = getSharedPreferences("UserSession", MODE_PRIVATE)


        loginButton.setOnClickListener{
            login()
        }
    }

    private fun showToast(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
    }



    private fun login()  {

        val email = loginEmailR.editText?.text.toString()
        val password = loginPasswordR.editText?.text.toString()

        if (email.isEmpty()) {
            showToast("E-mail polje je prazno!")
            return
        }

        if (password.isEmpty()) {
            showToast("Password polje je prazno!")
            return
        }

        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val korisniciRef = database.getReference("Korisnici")
            korisniciRef.get().addOnSuccessListener { snapshot ->
                var found = false

                for (korisnikSnapshot in snapshot.children) {
                    val dbEmail = korisnikSnapshot.child("email").getValue(String::class.java)
                    val dbPassword = korisnikSnapshot.child("password").getValue(String::class.java)

                    if (dbEmail == email && dbPassword == password) {
                        found = true
                        val userID = korisnikSnapshot.key
                        val ime = korisnikSnapshot.child("ime").getValue(String::class.java) ?: ""
                        val prezime = korisnikSnapshot.child("prezime").getValue(String::class.java) ?: ""
                        val username = korisnikSnapshot.child("username").getValue(String::class.java) ?: ""

                        val sharedPreferences = getSharedPreferences("UserSession", MODE_PRIVATE)
                        val editor = sharedPreferences.edit()
                        editor.putString("currentUserID", userID)
                        editor.putString("username", username)
                        editor.apply()

                        showToast("Dobrodosao, $ime $prezime!")

                        val intent = Intent(this, MainActivity::class.java)
                        startActivity(intent)
                        finish()
                        break
                    }
                }

                if (!found) {
                    showToast("Pogresno korisnicko ime ili sifra!")
                }
            }.addOnFailureListener { exception ->
                showToast("Greska pri povezivanju sa bazom: ${exception.message}")
            }
        }

}