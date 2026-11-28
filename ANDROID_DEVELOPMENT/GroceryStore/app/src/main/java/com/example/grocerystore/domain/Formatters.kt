package com.example.grocerystore.domain

import com.example.grocerystore.data.model.MeasureUnit
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Formatiranje cena, kolicina i datuma u srpskom formatu (npr. "1.234,50 RSD"). */
object Formatters {

    private val symbols = DecimalFormatSymbols(Locale.ROOT).apply {
        decimalSeparator = ','
        groupingSeparator = '.'
    }

    fun price(amount: Double): String = DecimalFormat("#,##0.00", symbols).format(amount) + " RSD"

    fun pricePerUnit(amount: Double, unit: MeasureUnit): String = "${price(amount)} / ${unit.label}"

    /** "1,5 kg", "2 kom" - decimale se prikazuju samo kada postoje. */
    fun quantity(quantity: Double, unit: MeasureUnit): String =
        "${DecimalFormat("#,##0.##", symbols).format(quantity)} ${unit.label}"

    /**
     * Srpska mnozina: 1 proizvod, 2 proizvoda, 5 proizvoda / 1 stavka, 3 stavke, 7 stavki.
     */
    fun count(n: Int, one: String, few: String, many: String): String {
        val mod10 = n % 10
        val mod100 = n % 100
        val word = when {
            mod10 == 1 && mod100 != 11 -> one
            mod10 in 2..4 && mod100 !in 12..14 -> few
            else -> many
        }
        return "$n $word"
    }

    fun products(n: Int): String = count(n, "proizvod", "proizvoda", "proizvoda")

    fun orderItems(n: Int): String = count(n, "stavka", "stavke", "stavki")

    private val dateFormatter = DateTimeFormatter.ofPattern("dd.MM.yyyy. 'u' HH:mm")

    fun dateTime(epochMillis: Long, zone: ZoneId = ZoneId.systemDefault()): String =
        dateFormatter.format(Instant.ofEpochMilli(epochMillis).atZone(zone))
}
