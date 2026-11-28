package com.example.ekuvar

import android.content.Context
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.assertion.ViewAssertions.matches
import androidx.test.espresso.matcher.ViewMatchers.*
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.ekuvar.mainActivities.ProfilActivity
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith


@RunWith(AndroidJUnit4::class)
class ProfilActivityTest {


    @Before
    fun setup() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val sharedPreferences = context.getSharedPreferences("UserSession", Context.MODE_PRIVATE)
        sharedPreferences.edit().putString("currentUserID", "uid1").apply()
    }


    @Test
    fun testPrikazElemenata() {
        ActivityScenario.launch(ProfilActivity::class.java)
        Thread.sleep(3000)
        onView(withId(R.id.profileUsername)).check(matches(isDisplayed()))
        onView(withId(R.id.profileIme)).check(matches(isDisplayed()))
        onView(withId(R.id.profilePrezime)).check(matches(isDisplayed()))
        onView(withId(R.id.profileEmail)).check(matches(isDisplayed()))
        onView(withId(R.id.profilePassword)).check(matches(isDisplayed()))
        onView(withId(R.id.profilePic)).check(matches(isDisplayed()))
    }

}
