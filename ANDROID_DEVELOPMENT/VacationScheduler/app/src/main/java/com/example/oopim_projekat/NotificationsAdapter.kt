package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class NotificationsAdapter(
    private val notifications: MutableList<AdminNotification>,
    private val onClick: (AdminNotification) -> Unit
) : RecyclerView.Adapter<NotificationsAdapter.ViewHolder>() {

    private val dateFormat = SimpleDateFormat("dd.MM.yyyy. HH:mm", Locale.getDefault())

    inner class ViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val card: View = view.findViewById(R.id.layoutNotificationCard)
        val tvTitle: TextView = view.findViewById(R.id.tvNotificationTitle)
        val tvDate: TextView = view.findViewById(R.id.tvNotificationDate)
        val tvPreview: TextView = view.findViewById(R.id.tvNotificationPreview)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_notification, parent, false)
        return ViewHolder(view)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        val notification = notifications[position]

        holder.tvTitle.text = notification.title
        holder.tvPreview.text = notification.message
        holder.tvDate.text = if (notification.createdAt > 0L) {
            dateFormat.format(Date(notification.createdAt))
        } else {
            ""
        }

        if (notification.status == "NOVO") {
            holder.card.setBackgroundResource(R.drawable.bg_card_notification_new)
        } else {
            holder.card.setBackgroundResource(R.drawable.bg_card)
        }

        holder.itemView.setOnClickListener {
            onClick(notification)
        }
    }

    override fun getItemCount() = notifications.size
}