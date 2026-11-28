package com.example.oopim_projekat

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.google.firebase.database.FirebaseDatabase
import android.widget.ImageButton

class AdminHomeActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences

    private val database =
        FirebaseDatabase.getInstance().reference

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_admin_home)

        prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)

        HeaderHelper.loadHeader(this)

        VacationNotificationHelper
            .createDueVacationNotificationsForAllUsers()

        findViewById<ImageButton>(R.id.btnSettings)
            .setOnClickListener {

                val loggedUsername =
                    prefs.getString("username", "") ?: ""

                if (loggedUsername.isEmpty()) {
                    Toast.makeText(
                        this,
                        "Korisnik nije prijavljen",
                        Toast.LENGTH_SHORT
                    ).show()

                    return@setOnClickListener
                }

                val intent =
                    Intent(
                        this,
                        AdminEditUserActivity::class.java
                    )

                intent.putExtra(
                    "username",
                    loggedUsername
                )

                startActivity(intent)
            }

        validateAdmin()

        findViewById<Button>(R.id.btnAdminUsers)
            .setOnClickListener {
                startActivity(
                    Intent(
                        this,
                        AdminUsersActivity::class.java
                    )
                )
            }

        findViewById<Button>(R.id.btnAdminRequests)
            .setOnClickListener {
                startActivity(
                    Intent(
                        this,
                        AdminRequestsActivity::class.java
                    )
                )
            }

        findViewById<Button>(R.id.btnAdminPositions)
            .setOnClickListener {
                startActivity(
                    Intent(
                        this,
                        AdminPositionsActivity::class.java
                    )
                )
            }

        findViewById<Button>(R.id.btnAdminLeaves)
            .setOnClickListener {
                startActivity(
                    Intent(
                        this,
                        AdminLeavesActivity::class.java
                    )
                )
            }

        findViewById<Button>(R.id.btnAdminChat)
            .setOnClickListener {
                startActivity(
                    Intent(
                        this,
                        ChatActivity::class.java
                    )
                )
            }

        findViewById<Button>(R.id.btnAdminLogout).setOnClickListener {
            prefs.edit().clear().apply()
            startActivity(Intent(this, LoginActivity::class.java))
            finishAffinity()
        }
    }

    private fun validateAdmin() {

        val username =
            prefs.getString("username", null)
                ?: run {
                    Toast.makeText(
                        this,
                        "Korisnik nije prijavljen",
                        Toast.LENGTH_SHORT
                    ).show()

                    startActivity(
                        Intent(
                            this,
                            LoginActivity::class.java
                        )
                    )

                    finish()
                    return
                }

        database.child("users")
            .child(username)
            .get()
            .addOnSuccessListener { snapshot ->

                val user = snapshot.getValue(User::class.java)

                if (user == null) {
                    Toast.makeText(
                        this,
                        "Korisnik nije pronađen",
                        Toast.LENGTH_SHORT
                    ).show()

                    finish()
                    return@addOnSuccessListener
                }

                if (user.role != "admin") {

                    Toast.makeText(
                        this,
                        "Nemate pristup admin panelu",
                        Toast.LENGTH_SHORT
                    ).show()

                    finish()
                }
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri proveri admin naloga",
                    Toast.LENGTH_SHORT
                ).show()

                finish()
            }
    }
}