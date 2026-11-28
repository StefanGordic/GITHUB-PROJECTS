package com.example.ekuvar

import android.content.Context
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.action.ViewActions.click
import androidx.test.espresso.intent.Intents
import androidx.test.espresso.intent.matcher.IntentMatchers.hasComponent
import androidx.test.espresso.matcher.ViewMatchers.withId
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.ekuvar.mainActivities.IntroActivity
import com.example.ekuvar.mainActivities.KreirajReceptActivity
import com.example.ekuvar.mainActivities.ListItemsActivity
import com.example.ekuvar.mainActivities.MainActivity
import com.example.ekuvar.mainActivities.PoslednjeKreiranReceptActivity
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import com.example.ekuvar.mainActivities.ProfilActivity
import com.example.ekuvar.mainActivities.SviRecepti

@RunWith(AndroidJUnit4::class)
class MainActivityTest {

    @Before
    fun setUp() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val sharedPrefs = context.getSharedPreferences("UserSession", Context.MODE_PRIVATE)
        sharedPrefs.edit().putString("currentUserID", "uid1").commit()
        Intents.init()
    }

    @After
    fun tearDown() {
        Intents.release()
    }

    @Test
    fun testProfilButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.profilButton)).perform(click())
        Intents.intended(hasComponent(ProfilActivity::class.java.name))
    }

    @Test
    fun testKreirajButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.buttonKreirajRecepte)).perform(click())
        Intents.intended(hasComponent(KreirajReceptActivity::class.java.name))
    }

    @Test
    fun testLogoutButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.buttonLogOut)).perform(click())
        Intents.intended(hasComponent(IntroActivity::class.java.name))
    }

    @Test
    fun testMojiReceptiButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.buttonMojiRecepti)).perform(click())
        Intents.intended(hasComponent(ListItemsActivity::class.java.name))
    }

    @Test
    fun testPretraziRecepteButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.buttonPretraziRecepte)).perform(click())
        Intents.intended(hasComponent(SviRecepti::class.java.name))
    }

    @Test
    fun testPoslednjeKreiranReceptButton() {
        ActivityScenario.launch(MainActivity::class.java)
        onView(withId(R.id.poslednjeDodatRecept)).perform(click())
        Intents.intended(hasComponent(PoslednjeKreiranReceptActivity::class.java.name))
    }

}
