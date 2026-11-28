package com.example.ekuvar.mainActivities

import CardAdapter
import CardItem
import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.ImageView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.google.android.material.textfield.TextInputLayout
import com.google.firebase.database.FirebaseDatabase

class KreirajReceptActivity : AppCompatActivity() {

    private lateinit var nazivR: TextInputLayout
    private lateinit var tagR: TextInputLayout
    private lateinit var slikaR: TextInputLayout
    private lateinit var vremeR: TextInputLayout
    private lateinit var nacinPripremeR: TextInputLayout

    private lateinit var urlS: TextInputLayout
    private lateinit var nazivS: TextInputLayout
    private lateinit var kolicinaS: TextInputLayout

    private lateinit var dodajButton: Button
    private lateinit var recyclerView: RecyclerView
    private lateinit var zavrsiButton: Button
    private lateinit var returnBtn : ImageView

    private lateinit var sharedPreferences: SharedPreferences

    private lateinit var adapter: CardAdapter
    private val items = mutableListOf<CardItem>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_kreiraj_recept)

        sharedPreferences = getSharedPreferences("UserSession", MODE_PRIVATE)
        val currentUserID = sharedPreferences.getString("currentUserID", null)
        val currentUsername = sharedPreferences.getString("username", null)

        if (currentUserID == null) {
            sharedPreferences.edit().clear().apply()
            val intent = Intent(this, IntroActivity::class.java)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            startActivity(intent)
            finish()
            return
        }

        returnBtn = findViewById(R.id.backBtn)
        returnBtn.setOnClickListener {
            val intent = Intent(this, MainActivity::class.java)
            startActivity(intent)
        }

        recyclerView = findViewById(R.id.recyclerView)
        adapter = CardAdapter(items)
        val gridLayoutManager = GridLayoutManager(this, 3)
        recyclerView.layoutManager = gridLayoutManager
        recyclerView.adapter = adapter

        nazivR = findViewById(R.id.unesiNaziv)
        tagR = findViewById(R.id.unesiTag)
        slikaR = findViewById(R.id.unesiSlikuRecepta)
        vremeR = findViewById(R.id.unesiVreme)
        nacinPripremeR = findViewById(R.id.unesiNacinPripreme)

        urlS = findViewById(R.id.unesiURL)
        nazivS = findViewById(R.id.unesiSastojak)
        kolicinaS = findViewById(R.id.unesiKolicinu)


        dodajButton = findViewById(R.id.button_dodaj)
        zavrsiButton = findViewById(R.id.button_zavrsi)


        dodajButton.setOnClickListener {

            val urlSastojka = urlS.editText?.text.toString()
            val nazivSastojka = nazivS.editText?.text.toString()
            val kolicinaSastojka = kolicinaS.editText?.text.toString()

            if (urlSastojka.isEmpty() || nazivSastojka.isEmpty() || kolicinaSastojka.isEmpty()) {
                Toast.makeText(this, "Sva polja moraju biti popunjena!", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            val novaKartica = CardItem(urlSastojka, nazivSastojka, kolicinaSastojka)
            adapter.dodajKarticu(novaKartica)


            val u1 = urlS.editText
            u1?.setText("")
            val u2 = nazivS.editText
            u2?.setText("")
            val u3 = kolicinaS.editText
            u3?.setText("")
        }

        zavrsiButton.setOnClickListener {

            val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")

            if (items.isEmpty()) {
                Toast.makeText(this, "Niste dodali sastojke!", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            val nazivRecepta = nazivR.editText?.text.toString()
            val tagRecepta = tagR.editText?.text.toString()
            var slikaRecepta = slikaR.editText?.text.toString()
            val vremeRecepta = vremeR.editText?.text.toString()
            val nacinPripremeRecepta = nacinPripremeR.editText?.text.toString()

            if(slikaRecepta.isEmpty()){
                slikaRecepta="https://img.freepik.com/free-photo/top-view-different-seasonings-with-garlic-white-table-salt-pepper-fruit_140725-126408.jpg?semt=ais_hybrid"
            }

            val receptiRef = database.getReference("Recepti")

            receptiRef.get().addOnSuccessListener { snapshot ->
                val maxId = snapshot.children.mapNotNull { it.key?.removePrefix("uid")?.toIntOrNull() }.maxOrNull() ?: 0
                val receptID = "uid${maxId + 1}"
                
                    val recept = mapOf(
                        "naziv" to nazivRecepta,
                        "tag" to tagRecepta,
                        "slika" to slikaRecepta,
                        "vreme" to vremeRecepta,
                        "nacinPripreme" to nacinPripremeRecepta,
                        "autor" to currentUsername,
                        "sastojci" to items.map { item ->
                            mapOf(
                                "slikaSastojka" to item.slikaSastojka,
                                "nazivSastojka" to item.nazivSastojka,
                                "kolicinaSastojka" to item.kolicinaSastojka
                            )
                        }
                    )

                    receptiRef.child(receptID).setValue(recept).addOnCompleteListener { saveTask ->
                        if (saveTask.isSuccessful) {
                            Toast.makeText(this, "Recept uspesno dodat!", Toast.LENGTH_LONG).show()
                            startActivity(Intent(this, MainActivity::class.java))
                            finish()
                        } else {
                            Toast.makeText(this, "Greska pri čuvanju recepta: ${saveTask.exception?.message}", Toast.LENGTH_LONG).show()
                        }
                    }

            }
        }
    }

}
