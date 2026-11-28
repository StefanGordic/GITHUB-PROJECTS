package com.example.oopim_projekat

import java.time.LocalDate
import java.time.format.DateTimeFormatter

object Holidays {
    private val holidays = mapOf(
        "01.01." to "Nova godina",
        "02.01." to "Nova godina (drugi dan)",
        "07.01." to "Božić (pravoslavni)",
        "15.02." to "Dan državnosti",
        "16.02." to "Dan državnosti (drugi dan)",
        "17.02." to "Dan državnosti (treći dan)",
        "20.03." to "Prvi dan Ramazanskog bajrama (za pripadnike islamske zajednice)",
        "03.04." to "Uskršnji praznici (katolički)",
        "04.04." to "Uskršnji praznici (katolički)",
        "05.04." to "Uskršnji praznici (katolički)",
        "06.04." to "Uskršnji praznici (katolički)",
        "10.04." to "Vaskršnji praznici (pravoslavni)",
        "11.04." to "Vaskršnji praznici (pravoslavni)",
        "12.04." to "Vaskršnji praznici (pravoslavni)",
        "13.04." to "Vaskršnji praznici (pravoslavni)",
        "01.05." to "Praznik rada",
        "02.05." to "Praznik rada (drugi dan)",
        "27.05." to "Prvi dan Kurbanskog bajrama (za pripadnike islamske zajednice)",
        "20.09." to "Prvi dan Jom Kipura (za pripadnike jevrejske zajednice)",
        "11.11." to "Dan primirja u Prvom svetskom ratu",
        "25.12." to "Božić (katolički)"
    )

    private val formatter = DateTimeFormatter.ofPattern("dd.MM.")

    fun isHoliday(date: LocalDate): Boolean {
        val key = date.format(formatter)
        val result = holidays.containsKey(key)
        return result
    }

    fun getHolidayName(date: LocalDate): String? {
        val key = date.format(formatter)
        return holidays[key]
    }
}