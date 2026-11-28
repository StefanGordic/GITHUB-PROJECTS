package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView

class MyRequestsAdapter(
    private val requests: List<LeaveRequest>,
    private val onClick: (LeaveRequest) -> Unit
) : RecyclerView.Adapter<MyRequestsAdapter.ViewHolder>() {

    inner class ViewHolder(view: View) : RecyclerView.ViewHolder(view) {
        val tvType: TextView = view.findViewById(R.id.tvType)
        val tvDates: TextView = view.findViewById(R.id.tvDates)
        val tvDays: TextView = view.findViewById(R.id.tvDays)
        val tvStatus: TextView = view.findViewById(R.id.tvStatus)
        val tvReason: TextView = view.findViewById(R.id.tvReason)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_my_request, parent, false)
        return ViewHolder(view)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        val request = requests[position]

        holder.tvType.text = request.type
        holder.tvDates.text = "${request.dateFrom} - ${request.dateTo}"
        holder.tvDays.text = "Broj dana: ${request.daysCount}"
        holder.tvStatus.text = when (request.status) {
            "NA_CEKANJU" -> "Na cekanju"
            "ODOBREN" -> "Odobren"
            "ODBIJEN" -> "Odbijen"
            else -> request.status
        }

        when (request.status) {

            "ODOBREN" -> {
                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_approved
                )
            }

            "ODBIJEN" -> {
                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_rejected
                )
            }

            else -> {
                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_pending
                )
            }
        }

        holder.tvReason.text = request.reason
        holder.itemView.setOnClickListener { onClick(request) }
    }

    override fun getItemCount() = requests.size
}