package com.example.ekuvar.TestingClasses

import org.junit.Assert.assertEquals
import org.junit.Test

class LoginPageClassForTestingTest {

    private val loginPage = LoginClassForTesting()

    @Test
    fun testLoginUsernameEmpty() {
        val result = loginPage.loginForTesting("", "password123$")
        assertEquals("Username polje je prazno", result)
    }

    @Test
    fun testLoginPasswordEmpty() {
        val result = loginPage.loginForTesting("admin", "")
        assertEquals("Password polje je prazno", result)
    }

    @Test
    fun testLoginUsernameIncorrect() {
        val result = loginPage.loginForTesting("user", "password123$")
        assertEquals("Pogresan username", result)
    }

    @Test
    fun testLoginPasswordIncorrect() {
        val result = loginPage.loginForTesting("admin", "wrongpass")
        assertEquals("Pogresan password", result)
    }

    @Test
    fun testLoginSuccessful() {
        val result = loginPage.loginForTesting("admin", "password123$")
        assertEquals("", result)
    }

}