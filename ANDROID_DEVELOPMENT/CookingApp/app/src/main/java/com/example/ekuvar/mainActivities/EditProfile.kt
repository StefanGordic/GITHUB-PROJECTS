package com.example.ekuvar.mainActivities

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.example.ekuvar.R
import com.google.android.material.textfield.TextInputLayout
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.database.DatabaseReference
import com.google.firebase.database.FirebaseDatabase
import com.squareup.picasso.Picasso

class EditProfile : AppCompatActivity() {

    private lateinit var dugmeBack: Button
    private lateinit var dugmeSave: Button

    private lateinit var imeP: TextInputLayout
    private lateinit var prezimeP: TextInputLayout
    private lateinit var emailP: TextInputLayout
    private lateinit var usernameP: TextView

    private lateinit var passwordP: TextInputLayout
    private lateinit var passwordNovi: TextInputLayout
    private lateinit var passwordConfirm: TextInputLayout

    private lateinit var picP: ImageView
    private lateinit var urlP: TextInputLayout

    private lateinit var sharedPreferences: SharedPreferences

    private lateinit var firebaseDatabase: FirebaseDatabase

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_edit_profile)

        firebaseDatabase = FirebaseDatabase.getInstance()

        usernameP = findViewById(R.id.editUsername)
        imeP = findViewById(R.id.editIme)
        prezimeP = findViewById(R.id.editPrezime)
        emailP = findViewById(R.id.editEmail)
        picP = findViewById(R.id.editPic)
        urlP = findViewById(R.id.editImageUrl)

        val imeT= imeP.editText
        val prezimeT = prezimeP.editText
        val emailT = emailP.editText
        val urlT = urlP.editText

        dugmeBack = findViewById<Button>(R.id.editBack)
        dugmeSave = findViewById<Button>(R.id.editSave)

        sharedPreferences = getSharedPreferences("UserSession", MODE_PRIVATE)
        val currentUserID = sharedPreferences.getString("currentUserID", null)

        if (currentUserID == null) {
            sharedPreferences.edit().clear().apply()
            val intent = Intent(this, IntroActivity::class.java)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            startActivity(intent)
            finish()
            return
        }

        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val sviKorisnici = database.getReference("Korisnici").child(currentUserID)

        sviKorisnici.get().addOnSuccessListener {

            val ime = it.child("ime").getValue(String::class.java)
            val prezime = it.child("prezime").getValue(String::class.java)
            val email = it.child("email").getValue(String::class.java)
            val username = it.child("username").getValue(String::class.java)
            val pic = it.child("pic").getValue(String::class.java)

            Picasso
                .get()
                .load("$pic")
                .into(picP);


            imeT?.setText(ime)
            prezimeT?.setText(prezime)
            emailT?.setText(email)
            usernameP.text = username
            urlT?.setText(pic)

        }

        dugmeSave.setOnClickListener {
            passwordP = findViewById(R.id.editPassword)
            passwordNovi = findViewById(R.id.novaLozinka)
            passwordConfirm = findViewById(R.id.novaLozinkaConfirm)

            val passStari = passwordP.editText?.text?.toString() ?: ""
            val passNovi = passwordNovi.editText?.text?.toString() ?: ""
            val passConfirm = passwordConfirm.editText?.text?.toString() ?: ""

            checkPass(sviKorisnici, passStari, passNovi, passConfirm)
        }

        dugmeBack.setOnClickListener {
            val intent = Intent(this, ProfilActivity::class.java)
            startActivity(intent)
        }
    }

    private fun checkPass(sviKorisnici : DatabaseReference, passStari:String, passNovi :String, passConfirm: String){

        sviKorisnici.get().addOnSuccessListener {
            val password = it.child("password").getValue(String::class.java)

            if(passStari == password)
            {
                if(passNovi.isEmpty() && passConfirm.isEmpty())
                {
                    saveExceptPassword(sviKorisnici,passStari)
                }
                else if(passNovi == passConfirm)
                {
                    saveEditedProfile(sviKorisnici)
                }
                else
                {
                    Toast.makeText(this, "Nove lozinke se ne podudaraju", Toast.LENGTH_LONG).show()
                }

            }
            else
            {
                Toast.makeText(this, "Lozinka nije tacna!", Toast.LENGTH_LONG).show()
            }

        }
    }

    private fun saveEditedProfile(korisnici: DatabaseReference) {

        val novoIme = imeP.editText?.text.toString().trim()
        val novoPrezime = prezimeP.editText?.text.toString().trim()
        val noviEmail = emailP.editText?.text.toString().trim()
        val noviPic = urlP.editText?.text.toString().trim()
        val noviPass = passwordNovi.editText?.text.toString().trim()

        if (novoIme.isEmpty() || novoPrezime.isEmpty() || noviEmail.isEmpty() || noviPic.isEmpty()) {
            Toast.makeText(this, "Sva polja moraju biti popunjena!", Toast.LENGTH_LONG).show()
            return
        }

        val updates = mapOf(
            "ime" to novoIme,
            "prezime" to novoPrezime,
            "email" to noviEmail,
            "password" to noviPass,
            "pic" to noviPic
        )

        korisnici.updateChildren(updates).addOnCompleteListener { task ->
            if (task.isSuccessful) {
                Toast.makeText(this, "Profil je uspešno azuriran!", Toast.LENGTH_LONG).show()
            } else {
                Toast.makeText(this, "Greska pri azuriranju: ${task.exception?.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun saveExceptPassword(korisnici: DatabaseReference,passStari: String) {

        val novoIme = imeP.editText?.text.toString().trim()
        val novoPrezime = prezimeP.editText?.text.toString().trim()
        val noviEmail = emailP.editText?.text.toString().trim()
        val noviPic = urlP.editText?.text.toString().trim()

        if (novoIme.isEmpty() || novoPrezime.isEmpty() || noviEmail.isEmpty() || noviPic.isEmpty()) {
            Toast.makeText(this, "Sva polja moraju biti popunjena!", Toast.LENGTH_LONG).show()
            return
        }

        val updates = mapOf(
            "ime" to novoIme,
            "prezime" to novoPrezime,
            "email" to noviEmail,
            "password" to passStari,
            "pic" to noviPic
        )

        korisnici.updateChildren(updates).addOnCompleteListener { task ->
            if (task.isSuccessful) {
                Toast.makeText(this, "Profil je uspesno azuriran!", Toast.LENGTH_LONG).show()
            } else {
                Toast.makeText(this, "Greška pri azuriranju: ${task.exception?.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

}

