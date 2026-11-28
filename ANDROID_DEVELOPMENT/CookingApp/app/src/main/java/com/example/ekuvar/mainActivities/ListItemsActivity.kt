package com.example.ekuvar.mainActivities

import CardAdapter
import CardItem
import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.ImageView
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.example.ekuvar.helper_classes.ReceptAdapter
import com.example.ekuvar.helper_classes.ReceptItem
import com.google.firebase.database.FirebaseDatabase

class ListItemsActivity : AppCompatActivity() {

    private lateinit var sharedPreferences: SharedPreferences

    private lateinit var adapter: ReceptAdapter
    private val items = mutableListOf<ReceptItem>()

    private lateinit var returnBtn : ImageView
    private lateinit var profilBtn : ImageView
    private lateinit var addBtn : ImageView
    private lateinit var logoutBtn : ImageView
    private lateinit var menuBtn : ImageView

    private lateinit var recyclerView: RecyclerView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_list_items)

        returnBtn = findViewById(R.id.backBtn)
        returnBtn.setOnClickListener {
            val intent = Intent(this, MainActivity::class.java)
            startActivity(intent)
        }

        profilBtn = findViewById(R.id.buttonprofil)
        profilBtn.setOnClickListener {
            val intent = Intent(this, ProfilActivity::class.java)
            startActivity(intent)
        }

        addBtn = findViewById(R.id.buttonadd)
        addBtn.setOnClickListener {
            val intent = Intent(this, KreirajReceptActivity::class.java)
            startActivity(intent)
        }

        logoutBtn = findViewById(R.id.buttonlogout)
        logoutBtn.setOnClickListener {
            logOut()
        }

        menuBtn = findViewById(R.id.buttonmeni)
        menuBtn.setOnClickListener {
            val intent = Intent(this, MainActivity::class.java)
            startActivity(intent)
        }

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

        recyclerView = findViewById(R.id.viewList)
        adapter = ReceptAdapter(items) { recept ->
            Toast.makeText(this, "Kliknuli ste na: ${recept.nazivRecepta}", Toast.LENGTH_SHORT).show()
        }
        val gridLayoutManager = GridLayoutManager(this, 1)
        recyclerView.layoutManager = gridLayoutManager
        recyclerView.adapter = adapter

        ucitajRecepteIzBaze()
    }

    private fun ucitajRecepteIzBaze() {
        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val receptiRef = database.getReference("Recepti")

        val currentUsername = sharedPreferences.getString("username", null)

        if (currentUsername == null) {
            Toast.makeText(this, "Korisnicko ime nije pronadjeno. Molimo prijavite se ponovo.", Toast.LENGTH_SHORT).show()
            return
        }

        receptiRef.get().addOnSuccessListener { snapshot ->
            if (snapshot.exists()) {
                items.clear()
                for (receptSnapshot in snapshot.children) {
                    val receptID = receptSnapshot.key ?: ""
                    val nazivRecepta = receptSnapshot.child("naziv").getValue(String::class.java) ?: ""
                    val vremePripreme = receptSnapshot.child("vreme").getValue(String::class.java) ?: ""
                    val tagRecepta = receptSnapshot.child("tag").getValue(String::class.java) ?: ""
                    val slikaRecepta = receptSnapshot.child("slika").getValue(String::class.java) ?: ""
                    val autor = receptSnapshot.child("autor").getValue(String::class.java) ?: ""

                    if (autor == currentUsername) {
                        val receptItem = ReceptItem(
                            receptID = receptID,
                            nazivRecepta = nazivRecepta,
                            vremePripreme = vremePripreme,
                            tagRecepta = tagRecepta,
                            slikaRecepta = slikaRecepta
                        )
                        items.add(receptItem)
                    }
                }
                adapter.notifyDataSetChanged()
            } else {
                Toast.makeText(this, "Nema dostupnih recepata.", Toast.LENGTH_SHORT).show()
            }
        }.addOnFailureListener { exception ->
            Toast.makeText(this, "Greska pri ucitavanju podataka: ${exception.message}", Toast.LENGTH_LONG).show()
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