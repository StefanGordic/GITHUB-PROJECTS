package com.example.ekuvar.mainActivities

import CardAdapter
import CardItem
import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.google.firebase.database.FirebaseDatabase
import com.squareup.picasso.Picasso

class ReceptPage : AppCompatActivity() {

    private lateinit var sastojciRecyclerView: RecyclerView
    private lateinit var adapter: CardAdapter
    private val sastojci = mutableListOf<CardItem>()
    lateinit var sharedPreferences: SharedPreferences

    private lateinit var profilBtn : ImageView
    private lateinit var addBtn : ImageView
    private lateinit var logoutBtn : ImageView
    private lateinit var menuBtn : ImageView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_recept_page)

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

        val receptID = intent.getStringExtra("receptID")

        if (receptID == null) {
            Toast.makeText(this, "ID recepta nije pronadjen", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        val nazivReceptaView = findViewById<TextView>(R.id.nazivRecepta)
        val vremePripremeView = findViewById<TextView>(R.id.vremePripreme)
        val nacinPripremeView = findViewById<TextView>(R.id.nacinPripremeRecepta)
        val autorView = findViewById<TextView>(R.id.autorRecepta)
        val receptSlikaView = findViewById<ImageView>(R.id.imageView3)

        sastojciRecyclerView = findViewById(R.id.recyclerViewRecept)
        adapter = CardAdapter(sastojci)
        val gridLayoutManager = GridLayoutManager(this, 3)
        sastojciRecyclerView.layoutManager = gridLayoutManager
        sastojciRecyclerView.adapter = adapter

        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val receptRef = database.getReference("Recepti").child(receptID)

        receptRef.get().addOnSuccessListener { snapshot ->
            if (snapshot.exists()) {
                val naziv = snapshot.child("naziv").getValue(String::class.java) ?: ""
                val vreme = snapshot.child("vreme").getValue(String::class.java) ?: ""
                val nacinPripreme = snapshot.child("nacinPripreme").getValue(String::class.java) ?: ""
                val autor = snapshot.child("autor").getValue(String::class.java) ?: ""
                val slika = snapshot.child("slika").getValue(String::class.java)

                nazivReceptaView.text = naziv
                vremePripremeView.text = vreme
                nacinPripremeView.text = nacinPripreme
                autorView.text = autor
                if (!slika.isNullOrEmpty()) {
                    Picasso.get().load(slika).into(receptSlikaView)
                }

                val sastojciSnapshot = snapshot.child("sastojci")
                sastojci.clear()
                sastojciSnapshot.children.forEach { sastojakSnapshot ->
                    val nazivSastojka = sastojakSnapshot.child("nazivSastojka").getValue(String::class.java) ?: ""
                    val kolicinaSastojka = sastojakSnapshot.child("kolicinaSastojka").getValue(String::class.java) ?: ""
                    val slikaSastojka = sastojakSnapshot.child("slikaSastojka").getValue(String::class.java) ?: ""

                    val cardItem = CardItem(
                        nazivSastojka = nazivSastojka,
                        kolicinaSastojka = kolicinaSastojka,
                        slikaSastojka = slikaSastojka
                    )
                    sastojci.add(cardItem)
                }
                adapter.notifyDataSetChanged()
            } else {
                Toast.makeText(this, "Recept nije pronadjen.", Toast.LENGTH_SHORT).show()
            }
        }.addOnFailureListener { exception ->
            Toast.makeText(this, "Greska pri ucitavanju recepta: ${exception.message}", Toast.LENGTH_SHORT).show()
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
