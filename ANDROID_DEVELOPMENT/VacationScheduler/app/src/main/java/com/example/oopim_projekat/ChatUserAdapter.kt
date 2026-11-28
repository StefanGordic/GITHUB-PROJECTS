package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide

class ChatUserAdapter(
    private val users: MutableList<User>,
    private val onUserClick: (User) -> Unit
) : RecyclerView.Adapter<ChatUserAdapter.ChatUserViewHolder>() {

    inner class ChatUserViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        val avatar: ImageView = itemView.findViewById(R.id.ivChatUserAvatar)
        val name: TextView = itemView.findViewById(R.id.tvChatUserName)
        val tag: TextView = itemView.findViewById(R.id.tvChatUserTag)
        val lastMessage: TextView = itemView.findViewById(R.id.tvChatLastMessage)
        val lastTime: TextView = itemView.findViewById(R.id.tvChatLastTime)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ChatUserViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_chat_user, parent, false)

        return ChatUserViewHolder(view)
    }

    override fun onBindViewHolder(holder: ChatUserViewHolder, position: Int) {
        val user = users[position]
        val fullName = "${user.firstName} ${user.lastName}"

        holder.name.text = fullName
        holder.tag.text = user.tag
        holder.lastMessage.text = user.email
        holder.lastTime.text = ""

        if (user.imageUrl.isNotEmpty()) {
            Glide.with(holder.itemView.context)
                .load(user.imageUrl)
                .circleCrop()
                .into(holder.avatar)
        } else {
            holder.avatar.setImageResource(android.R.drawable.sym_def_app_icon)
        }

        holder.itemView.setOnClickListener {
            onUserClick(user)
        }
    }

    override fun getItemCount(): Int {
        return users.size
    }

    fun setData(newUsers: List<User>) {
        users.clear()
        users.addAll(newUsers)
        notifyDataSetChanged()
    }
}