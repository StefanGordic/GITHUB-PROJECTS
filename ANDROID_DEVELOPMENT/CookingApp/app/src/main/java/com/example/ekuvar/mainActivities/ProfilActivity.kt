package com.example.ekuvar.mainActivities

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.example.ekuvar.R
import com.google.firebase.database.FirebaseDatabase
import com.squareup.picasso.Picasso

class ProfilActivity : AppCompatActivity() {

        private lateinit var profileLogoutBtn: Button
        private lateinit var profileMenu: Button
        private lateinit var editProfile: Button

        private lateinit var imeP: TextView
        private lateinit var prezimeP: TextView
        private lateinit var emailP: TextView
        private lateinit var usernameP: TextView
        private lateinit var passwordP: TextView
        private lateinit var picP: ImageView
        private lateinit var firebaseDatabase: FirebaseDatabase

        private lateinit var sharedPreferences: SharedPreferences

        public override fun onCreate(savedInstanceState: Bundle?) {
            super.onCreate(savedInstanceState)
            setContentView(R.layout.activity_profil)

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

            firebaseDatabase = FirebaseDatabase.getInstance()

            usernameP = findViewById(R.id.profileUsername)
            imeP = findViewById(R.id.profileIme)
            prezimeP = findViewById(R.id.profilePrezime)
            emailP = findViewById(R.id.profileEmail)
            passwordP = findViewById(R.id.profilePassword)
            picP = findViewById(R.id.profilePic)

            val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
            val korisnikRef = database.getReference("Korisnici").child(currentUserID)

            korisnikRef.get().addOnSuccessListener { snapshot ->
                val ime = snapshot.child("ime").getValue(String::class.java)
                val prezime = snapshot.child("prezime").getValue(String::class.java)
                val email = snapshot.child("email").getValue(String::class.java)
                val username = snapshot.child("username").getValue(String::class.java)
                val password = snapshot.child("password").getValue(String::class.java)
                val pic = snapshot.child("pic").getValue(String::class.java)

                imeP.text = ime
                prezimeP.text = prezime
                emailP.text = email
                usernameP.text = username
                passwordP.text = password

                if (!pic.isNullOrEmpty()) {
                    Picasso.get().load(pic).into(picP)
                }
            }

            profileMenu = findViewById(R.id.menuProfile)

            profileMenu.setOnClickListener {
                val intent = Intent(this, MainActivity::class.java)
                startActivity(intent)
            }

            editProfile = findViewById(R.id.editProfile)

            editProfile.setOnClickListener {
                val intent = Intent(this, EditProfile::class.java)
                startActivity(intent)
            }

            profileLogoutBtn = findViewById(R.id.logoutProfile)

            profileLogoutBtn.setOnClickListener {
                logOut()
            }
        }

        private fun logOut() {

            sharedPreferences.edit().clear().apply()
            Toast.makeText(this, "Uspesno ste se odjavili.", Toast.LENGTH_SHORT).show()
            val intent = Intent(this, IntroActivity::class.java)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            startActivity(intent)
            finish()

        }
    }