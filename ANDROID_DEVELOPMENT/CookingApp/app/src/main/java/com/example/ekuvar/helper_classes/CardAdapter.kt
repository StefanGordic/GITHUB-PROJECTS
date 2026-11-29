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

/**
 * @param onUkloni ako je prosledjen, na svakoj kartici se prikazuje "x" dugme
 * koje uklanja sastojak iz liste (koristi se u kreiranju recepta).
 */
class CardAdapter(
    private val items: MutableList<CardItem>,
    private val onUkloni: ((CardItem) -> Unit)? = null
) : RecyclerView.Adapter<CardAdapter.CardViewHolder>() {

    class CardViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        val imageView: ImageView = itemView.findViewById(R.id.card_image)
        val titleView: TextView = itemView.findViewById(R.id.card_title)
        val descriptionView: TextView = itemView.findViewById(R.id.card_description)
        val removeView: ImageView = itemView.findViewById(R.id.card_remove)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): CardViewHolder {
        val view = LayoutInflater.from(parent.context).inflate(R.layout.item_card, parent, false)
        val holder = CardViewHolder(view)

        if (onUkloni != null) {
            holder.removeView.visibility = View.VISIBLE
            holder.removeView.setOnClickListener {
                @Suppress("DEPRECATION")
                val pozicija = holder.adapterPosition
                if (pozicija != RecyclerView.NO_POSITION) {
                    ukloniKarticu(pozicija)
                }
            }
        }

        return holder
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

    fun ukloniKarticu(pozicija: Int) {
        val uklonjena = items.removeAt(pozicija)
        notifyItemRemoved(pozicija)
        notifyItemRangeChanged(pozicija, items.size - pozicija)
        onUkloni?.invoke(uklonjena)
    }
}
