package com.example.ekuvar

import android.content.Context
import android.content.Intent
import androidx.test.core.app.ActivityScenario
import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.action.ViewActions.*
import androidx.test.espresso.assertion.ViewAssertions.*
import androidx.test.espresso.matcher.ViewMatchers.*
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.ekuvar.mainActivities.SviRecepti
import org.hamcrest.CoreMatchers.*
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import androidx.test.espresso.matcher.RootMatchers.isPlatformPopup


@RunWith(AndroidJUnit4::class)
class SviReceptiTest {

    private lateinit var context: Context

    @Before
    fun setUp() {
        context = InstrumentationRegistry.getInstrumentation().targetContext
        val sharedPreferences = context.getSharedPreferences("UserSession", Context.MODE_PRIVATE)
        sharedPreferences.edit().putString("currentUserID", "uid1").apply()
    }

    @After
    fun tearDown() {
        val sharedPreferences = context.getSharedPreferences("UserSession", Context.MODE_PRIVATE)
        sharedPreferences.edit().clear().apply()
    }

    @Test
    fun testUcitajSveRecepte() {
        val scenario = ActivityScenario.launch(SviRecepti::class.java)
        Thread.sleep(3000)
        onView(withId(R.id.receptiRecyclerView)).check(matches(isDisplayed()))
    }

    @Test
    fun testPretraziRecepte() {
        val scenario = ActivityScenario.launch(SviRecepti::class.java)
        Thread.sleep(3000)
        onView(withId(R.id.searchBarEditText)).perform(typeText("Biftek na zaru"))
        onView(withId(R.id.pretraga)).perform(click())
        Thread.sleep(3000)
        onView(withId(R.id.receptiRecyclerView)).check(matches(isDisplayed()))
    }

    @Test
    fun testPretragaTag() {
        val scenario = ActivityScenario.launch(SviRecepti::class.java)
        Thread.sleep(3000)
        onView(withId(R.id.tagFilterSpinner)).perform(click())
        onView(withText("glavnojelo"))
            .inRoot(isPlatformPopup())
            .perform(click())
        Thread.sleep(2000)
        onView(withId(R.id.receptiRecyclerView)).check(matches(isDisplayed()))
    }

    @Test
    fun testLogOut() {
        val scenario = ActivityScenario.launch(SviRecepti::class.java)
        onView(withId(R.id.buttonlogout)).perform(click())
        Thread.sleep(1000)
        val sharedPreferences = context.getSharedPreferences("UserSession", Context.MODE_PRIVATE)
        assertThat(sharedPreferences.getString("currentUserID", null), nullValue())
    }
}
