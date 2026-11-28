package com.example.ekuvar.TestingClasses

import org.junit.Assert.*

import org.junit.Test

class EditProfileClassForTestingTest {

    private val editProfilePage = EditProfileClassForTesting()
    private val correctPassword = "kepo123$"

    @Test
    fun testIstaLozinka() {
        val result = editProfilePage.checkPassForTesting(correctPassword, "kepo123$", "", "")
        assertEquals("Lozinka ostaje ista", result)
    }

    @Test
    fun testDrugaLozinka() {
        val result = editProfilePage.checkPassForTesting(correctPassword, "kepo123$", "mare123", "mare123")
        assertEquals("Lozinka uspesno promenjena", result)
    }

    @Test
    fun testNemaPodudaranja() {
        val result = editProfilePage.checkPassForTesting(correctPassword, "kepo123$", "mare123", "mare1234")
        assertEquals("Nove lozinke se ne podudaraju", result)
    }

    @Test
    fun testPogresnaLozinka() {
        val result = editProfilePage.checkPassForTesting(correctPassword, "pogresnaLozinka", "mare123", "mare123")
        assertEquals("Lozinka nije tacna", result)
    }
}