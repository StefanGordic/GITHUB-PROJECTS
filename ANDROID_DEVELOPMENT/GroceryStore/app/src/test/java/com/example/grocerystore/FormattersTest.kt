package com.example.grocerystore

import com.example.grocerystore.data.model.MeasureUnit
import com.example.grocerystore.domain.Formatters
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDateTime
import java.time.ZoneOffset

class FormattersTest {

    @Test
    fun `cena se formatira u srpskom formatu`() {
        assertEquals("129,00 RSD", Formatters.price(129.0))
        assertEquals("1.234,50 RSD", Formatters.price(1234.5))
    }

    @Test
    fun `cena po jedinici mere`() {
        assertEquals("189,00 RSD / kg", Formatters.pricePerUnit(189.0, MeasureUnit.KG))
        assertEquals("349,00 RSD / kom", Formatters.pricePerUnit(349.0, MeasureUnit.PIECE))
    }

    @Test
    fun `kolicina prikazuje decimale samo kada postoje`() {
        assertEquals("1,5 kg", Formatters.quantity(1.5, MeasureUnit.KG))
        assertEquals("2 kom", Formatters.quantity(2.0, MeasureUnit.PIECE))
    }

    @Test
    fun `srpska mnozina`() {
        assertEquals("1 proizvod", Formatters.products(1))
        assertEquals("3 proizvoda", Formatters.products(3))
        assertEquals("1 stavka", Formatters.orderItems(1))
        assertEquals("4 stavke", Formatters.orderItems(4))
        assertEquals("5 stavki", Formatters.orderItems(5))
        assertEquals("12 stavki", Formatters.orderItems(12))
        assertEquals("21 stavka", Formatters.orderItems(21))
    }

    @Test
    fun `datum porudzbine`() {
        val millis = LocalDateTime.of(2026, 11, 28, 14, 5).toInstant(ZoneOffset.UTC).toEpochMilli()
        assertEquals("28.11.2026. u 14:05", Formatters.dateTime(millis, ZoneOffset.UTC))
    }
}
