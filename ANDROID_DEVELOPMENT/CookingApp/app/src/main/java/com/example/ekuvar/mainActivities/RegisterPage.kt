package com.example.ekuvar.mainActivities

import android.content.Intent

import android.widget.*
import com.google.firebase.auth.FirebaseAuth
import android.os.Bundle
import android.util.Log
import androidx.appcompat.app.AppCompatActivity
import com.example.ekuvar.R
import com.google.android.material.textfield.TextInputLayout
import com.google.firebase.database.FirebaseDatabase
import com.google.firebase.firestore.FirebaseFirestore


class RegisterPage : AppCompatActivity() {

    private lateinit var imeR: TextInputLayout
    private lateinit var prezimeR: TextInputLayout
    private lateinit var emailR: TextInputLayout
    private lateinit var usernameR: TextInputLayout
    private lateinit var passwordR: TextInputLayout
    private lateinit var confirmPasswordR: TextInputLayout
    private lateinit var dugmeR: Button
    private lateinit var firestore: FirebaseFirestore

    val specijalniKarakteri = "[!@#\$%^&*()_+=|<>?{}\\[\\]~-]".toRegex()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_register_page)

        firestore = FirebaseFirestore.getInstance()
        imeR = findViewById(R.id.regIme)
        prezimeR = findViewById(R.id.regPrezime)
        emailR = findViewById(R.id.regEmail)
        usernameR = findViewById(R.id.regUsername)
        passwordR = findViewById(R.id.regPassword)
        confirmPasswordR = findViewById(R.id.regPasswordConfirm)
        dugmeR = findViewById(R.id.regButton)

        dugmeR.setOnClickListener {
            registracija()
        }
    }

    private fun registracija() {

        val ime = imeR.editText?.text.toString()
        val prezime = prezimeR.editText?.text.toString()
        val email = emailR.editText?.text.toString()
        val username = usernameR.editText?.text.toString()
        val password = passwordR.editText?.text.toString()
        val passwordConfirm = confirmPasswordR.editText?.text.toString()


        if (ime.isEmpty()) {
            Toast.makeText(this, "Polje ime je prazno!", Toast.LENGTH_LONG).show()
            return
        } else if (ime.any { it.isDigit() }) {
            Toast.makeText(this, "Ime ne sme sadrzati broj!", Toast.LENGTH_LONG).show()
            return
        } else if (specijalniKarakteri.containsMatchIn(ime)) {
            Toast.makeText(this, "Ime ne sme sadrzati specijalne znakove!", Toast.LENGTH_LONG)
                .show()
            return
        } else if (ime.length > 32) {
            Toast.makeText(this, "Ime je predugacko", Toast.LENGTH_LONG).show()
            return
        }


        if (prezime.isEmpty()) {
            Toast.makeText(this, "Polje prezime je prazno!", Toast.LENGTH_LONG).show()
            return
        } else if (prezime.any { it.isDigit() }) {
            Toast.makeText(this, "Prezime ne sme sadrzati broj!", Toast.LENGTH_LONG).show()
            return
        } else if (specijalniKarakteri.containsMatchIn(prezime)) {
            Toast.makeText(this, "Prezime ne sme sadrzati specijalne znakove!", Toast.LENGTH_LONG)
                .show()
            return
        } else if (prezime.length > 32) {
            Toast.makeText(this, "Prezme je predugacko", Toast.LENGTH_LONG).show()
            return
        }


        if (email.isEmpty()) {
            Toast.makeText(this, "E-mail polje je prazno!", Toast.LENGTH_LONG).show()
            return
        }


        if (username.isEmpty()) {
            Toast.makeText(this, "Username polje je prazno!", Toast.LENGTH_LONG).show()
            return
        } else if (specijalniKarakteri.containsMatchIn(username)) {
            Toast.makeText(this, "Username ne sme sadrzati specijalne znakove!", Toast.LENGTH_LONG)
                .show()
            return
        }


        if (password.isEmpty()) {
            Toast.makeText(this, "Password polje je prazno!", Toast.LENGTH_LONG).show()
            return
        } else if (!specijalniKarakteri.containsMatchIn(password)) {
            Toast.makeText(this, "Password mora sadrzati bar jedan specijalni znak (npr. *)!", Toast.LENGTH_LONG).show()
            return
        } else if (!(password.any { it.isDigit() })) {
            Toast.makeText(this, "Password mora sadržati bar jedan broj!", Toast.LENGTH_LONG).show()
            return
        }


        if (passwordConfirm.isEmpty()) {
            Toast.makeText(this, "Potvrda passworda je prazna!", Toast.LENGTH_LONG).show()
            return
        }
        if (password != passwordConfirm) {
            Toast.makeText(this, "Passwordi se ne poklapaju!", Toast.LENGTH_LONG).show()
            return
        }

        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val korisniciRef = database.getReference("Korisnici")


        korisniciRef.get().addOnSuccessListener { snapshot ->
            val maxId = snapshot.children.mapNotNull { it.key?.removePrefix("uid")?.toIntOrNull() }.maxOrNull() ?: 0
            val userID = "uid${maxId + 1}"

            val korisnik = mapOf(
                "ime" to ime,
                "prezime" to prezime,
                "email" to email,
                "username" to username,
                "password" to password,
                "pic" to "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"
            )

            korisniciRef.child(userID).setValue(korisnik).addOnCompleteListener { saveTask ->
                if (saveTask.isSuccessful) {
                    Toast.makeText(this, "Korisnik uspesno dodat!", Toast.LENGTH_LONG).show()
                    startActivity(Intent(this, LoginPage::class.java))
                    finish()
                } else {
                    Toast.makeText(this, "Greska pri cuvanju korisnckih podataka: ${saveTask.exception?.message}", Toast.LENGTH_LONG).show()
                }
            }
        }.addOnFailureListener { exception ->
            Toast.makeText(this, "Greska pri citanju baze: ${exception.message}", Toast.LENGTH_LONG).show()
        }
    }
}