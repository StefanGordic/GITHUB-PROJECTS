package com.example.oopim_projekat

import android.app.Activity
import android.content.Intent
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.TextView
import androidx.core.content.edit
import com.bumptech.glide.Glide
import com.google.firebase.database.FirebaseDatabase

object HeaderHelper {

    fun loadHeader(activity: Activity) {

        val prefs = activity.getSharedPreferences("app_prefs", Activity.MODE_PRIVATE)

        activity.findViewById<ImageView>(R.id.ivHeaderUserAvatar).setOnClickListener {
            activity.startActivity(Intent(activity, EditUserActivity::class.java))
        }

        activity.findViewById<ImageButton>(R.id.btnSettings).setOnClickListener {
            activity.startActivity(Intent(activity, EditUserActivity::class.java))
        }

        activity.findViewById<ImageButton>(R.id.btnLogout).setOnClickListener {
            prefs.edit { clear() }
            val intent = Intent(activity, LoginActivity::class.java)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            activity.startActivity(intent)
            activity.finish()
        }

        val username = prefs.getString("username", null) ?: return

        FirebaseDatabase.getInstance()
            .reference
            .child("users")
            .child(username)
            .get()
            .addOnSuccessListener { snapshot ->

                val user = snapshot.getValue(User::class.java) ?: return@addOnSuccessListener

                val ivAvatar = activity.findViewById<ImageView>(R.id.ivHeaderUserAvatar)
                val tvName = activity.findViewById<TextView>(R.id.tvHeaderUserName)
                val tvTag = activity.findViewById<TextView>(R.id.tvHeaderUserTag)

                tvName.text = "${user.firstName} ${user.lastName}"
                tvTag.text = user.tag

                Glide.with(activity)
                    .load(user.imageUrl)
                    .circleCrop()
                    .placeholder(R.drawable.ic_launcher_foreground)
                    .error(R.drawable.ic_launcher_foreground)
                    .into(ivAvatar)

                val btnNotifications = activity.findViewById<ImageButton>(R.id.btnNotifications)
                btnNotifications.setOnClickListener {
                    val intent = if (user.role.equals("admin", ignoreCase = true)) {
                        Intent(activity, AdminNotificationsActivity::class.java)
                    } else {
                        Intent(activity, NotificationsActivity::class.java)
                    }
                    activity.startActivity(intent)
                }
            }
    }
}