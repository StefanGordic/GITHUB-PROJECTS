package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView

class AdminPositionsAdapter(
    private val positions: MutableList<Position>,
    private val onClick: (Position) -> Unit,
    private val onMinWorkersClick: (Position) -> Unit
) : RecyclerView.Adapter<AdminPositionsAdapter.ViewHolder>() {

    inner class ViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val tvPositionName: TextView =
            view.findViewById(R.id.tvPositionName)

        val tvTotalWorkers: TextView =
            view.findViewById(R.id.tvTotalWorkers)

        val tvMinWorkers: TextView =
            view.findViewById(R.id.tvMinWorkers)

        val btnEditMinWorkers: Button =
            view.findViewById(R.id.btnEditMinWorkers)
    }

    override fun onCreateViewHolder(
        parent: ViewGroup,
        viewType: Int
    ): ViewHolder {
        val view =
            LayoutInflater.from(parent.context)
                .inflate(
                    R.layout.item_position,
                    parent,
                    false
                )

        return ViewHolder(view)
    }

    override fun onBindViewHolder(
        holder: ViewHolder,
        position: Int
    ) {
        val item =
            positions[position]

        holder.tvPositionName.text =
            item.tag

        holder.tvTotalWorkers.text =
            "Broj radnika: ${item.totalWorkers}"

        holder.tvMinWorkers.text =
            "Minimalan broj radnika: ${item.minWorkers}"

        holder.btnEditMinWorkers.setOnClickListener {
            onMinWorkersClick(item)
        }

        holder.itemView.setOnClickListener {
            onClick(item)
        }
    }

    override fun getItemCount(): Int {
        return positions.size
    }

    fun updateData(newList: List<Position>) {
        positions.clear()
        positions.addAll(newList)
        notifyDataSetChanged()
    }
}