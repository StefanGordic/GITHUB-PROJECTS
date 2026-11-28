package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView

class AdminLeavesAdapter(
    private val leaves: MutableList<LeaveRequest>
) : RecyclerView.Adapter<AdminLeavesAdapter.ViewHolder>() {

    inner class ViewHolder(view: View)
        : RecyclerView.ViewHolder(view) {

        val tvEmployee: TextView =
            view.findViewById(R.id.tvLeaveEmployee)

        val tvType: TextView =
            view.findViewById(R.id.tvLeaveType)

        val tvDateRange: TextView =
            view.findViewById(R.id.tvLeaveDateRange)

        val tvTag: TextView =
            view.findViewById(R.id.tvLeaveTag)
    }

    override fun onCreateViewHolder(
        parent: ViewGroup,
        viewType: Int
    ): ViewHolder {

        val view =
            LayoutInflater.from(parent.context)
                .inflate(
                    R.layout.item_leave,
                    parent,
                    false
                )

        return ViewHolder(view)
    }

    override fun onBindViewHolder(
        holder: ViewHolder,
        position: Int
    ) {
        val leave =
            leaves[position]

        holder.tvEmployee.text =
            "${leave.firstName} ${leave.lastName}"

        holder.tvType.text =
            leave.type

        holder.tvDateRange.text =
            "${leave.dateFrom} - ${leave.dateTo}"

        holder.tvTag.text =
            "Tag: ${leave.tag}"
    }

    override fun getItemCount(): Int {
        return leaves.size
    }

    fun updateData(newList: List<LeaveRequest>) {
        leaves.clear()
        leaves.addAll(newList)
        notifyDataSetChanged()
    }
}