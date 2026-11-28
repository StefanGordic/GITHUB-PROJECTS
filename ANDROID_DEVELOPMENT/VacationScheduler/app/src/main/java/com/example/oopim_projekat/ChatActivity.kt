package com.example.oopim_projekat

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.widget.Button
import android.widget.EditText
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.google.firebase.database.FirebaseDatabase

class ChatActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences
    private lateinit var adapter: ChatUserAdapter

    private val database =
        FirebaseDatabase.getInstance().reference

    private val allUsers =
        mutableListOf<User>()

    private var currentUsername: String = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_chat)

        HeaderHelper.loadHeader(this)

        prefs =
            getSharedPreferences(
                "app_prefs",
                MODE_PRIVATE
            )

        currentUsername =
            prefs.getString("username", "") ?: ""

        if (currentUsername.isEmpty()) {
            Toast.makeText(
                this,
                "Korisnik nije prijavljen",
                Toast.LENGTH_SHORT
            ).show()

            finish()
            return
        }

        setupRecyclerView()
        setupSearch()
        setupBackButton()
        loadUsers()
    }


    private fun setupBackButton()
    {
        findViewById<Button>(R.id.btnBackChat).setOnClickListener {
            finish()
        }
    }

    private fun setupRecyclerView() {
        adapter =
            ChatUserAdapter(
                mutableListOf()
            ) { selectedUser ->

                val intent =
                    Intent(
                        this,
                        PrivateConversationActivity::class.java
                    )

                intent.putExtra(
                    "receiverUsername",
                    selectedUser.username
                )

                startActivity(intent)
            }

        val recyclerView =
            findViewById<RecyclerView>(
                R.id.rvChatUsers
            )

        recyclerView.layoutManager =
            LinearLayoutManager(this)

        recyclerView.adapter =
            adapter
    }

    private fun setupSearch() {
        val search =
            findViewById<EditText>(
                R.id.etSearchChat
            )

        search.addTextChangedListener(
            object : TextWatcher {

                override fun beforeTextChanged(
                    s: CharSequence?,
                    start: Int,
                    count: Int,
                    after: Int
                ) {
                }

                override fun onTextChanged(
                    s: CharSequence?,
                    start: Int,
                    before: Int,
                    count: Int
                ) {
                    filterUsers(
                        s.toString()
                    )
                }

                override fun afterTextChanged(
                    s: Editable?
                ) {
                }
            }
        )
    }

    private fun loadUsers() {
        database.child("users")
            .get()
            .addOnSuccessListener { snapshot ->

                allUsers.clear()

                for (child in snapshot.children) {
                    val user =
                        child.getValue(User::class.java)

                    if (user != null) {
                        if (user.username.isEmpty()) {
                            user.username =
                                child.key ?: ""
                        }

                        if (user.username != currentUsername) {
                            allUsers.add(user)
                        }
                    }
                }

                adapter.setData(allUsers)
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri ucitavanju korisnika",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun filterUsers(query: String) {
        val q =
            query.trim().lowercase()

        if (q.isEmpty()) {
            adapter.setData(allUsers)
            return
        }

        val filteredUsers =
            allUsers.filter { user ->

                val fullName =
                    "${user.firstName} ${user.lastName}"
                        .lowercase()

                user.username.lowercase()
                    .contains(q) ||
                        fullName.contains(q) ||
                        user.email.lowercase()
                            .contains(q) ||
                        user.tag.lowercase()
                            .contains(q)
            }

        adapter.setData(filteredUsers)
    }
}