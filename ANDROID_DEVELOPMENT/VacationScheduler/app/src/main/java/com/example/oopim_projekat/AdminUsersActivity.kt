package com.example.oopim_projekat

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.Spinner
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.firebase.database.FirebaseDatabase

class AdminUsersActivity : AppCompatActivity() {

    private lateinit var rvUsers: RecyclerView
    private lateinit var etSearch: EditText
    private lateinit var spRole: Spinner
    private lateinit var spTag: Spinner
    private lateinit var adapter: AdminUsersAdapter

    private val database = FirebaseDatabase.getInstance().reference
    private val users = mutableListOf<User>()
    private val filteredUsers = mutableListOf<User>()

    private lateinit var loggedUsername: String

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_all_users)

        HeaderHelper.loadHeader(this)

        loggedUsername = getSharedPreferences("app_prefs", MODE_PRIVATE)
            .getString("username", "") ?: ""

        rvUsers = findViewById(R.id.rvAllUsers)
        etSearch = findViewById(R.id.etSearchUsers)
        spRole = findViewById(R.id.spFilterRole)
        spTag = findViewById(R.id.spFilterTag)

        findViewById<Button>(R.id.btnBackUsers).setOnClickListener {
            finish()
        }

        adapter = AdminUsersAdapter(
            filteredUsers,
            onClick = { user ->
                val intent = Intent(this, AdminEditUserActivity::class.java)
                intent.putExtra("username", user.username)
                startActivity(intent)
            },
            onDeleteClick = { user ->
                deleteUser(user)
            }
        )

        rvUsers.layoutManager = LinearLayoutManager(this)
        rvUsers.adapter = adapter

        setupSpinners()
        setupSearch()
        loadUsers()
    }

    private fun setupSpinners() {
        spRole.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            listOf("Sve uloge", "employee", "admin")
        )

        spTag.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            listOf("Svi tagovi", "IT", "HR", "QA", "Management","Finance", "Marketing",)
        )

        spRole.setSelection(0)
        spTag.setSelection(0)

        spRole.setOnItemSelectedListener(object :
            android.widget.AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: android.view.View?, position: Int, id: Long) {
                applyFilters()
            }
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
        })

        spTag.setOnItemSelectedListener(object :
            android.widget.AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: android.view.View?, position: Int, id: Long) {
                applyFilters()
            }
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
        })
    }

    private fun setupSearch() {
        etSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                applyFilters()
            }
            override fun afterTextChanged(s: Editable?) {}
        })
    }

    private fun loadUsers() {
        database.child("users")
            .get()
            .addOnSuccessListener { snapshot ->
                users.clear()
                snapshot.children.forEach {
                    val user = it.getValue(User::class.java)
                    if (user != null) {
                        users.add(user)
                    }
                }
                applyFilters()
            }
    }

    private fun applyFilters() {
        val search = etSearch.text.toString().trim().lowercase()
        val role = spRole.selectedItem.toString()
        val tag = spTag.selectedItem.toString()

        filteredUsers.clear()
        filteredUsers.addAll(
            users.filter { user ->
                val fullName = "${user.firstName} ${user.lastName}".lowercase()
                val searchMatch = search.isEmpty() || fullName.contains(search)
                val roleMatch = role == "Sve uloge" || user.role == role
                val tagMatch = tag == "Svi tagovi" || user.tag == tag
                searchMatch && roleMatch && tagMatch
            }
        )
        adapter.notifyDataSetChanged()
    }

    private fun deleteUser(user: User) {
        if (user.username == loggedUsername) {
            Toast.makeText(this, "Ne mozete obrisati sami sebe.", Toast.LENGTH_SHORT).show()
            return
        }

        AlertDialog.Builder(this)
            .setTitle("Brisanje korisnika")
            .setMessage("Da li ste sigurni da zelite da obrisete korisnika ${user.firstName} ${user.lastName}?\n\nSvi njegovi podaci (zahtevi, notifikacije, chatovi) biće trajno obrisani.")
            .setPositiveButton("Obrisi") { _, _ ->
                performDeleteUser(user)
            }
            .setNegativeButton("Odustani", null)
            .show()
    }

    private fun performDeleteUser(user: User) {
        database.child("users").child(user.username).removeValue()
            .addOnSuccessListener {
                deleteLeaveRequests(user.username) {
                    deleteNotifications(user.username) {
                        deleteAdminNotifications(user.username) {
                            deleteChats(user.username) {
                                Toast.makeText(
                                    this,
                                    "Korisnik i svi povezani podaci su obrisani.",
                                    Toast.LENGTH_LONG
                                ).show()
                                loadUsers()
                            }
                        }
                    }
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri brisanju korisnika.", Toast.LENGTH_SHORT).show()
            }
    }

    private fun deleteLeaveRequests(username: String, onComplete: () -> Unit) {
        database.child("leaveRequests").get().addOnSuccessListener { snapshot ->
            val updates = mutableMapOf<String, Any?>()
            snapshot.children.forEach { child ->
                val request = child.getValue(LeaveRequest::class.java)
                if (request != null && request.username == username) {
                    updates[child.key!!] = null
                }
            }
            if (updates.isNotEmpty()) {
                database.child("leaveRequests").updateChildren(updates)
                    .addOnSuccessListener { onComplete() }
                    .addOnFailureListener { onComplete() }
            } else {
                onComplete()
            }
        }.addOnFailureListener { onComplete() }
    }

    private fun deleteNotifications(username: String, onComplete: () -> Unit) {
        database.child("notifications").get().addOnSuccessListener { snapshot ->
            val updates = mutableMapOf<String, Any?>()
            snapshot.children.forEach { child ->
                val notification = child.getValue(AdminNotification::class.java)
                if (notification != null && notification.username == username) {
                    updates[child.key!!] = null
                }
            }
            if (updates.isNotEmpty()) {
                database.child("notifications").updateChildren(updates)
                    .addOnSuccessListener { onComplete() }
                    .addOnFailureListener { onComplete() }
            } else {
                onComplete()
            }
        }.addOnFailureListener { onComplete() }
    }

    private fun deleteAdminNotifications(username: String, onComplete: () -> Unit) {
        database.child("adminNotifications").get().addOnSuccessListener { snapshot ->
            val updates = mutableMapOf<String, Any?>()
            snapshot.children.forEach { child ->
                val notification = child.getValue(AdminNotification::class.java)
                if (notification != null && notification.username == username) {
                    updates[child.key!!] = null
                }
            }
            if (updates.isNotEmpty()) {
                database.child("adminNotifications").updateChildren(updates)
                    .addOnSuccessListener { onComplete() }
                    .addOnFailureListener { onComplete() }
            } else {
                onComplete()
            }
        }.addOnFailureListener { onComplete() }
    }

    private fun deleteChats(username: String, onComplete: () -> Unit) {
        database.child("chatRooms").get().addOnSuccessListener { snapshot ->
            val chatIdsToDelete = mutableListOf<String>()
            snapshot.children.forEach { child ->
                val chatRoom = child.getValue(Any::class.java) as? Map<*, *>
                if (chatRoom != null) {
                    val user1 = chatRoom["user1"] as? String ?: ""
                    val user2 = chatRoom["user2"] as? String ?: ""
                    if (user1 == username || user2 == username) {
                        chatIdsToDelete.add(child.key!!)
                    }
                }
            }

            if (chatIdsToDelete.isEmpty()) {
                onComplete()
                return@addOnSuccessListener
            }

            val roomUpdates = mutableMapOf<String, Any?>()
            chatIdsToDelete.forEach { chatId ->
                roomUpdates["$chatId"] = null
            }
            database.child("chatRooms").updateChildren(roomUpdates)
                .addOnSuccessListener {
                    val chatUpdates = mutableMapOf<String, Any?>()
                    chatIdsToDelete.forEach { chatId ->
                        chatUpdates["$chatId"] = null
                    }
                    database.child("chats").updateChildren(chatUpdates)
                        .addOnSuccessListener { onComplete() }
                        .addOnFailureListener { onComplete() }
                }
                .addOnFailureListener { onComplete() }
        }.addOnFailureListener { onComplete() }
    }

    override fun onResume() {
        super.onResume()
        HeaderHelper.loadHeader(this)
        if (::adapter.isInitialized) {
            loadUsers()
        }
    }
}