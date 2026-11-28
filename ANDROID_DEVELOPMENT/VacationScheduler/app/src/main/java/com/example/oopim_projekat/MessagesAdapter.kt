package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MessagesAdapter(
    private val messages: MutableList<ChatMessage>,
    private val currentUsername: String
) : RecyclerView.Adapter<MessagesAdapter.MessageViewHolder>() {

    private val viewTypeSent = 1
    private val viewTypeReceived = 2
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())


    inner class MessageViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {

        val messageText: TextView =
            itemView.findViewById(R.id.tvMessageText)

        val messageTime: TextView =
            itemView.findViewById(R.id.tvMessageTime)

        val messageStatus: TextView? =
            itemView.findViewById(R.id.tvMessageStatus)
    }

    override fun getItemViewType(position: Int): Int {
        return if (messages[position].senderUsername == currentUsername) {
            viewTypeSent
        } else {
            viewTypeReceived
        }
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): MessageViewHolder {
        val layoutId = if (viewType == viewTypeSent) {
            R.layout.item_message_sent
        } else {
            R.layout.item_message_received
        }

        val view = LayoutInflater.from(parent.context)
            .inflate(layoutId, parent, false)

        return MessageViewHolder(view)
    }

    override fun onBindViewHolder(
        holder: MessageViewHolder,
        position: Int
    ) {
        val message = messages[position]

        holder.messageText.text = message.text

        holder.messageTime.text =
            if (message.timestamp > 0L) {
                timeFormat.format(Date(message.timestamp))
            } else {
                ""
            }

        if (message.senderUsername == currentUsername) {

            val isLastMessage =
                position == messages.size - 1

            holder.messageStatus?.visibility =
                if (isLastMessage) {
                    View.VISIBLE
                } else {
                    View.GONE
                }

            holder.messageStatus?.text =
                if (message.read) {
                    "Read"
                } else {
                    "Sent"
                }
        }
    }

    override fun getItemCount(): Int {
        return messages.size
    }

    fun setData(newMessages: List<ChatMessage>) {
        messages.clear()
        messages.addAll(newMessages)
        notifyDataSetChanged()
    }
}