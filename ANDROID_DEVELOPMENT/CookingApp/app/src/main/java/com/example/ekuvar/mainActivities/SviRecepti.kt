package com.example.ekuvar.mainActivities

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.ImageView
import android.widget.Spinner
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.example.ekuvar.helper_classes.ReceptAdapter
import com.example.ekuvar.helper_classes.ReceptItem
import com.google.android.material.textfield.TextInputLayout
import com.google.firebase.database.FirebaseDatabase

class SviRecepti : AppCompatActivity() {

    private lateinit var spinner: Spinner
    lateinit var sharedPreferences: SharedPreferences
    lateinit var adapter: ReceptAdapter
    val items = mutableListOf<ReceptItem>()
    private lateinit var recyclerView: RecyclerView

    private lateinit var buttonPretraga: Button
    private lateinit var pretragaRecepata: TextInputLayout
    private lateinit var returnBtn : ImageView
    private lateinit var profilBtn : ImageView
    private lateinit var addBtn : ImageView
    private lateinit var logoutBtn : ImageView
    private lateinit var menuBtn : ImageView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_svi_recepti)

        spinner = findViewById(R.id.tagFilterSpinner)
        popuniSpinnerTagovima()

        spinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                val selectedTag = parent?.getItemAtPosition(position).toString()
                if (selectedTag == "Svi recepti") {
                    ucitajRecepteIzBaze()
                } else {
                    ucitajReceptePoTagu(selectedTag)
                }
            }

            override fun onNothingSelected(parent: AdapterView<*>?) {
            }
        }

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

        pretragaRecepata = findViewById(R.id.searchBarInput)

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

                recyclerView = findViewById(R.id.receptiRecyclerView)
                adapter = ReceptAdapter(items) { recept ->
                    Toast.makeText(this, "Kliknuli ste na: ${recept.nazivRecepta}", Toast.LENGTH_SHORT).show()
                }
                val gridLayoutManager = GridLayoutManager(this, 1)
                recyclerView.layoutManager = gridLayoutManager
                recyclerView.adapter = adapter

                ucitajRecepteIzBaze()

                buttonPretraga = findViewById(R.id.pretraga)
                buttonPretraga.setOnClickListener {
                    var unos = pretragaRecepata.editText?.text.toString()
                    pretraziRecepte(unos)
                }
    }

            private fun ucitajRecepteIzBaze() {
                val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
                val receptiRef = database.getReference("Recepti")

                receptiRef.get().addOnSuccessListener { snapshot ->
                    if (snapshot.exists()) {
                        items.clear()
                        for (receptSnapshot in snapshot.children) {
                            val receptID = receptSnapshot.key ?: ""
                            val nazivRecepta = receptSnapshot.child("naziv").getValue(String::class.java) ?: ""
                            val vremePripreme = receptSnapshot.child("vreme").getValue(String::class.java) ?: ""
                            val tagRecepta = receptSnapshot.child("tag").getValue(String::class.java) ?: ""
                            val slikaRecepta = receptSnapshot.child("slika").getValue(String::class.java) ?: ""

                            val receptItem = ReceptItem(
                                receptID = receptID,
                                nazivRecepta = nazivRecepta,
                                vremePripreme = vremePripreme,
                                tagRecepta = tagRecepta,
                                slikaRecepta = slikaRecepta
                            )
                            items.add(receptItem)

                        }
                        adapter.notifyDataSetChanged()
                    } else {
                        Toast.makeText(this, "Nema dostupnih recepata.", Toast.LENGTH_SHORT).show()
                    }
                }.addOnFailureListener { exception ->
                    Toast.makeText(this, "Greska pri ucitavanju podataka: ${exception.message}", Toast.LENGTH_LONG).show()
                }
            }

            private fun pretraziRecepte(unos : String) {
                val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
                val receptiRef = database.getReference("Recepti")

                receptiRef.get().addOnSuccessListener { snapshot ->
                    if (snapshot.exists()) {
                        items.clear()
                        for (receptSnapshot in snapshot.children) {
                            val receptID = receptSnapshot.key ?: ""
                            val nazivRecepta = receptSnapshot.child("naziv").getValue(String::class.java) ?: ""
                            val vremePripreme = receptSnapshot.child("vreme").getValue(String::class.java) ?: ""
                            val tagRecepta = receptSnapshot.child("tag").getValue(String::class.java) ?: ""
                            val slikaRecepta = receptSnapshot.child("slika").getValue(String::class.java) ?: ""


                            val receptItem = ReceptItem(
                                receptID = receptID,
                                nazivRecepta = nazivRecepta,
                                vremePripreme = vremePripreme,
                                tagRecepta = tagRecepta,
                                slikaRecepta = slikaRecepta
                            )

                            if(unos.isEmpty()){
                                items.add(receptItem)
                                Toast.makeText(this, "Polje za pretragu je prazno!.", Toast.LENGTH_SHORT).show()
                            }else if(nazivRecepta.lowercase().contains(unos.lowercase())) {
                                items.add(receptItem)
                            }
                            else{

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

    private fun popuniSpinnerTagovima() {
        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val receptiRef = database.getReference("Recepti")

        receptiRef.get().addOnSuccessListener { snapshot ->
            if (snapshot.exists()) {
                val tagovi = mutableSetOf<String>("Svi recepti")
                for (receptSnapshot in snapshot.children) {
                    val tag = receptSnapshot.child("tag").getValue(String::class.java)
                    tag?.let { tagovi.add(it) }
                }
                val adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, tagovi.toList())
                adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
                spinner.adapter = adapter
            } else {
                Toast.makeText(this, "Nema dostupnih tagova.", Toast.LENGTH_SHORT).show()
            }
        }.addOnFailureListener { exception ->
            Toast.makeText(this, "Greska pri ucitavanju tagova: ${exception.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun ucitajReceptePoTagu(tag: String) {
        val database = FirebaseDatabase.getInstance("https://ekuvar-f191e-default-rtdb.europe-west1.firebasedatabase.app")
        val receptiRef = database.getReference("Recepti")

        receptiRef.get().addOnSuccessListener { snapshot ->
            if (snapshot.exists()) {
                items.clear()
                for (receptSnapshot in snapshot.children) {
                    val receptID = receptSnapshot.key ?: ""
                    val nazivRecepta = receptSnapshot.child("naziv").getValue(String::class.java) ?: ""
                    val vremePripreme = receptSnapshot.child("vreme").getValue(String::class.java) ?: ""
                    val tagRecepta = receptSnapshot.child("tag").getValue(String::class.java) ?: ""
                    val slikaRecepta = receptSnapshot.child("slika").getValue(String::class.java) ?: ""

                    if (tagRecepta == tag) {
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



