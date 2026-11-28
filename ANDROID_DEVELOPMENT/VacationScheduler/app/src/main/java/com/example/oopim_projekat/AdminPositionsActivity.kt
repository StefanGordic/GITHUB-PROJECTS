package com.example.oopim_projekat

import android.content.Intent
import android.os.Bundle
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase

class AdminPositionsActivity : AppCompatActivity() {

    private lateinit var rvPositions: RecyclerView
    private lateinit var adapter: AdminPositionsAdapter

    private val database =
        FirebaseDatabase.getInstance().reference

    private val defaultTags =
        listOf(
            "IT",
            "HR",
            "QA",
            "Management",
            "Finance",
            "Marketing"
        )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_positions)

        HeaderHelper.loadHeader(this)

        rvPositions =
            findViewById(R.id.rvPositions)

        adapter =
            AdminPositionsAdapter(
                mutableListOf(),
                onClick = { position ->
                    val intent =
                        Intent(
                            this,
                            AdminPositionEmployeesActivity::class.java
                        )

                    intent.putExtra(
                        "tag",
                        position.tag
                    )

                    startActivity(intent)
                },
                onMinWorkersClick = { position ->
                    showEditMinWorkersDialog(position)
                }
            )

        rvPositions.layoutManager =
            LinearLayoutManager(this)

        rvPositions.adapter =
            adapter

        findViewById<Button>(
            R.id.btnBackPositions
        ).setOnClickListener {
            finish()
        }

        loadPositions()
    }

    private fun loadPositions() {
        database.child("users")
            .get()
            .addOnSuccessListener { usersSnapshot ->

                val users =
                    mutableListOf<User>()

                for (child in usersSnapshot.children) {
                    val user =
                        child.getValue(User::class.java)

                    if (user != null) {
                        if (user.username.isEmpty()) {
                            user.username =
                                child.key ?: ""
                        }

                        users.add(user)
                    }
                }

                database.child("positions")
                    .get()
                    .addOnSuccessListener { positionsSnapshot ->

                        val savedMinWorkers =
                            mutableMapOf<String, Int>()

                        val allTags =
                            mutableSetOf<String>()

                        allTags.addAll(defaultTags)

                        users.forEach { user ->
                            if (user.tag.isNotEmpty()) {
                                allTags.add(user.tag)
                            }
                        }

                        for (child in positionsSnapshot.children) {
                            val tagFromDb =
                                child.child("tag")
                                    .getValue(String::class.java)
                                    ?: child.key
                                    ?: continue

                            val minWorkers =
                                child.child("minWorkers")
                                    .getValue(Int::class.java)
                                    ?: 1

                            savedMinWorkers[tagFromDb] =
                                minWorkers

                            allTags.add(tagFromDb)
                        }

                        val result =
                            mutableListOf<Position>()

                        for (tag in allTags) {
                            val totalWorkers =
                                users.count { user ->
                                    user.tag == tag
                                }

                            val minWorkers =
                                savedMinWorkers[tag] ?: 1

                            result.add(
                                Position(
                                    tag = tag,
                                    minWorkers = minWorkers,
                                    totalWorkers = totalWorkers
                                )
                            )
                        }

                        result.sortBy {
                            it.tag
                        }

                        adapter.updateData(result)

                        savePositionsIfMissing(result)
                    }
                    .addOnFailureListener {
                        Toast.makeText(
                            this,
                            "Greska pri ucitavanju pozicija",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri ucitavanju korisnika",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun savePositionsIfMissing(
        positions: List<Position>
    ) {
        val updates =
            mutableMapOf<String, Any>()

        for (position in positions) {
            updates["positions/${position.tag}/tag"] =
                position.tag

            updates["positions/${position.tag}/minWorkers"] =
                position.minWorkers

            updates["positions/${position.tag}/totalWorkers"] =
                position.totalWorkers
        }

        if (updates.isNotEmpty()) {
            database.updateChildren(updates)
        }
    }

    private fun showEditMinWorkersDialog(position: Position) {
        hasLeaveRequestsForPosition(position.tag) { hasRequests ->
            if (hasRequests) {
                Toast.makeText(
                    this,
                    "Nije moguce izmeniti minimalan broj radnika jer postoje zahtevi za odsustvo",
                    Toast.LENGTH_LONG
                ).show()
                return@hasLeaveRequestsForPosition
            }

            val input = EditText(this)
            input.inputType = InputType.TYPE_CLASS_NUMBER
            input.setText(position.minWorkers.toString())
            input.selectAll()

            AlertDialog.Builder(this)
                .setTitle("Minimalan broj radnika")
                .setMessage("Pozicija: ${position.tag}")
                .setView(input)
                .setPositiveButton("Sacuvaj", null)
                .setNegativeButton("Odustani", null)
                .create()
                .apply {
                    setOnShowListener {
                        getButton(AlertDialog.BUTTON_POSITIVE)
                            .setOnClickListener {
                                val valueText = input.text.toString().trim()
                                val newMinWorkers = valueText.toIntOrNull()

                                if (newMinWorkers == null) {
                                    input.error = "Unesite broj"
                                    return@setOnClickListener
                                }

                                if (newMinWorkers < 0) {
                                    input.error = "Broj ne moze biti manji od 0"
                                    return@setOnClickListener
                                }

                                if (newMinWorkers > position.totalWorkers) {
                                    input.error = "Minimalan broj ne moze biti veci od ukupnog broja radnika"
                                    return@setOnClickListener
                                }

                                saveMinWorkers(position, newMinWorkers) {
                                    dismiss()
                                }
                            }
                    }
                }
                .show()
        }
    }

    private fun saveMinWorkers(
        position: Position,
        newMinWorkers: Int,
        onSuccess: () -> Unit
    ) {
        val updates =
            mapOf<String, Any>(
                "tag" to position.tag,
                "minWorkers" to newMinWorkers,
                "totalWorkers" to position.totalWorkers
            )

        database.child("positions")
            .child(position.tag)
            .updateChildren(updates)
            .addOnSuccessListener {
                Toast.makeText(
                    this,
                    "Minimalan broj radnika je izmenjen",
                    Toast.LENGTH_SHORT
                ).show()

                onSuccess()
                loadPositions()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri izmeni minimalnog broja radnika",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun hasLeaveRequestsForPosition(
        tag: String,
        callback: (Boolean) -> Unit
    ) {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->
                var hasRequests = false
                for (child in snapshot.children) {
                    val request = child.getValue(LeaveRequest::class.java)
                    if (request != null && request.tag == tag) {
                        hasRequests = true
                        break
                    }
                }
                android.util.Log.d("AdminPositions", "hasLeaveRequestsForPosition: tag=$tag, result=$hasRequests")
                callback(hasRequests)
            }
            .addOnFailureListener { error ->
                android.util.Log.e("AdminPositions", "Greska pri proveri zahteva", error)
                callback(true)
            }
    }

    override fun onResume() {
        super.onResume()

        if (::adapter.isInitialized) {
            loadPositions()
        }
    }
}