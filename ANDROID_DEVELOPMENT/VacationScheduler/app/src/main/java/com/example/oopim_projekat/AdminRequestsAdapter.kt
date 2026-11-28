package com.example.oopim_projekat

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView

class AdminRequestsAdapter(
    private val requests: MutableList<LeaveRequest>,
    private val onClick: (LeaveRequest) -> Unit
) : RecyclerView.Adapter<AdminRequestsAdapter.ViewHolder>() {

    inner class ViewHolder(view: View)
        : RecyclerView.ViewHolder(view) {

        val tvType: TextView =
            view.findViewById(R.id.tvType)

        val tvDates: TextView =
            view.findViewById(R.id.tvDates)

        val tvDays: TextView =
            view.findViewById(R.id.tvDays)

        val tvStatus: TextView =
            view.findViewById(R.id.tvStatus)

        val tvReason: TextView =
            view.findViewById(R.id.tvReason)

        val tvUser: TextView =
            view.findViewById(R.id.tvUser)
    }

    override fun onCreateViewHolder(
        parent: ViewGroup,
        viewType: Int
    ): ViewHolder {

        val view =
            LayoutInflater.from(parent.context)
                .inflate(
                    R.layout.item_admin_request,
                    parent,
                    false
                )

        return ViewHolder(view)
    }

    override fun onBindViewHolder(
        holder: ViewHolder,
        position: Int
    ) {

        val request = requests[position]

        holder.tvUser.text =
            "${request.firstName} ${request.lastName}"

        holder.tvType.text =
            request.type

        holder.tvDates.text =
            "${request.dateFrom} - ${request.dateTo}"

        holder.tvDays.text =
            "Broj dana: ${request.daysCount}"

        holder.tvStatus.text =
            "Status: ${request.status}"
        when (request.status) {

            "ODOBREN" -> {

                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_approved
                )

                holder.tvStatus.setTextColor(
                    holder.itemView.context.getColor(
                        R.color.approved_text
                    )
                )
            }

            "ODBIJEN" -> {

                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_rejected
                )

                holder.tvStatus.setTextColor(
                    holder.itemView.context.getColor(
                        R.color.rejected_text
                    )
                )
            }

            else -> {

                holder.itemView.setBackgroundResource(
                    R.drawable.bg_chip_pending
                )

                holder.tvStatus.setTextColor(
                    holder.itemView.context.getColor(
                        R.color.pending_text
                    )
                )
            }
        }

        holder.tvReason.text =
            request.reason

        holder.itemView.setOnClickListener {
            onClick(request)
        }
    }

    override fun getItemCount(): Int {
        return requests.size
    }

    fun updateData(newList: List<LeaveRequest>) {
        requests.clear()
        requests.addAll(newList)
        notifyDataSetChanged()
    }
}