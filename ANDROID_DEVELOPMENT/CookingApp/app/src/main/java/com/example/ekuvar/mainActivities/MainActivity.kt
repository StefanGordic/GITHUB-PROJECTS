package com.example.ekuvar.mainActivities

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.example.ekuvar.R

class MainActivity : AppCompatActivity() {

    private lateinit var kreirajButton : Button
    private lateinit var mojiReceptiButton : Button
    private lateinit var pretraziRecepteButton: Button
    private lateinit var poslednjeKreiranReceptButton: Button
    private lateinit var profilBtn : Button
    private lateinit var logoutButton: Button
    private lateinit var sharedPreferences: SharedPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        profilBtn = findViewById<Button>(R.id.profilButton)

        profilBtn.setOnClickListener {
        val intent = Intent(this, ProfilActivity::class.java)
        startActivity(intent)
        }

        kreirajButton = findViewById<Button>(R.id.buttonKreirajRecepte)
        kreirajButton.setOnClickListener{
        val intent = Intent(this, KreirajReceptActivity::class.java)
        startActivity(intent)
        }

        logoutButton = findViewById(R.id.buttonLogOut)

        logoutButton.setOnClickListener{
            logOut()
        }

        mojiReceptiButton = findViewById<Button>(R.id.buttonMojiRecepti)
        mojiReceptiButton.setOnClickListener{
            val intent = Intent(this, ListItemsActivity::class.java)
            startActivity(intent)
        }

        pretraziRecepteButton= findViewById(R.id.buttonPretraziRecepte)
        pretraziRecepteButton.setOnClickListener{
            val intent = Intent(this, SviRecepti::class.java)
            startActivity(intent)
        }

        poslednjeKreiranReceptButton= findViewById(R.id.poslednjeDodatRecept)
        poslednjeKreiranReceptButton.setOnClickListener{
            val intent = Intent(this, PoslednjeKreiranReceptActivity::class.java)
            startActivity(intent)
        }

    }

        override fun onStart() {
            super.onStart()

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
