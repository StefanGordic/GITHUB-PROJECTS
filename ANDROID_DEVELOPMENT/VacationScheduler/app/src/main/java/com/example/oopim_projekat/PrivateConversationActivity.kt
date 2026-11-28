package com.example.oopim_projekat

import android.content.SharedPreferences
import android.os.Bundle
import android.widget.EditText
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.google.firebase.database.DataSnapshot
import com.google.firebase.database.DatabaseError
import com.google.firebase.database.FirebaseDatabase
import com.google.firebase.database.ValueEventListener

class PrivateConversationActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences
    private lateinit var adapter: MessagesAdapter
    private lateinit var recyclerView: RecyclerView

    private val database = FirebaseDatabase.getInstance().reference

    private var currentUsername: String = ""
    private var receiverUsername: String = ""
    private var chatId: String = ""

    private var messagesListener: ValueEventListener? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_private_conversation)

        prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)

        currentUsername = prefs.getString("username", "") ?: ""
        receiverUsername = intent.getStringExtra("receiverUsername") ?: ""

        if (currentUsername.isEmpty() || receiverUsername.isEmpty()) {
            Toast.makeText(this, "Greska pri otvaranju chata", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        chatId = createChatId(currentUsername, receiverUsername)

        setupHeader()
        setupRecyclerView()
        loadReceiverData()
        listenForMessages()
        setupSendButton()
    }

    private fun setupHeader() {
        findViewById<ImageButton>(R.id.btnConversationBack).setOnClickListener {
            finish()
        }
    }

    private fun setupRecyclerView() {
        adapter = MessagesAdapter(mutableListOf(), currentUsername)

        val layoutManager = LinearLayoutManager(this)
        layoutManager.stackFromEnd = true

        recyclerView = findViewById(R.id.rvMessages)
        recyclerView.layoutManager = layoutManager
        recyclerView.adapter = adapter
    }

    private fun loadReceiverData() {
        database.child("users").child(receiverUsername).get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java)

                if (user != null) {
                    val fullName = "${user.firstName} ${user.lastName}"

                    findViewById<TextView>(R.id.tvConversationName).text = fullName
                    findViewById<TextView>(R.id.tvConversationTag).text =
                        "${user.tag} • ${user.username}"

                    if (user.imageUrl.isNotEmpty()) {
                        Glide.with(this)
                            .load(user.imageUrl)
                            .circleCrop()
                            .into(findViewById<ImageView>(R.id.ivConversationAvatar))
                    }
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju korisnika", Toast.LENGTH_SHORT).show()
            }
    }

    private fun listenForMessages() {
        val messagesRef = database
            .child("chats")
            .child(chatId)
            .child("messages")

        messagesListener = object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                val messages = mutableListOf<ChatMessage>()

                for (child in snapshot.children) {
                    val message = child.getValue(ChatMessage::class.java)

                    if (message != null) {
                        messages.add(message)
                    }
                }

                messages.sortBy { it.timestamp }

                adapter.setData(messages)

                if (messages.isNotEmpty()) {
                    recyclerView.scrollToPosition(messages.size - 1)
                }

                markReceivedMessagesAsRead(messages)
            }

            override fun onCancelled(error: DatabaseError) {
                Toast.makeText(
                    this@PrivateConversationActivity,
                    "Greska pri ucitavanju poruka",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

        messagesRef.addValueEventListener(messagesListener!!)
    }

    private fun setupSendButton() {
        findViewById<ImageButton>(R.id.btnSendMessage).setOnClickListener {
            sendMessage()
        }
    }

    private fun sendMessage() {
        val editText = findViewById<EditText>(R.id.etMessage)
        val messageText = editText.text.toString().trim()

        if (messageText.isEmpty()) {
            return
        }

        val messageRef = database
            .child("chats")
            .child(chatId)
            .child("messages")
            .push()

        val messageId = messageRef.key

        if (messageId == null) {
            Toast.makeText(this, "Greska pri slanju poruke", Toast.LENGTH_SHORT).show()
            return
        }

        val message = ChatMessage(
            messageId = messageId,
            chatId = chatId,
            senderUsername = currentUsername,
            receiverUsername = receiverUsername,
            text = messageText,
            timestamp = System.currentTimeMillis(),
            read = false
        )

        messageRef.setValue(message)
            .addOnSuccessListener {
                editText.text.clear()
                updateChatRoom(message)
            }
            .addOnFailureListener {
                Toast.makeText(this, "Poruka nije poslata", Toast.LENGTH_SHORT).show()
            }
    }

    private fun updateChatRoom(message: ChatMessage) {
        val chatRoomData = mapOf(
            "chatId" to chatId,
            "user1" to currentUsername,
            "user2" to receiverUsername,
            "lastMessage" to message.text,
            "lastMessageTime" to message.timestamp,
            "lastSender" to message.senderUsername
        )

        database.child("chatRooms")
            .child(chatId)
            .setValue(chatRoomData)
    }

    private fun markReceivedMessagesAsRead(messages: List<ChatMessage>) {
        val messagesRef = database
            .child("chats")
            .child(chatId)
            .child("messages")

        for (message in messages) {
            if (message.receiverUsername == currentUsername && !message.read) {
                messagesRef.child(message.messageId)
                    .child("read")
                    .setValue(true)
            }
        }
    }

    private fun createChatId(firstUsername: String, secondUsername: String): String {
        val first = sanitizeFirebaseKey(firstUsername)
        val second = sanitizeFirebaseKey(secondUsername)

        return if (first < second) {
            "${first}_${second}"
        } else {
            "${second}_${first}"
        }
    }

    private fun sanitizeFirebaseKey(value: String): String {
        return value
            .replace(".", "_")
            .replace("#", "_")
            .replace("$", "_")
            .replace("[", "_")
            .replace("]", "_")
            .replace("/", "_")
    }

    override fun onDestroy() {
        super.onDestroy()

        val listener = messagesListener

        if (listener != null) {
            database.child("chats")
                .child(chatId)
                .child("messages")
                .removeEventListener(listener)
        }
    }
}