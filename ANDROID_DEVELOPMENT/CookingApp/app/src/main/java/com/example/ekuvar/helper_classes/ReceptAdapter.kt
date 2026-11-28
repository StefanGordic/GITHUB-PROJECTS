package com.example.ekuvar.helper_classes

import android.content.Intent
import android.util.Log
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.example.ekuvar.mainActivities.ReceptPage
import com.squareup.picasso.Picasso

data class ReceptItem(
    val receptID: String = "",
    val slikaRecepta: String = "",
    val nazivRecepta: String = "",
    val vremePripreme: String = "",
    val tagRecepta: String = ""
)

class ReceptAdapter(val items: MutableList<ReceptItem>, private val onProcitajViseClick: (ReceptItem) -> Unit) : RecyclerView.Adapter<ReceptAdapter.ReceptViewHolder>() {

    class ReceptViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        val slikaR: ImageView = itemView.findViewById(R.id.receptImage)
        val nazivR: TextView = itemView.findViewById(R.id.receptTitle)
        val vremeR: TextView = itemView.findViewById(R.id.receptVreme)
        val tagR: TextView = itemView.findViewById(R.id.receptTag)
        val dugmeR: Button = itemView.findViewById(R.id.buttonProcitajVise)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ReceptViewHolder {
        val view = LayoutInflater.from(parent.context).inflate(R.layout.recept_item, parent, false)
        return ReceptViewHolder(view)
    }

    override fun onBindViewHolder(holder: ReceptViewHolder, position: Int) {
        val currentItem = items[position]
        Picasso.get().load(currentItem.slikaRecepta).into(holder.slikaR)
        holder.nazivR.text = currentItem.nazivRecepta
        holder.vremeR.text = currentItem.vremePripreme
        holder.tagR.text = currentItem.tagRecepta

        holder.dugmeR.setOnClickListener {
            val intent = Intent(holder.itemView.context, ReceptPage::class.java)
            intent.putExtra("receptID", currentItem.receptID)
            holder.itemView.context.startActivity(intent)
        }
    }

    override fun getItemCount(): Int = items.size

}
