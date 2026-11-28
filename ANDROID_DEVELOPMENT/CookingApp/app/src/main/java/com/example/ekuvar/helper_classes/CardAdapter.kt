import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.example.ekuvar.R
import com.squareup.picasso.Picasso

data class CardItem(
    val slikaSastojka: String = "",
    val nazivSastojka: String = "",
    val kolicinaSastojka: String = ""
)

class CardAdapter(private val items: MutableList<CardItem>) : RecyclerView.Adapter<CardAdapter.CardViewHolder>() {

    class CardViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        val imageView: ImageView = itemView.findViewById(R.id.card_image)
        val titleView: TextView = itemView.findViewById(R.id.card_title)
        val descriptionView: TextView = itemView.findViewById(R.id.card_description)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): CardViewHolder {
        val view = LayoutInflater.from(parent.context).inflate(R.layout.item_card, parent, false)
        return CardViewHolder(view)
    }

    override fun onBindViewHolder(holder: CardViewHolder, position: Int) {
        val currentItem = items[position]
        Picasso.get().load(currentItem.slikaSastojka).into(holder.imageView)
        holder.titleView.text = currentItem.nazivSastojka
        holder.descriptionView.text = currentItem.kolicinaSastojka
    }

    override fun getItemCount(): Int = items.size

    fun dodajKarticu(novaKartica: CardItem) {
        items.add(novaKartica)
        notifyItemInserted(items.size - 1)
    }
}
