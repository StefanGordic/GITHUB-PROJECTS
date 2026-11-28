package com.example.oopim_projekat

data class ChatMessage(
    var messageId: String = "",
    var chatId: String = "",
    var senderUsername: String = "",
    var receiverUsername: String = "",
    var text: String = "",
    var timestamp: Long = 0L,
    var read: Boolean = false
)