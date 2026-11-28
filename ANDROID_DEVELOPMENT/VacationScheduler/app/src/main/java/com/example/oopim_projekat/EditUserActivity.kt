package com.example.oopim_projekat

import android.content.SharedPreferences
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.util.Patterns
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import com.bumptech.glide.Glide
import com.google.firebase.database.FirebaseDatabase
import java.util.regex.Pattern

class EditUserActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences

    private lateinit var etImageUrl: EditText
    private lateinit var etUsername: EditText
    private lateinit var etEmail: EditText
    private lateinit var etDays: EditText

    private lateinit var etOldPassword: EditText
    private lateinit var etNewPassword: EditText
    private lateinit var etConfirmPassword: EditText
    private lateinit var btnVerifyPassword: Button

    private lateinit var spRole: Spinner
    private lateinit var spTag: Spinner

    private lateinit var btnSave: Button
    private lateinit var btnBack: Button

    private lateinit var ivAvatar: ImageView

    private val database = FirebaseDatabase.getInstance().reference

    private var currentUsername = ""
    private var passwordVerified = false

    private val passwordPattern = Pattern.compile(
        "^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>/?]).{8,32}$"
    )

    private val roles = listOf("employee", "admin")
    private val tags = listOf("IT", "HR", "Finance", "Marketing")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_edit_user)

        HeaderHelper.loadHeader(this)

        prefs = getSharedPreferences("app_prefs", MODE_PRIVATE)

        ivAvatar = findViewById(R.id.ivEditUserAvatar)

        etImageUrl = findViewById(R.id.etEditImageUrl)
        etUsername = findViewById(R.id.etEditUsername)
        etUsername.isEnabled = false
        etEmail = findViewById(R.id.etEditEmail)
        etDays = findViewById(R.id.etEditDays)

        etOldPassword = findViewById(R.id.etOldPassword)
        etNewPassword = findViewById(R.id.etNewPassword)
        etConfirmPassword = findViewById(R.id.etConfirmPassword)
        btnVerifyPassword = findViewById(R.id.btnVerifyPassword)

        spRole = findViewById(R.id.spEditRole)
        spTag = findViewById(R.id.spEditTag)

        btnSave = findViewById(R.id.btnSaveUser)
        btnBack = findViewById(R.id.btnBackEditUser)

        spRole.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, roles)
        spTag.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, tags)

        loadUser()
        loadHeader()

        etImageUrl.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                val url = s.toString().trim()
                if (url.isNotEmpty()) {
                    Glide.with(this@EditUserActivity)
                        .load(url)
                        .circleCrop()
                        .into(ivAvatar)
                }
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        btnVerifyPassword.setOnClickListener {
            verifyPassword()
        }

        btnSave.setOnClickListener {
            saveUser()
        }

        btnBack.setOnClickListener {
            finish()
        }
    }

    private fun loadUser() {
        currentUsername = prefs.getString("username", "") ?: ""
        if (currentUsername.isEmpty()) {
            Toast.makeText(this, "Korisnik nije pronadjen", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        database.child("users")
            .child(currentUsername)
            .get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java)
                if (user != null) {
                    etImageUrl.setText(user.imageUrl)
                    etUsername.setText(user.username)
                    etEmail.setText(user.email)
                    etDays.setText(user.vacationDays.toString())

                    Glide.with(this)
                        .load(user.imageUrl)
                        .circleCrop()
                        .into(ivAvatar)

                    spRole.setSelection(roles.indexOf(user.role).coerceAtLeast(0))
                    spTag.setSelection(tags.indexOf(user.tag).coerceAtLeast(0))

                    if (user.role == "employee") {
                        etUsername.isEnabled = false
                        etDays.isEnabled = false
                        etUsername.isFocusable = false
                        etUsername.isClickable = false
                        spRole.isEnabled = false
                        spTag.isEnabled = false
                    } else {
                        etUsername.isEnabled = true
                        etDays.isEnabled = true
                        spRole.isEnabled = true
                        spTag.isEnabled = true
                    }
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju korisnika", Toast.LENGTH_SHORT).show()
            }
    }

    private fun verifyPassword() {
        val enteredPassword = etOldPassword.text.toString().trim()
        if (enteredPassword.isEmpty()) {
            etOldPassword.error = "Unesite staru lozinku"
            return
        }

        database.child("users")
            .child(currentUsername)
            .get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java)
                if (user == null) {
                    Toast.makeText(this, "Korisnik nije pronadjen", Toast.LENGTH_SHORT).show()
                    return@addOnSuccessListener
                }

                if (user.password == enteredPassword) {
                    passwordVerified = true
                    etNewPassword.isEnabled = true
                    etConfirmPassword.isEnabled = true
                    Toast.makeText(this, "Lozinka potvrdjena", Toast.LENGTH_SHORT).show()
                } else {
                    passwordVerified = false
                    etNewPassword.isEnabled = false
                    etConfirmPassword.isEnabled = false
                    Toast.makeText(this, "Pogresna lozinka", Toast.LENGTH_SHORT).show()
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri povezivanju sa bazom", Toast.LENGTH_SHORT).show()
            }
    }

    private fun saveUser() {
        val imageUrl = etImageUrl.text.toString().trim()
        val username = currentUsername
        val email = etEmail.text.toString().trim()
        val days = etDays.text.toString().trim()

        if (username.isEmpty()) {
            etUsername.error = "Unesite korisnicko ime"
            return
        }
        if (email.isEmpty()) {
            etEmail.error = "Unesite email"
            return
        }
        if (!Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
            etEmail.error = "Neispravan email"
            return
        }

        database.child("users")
            .child(currentUsername)
            .get()
            .addOnSuccessListener { snapshot ->
                val oldUser = snapshot.getValue(User::class.java)
                if (oldUser == null) {
                    Toast.makeText(this, "Korisnik nije pronadjen", Toast.LENGTH_SHORT).show()
                    return@addOnSuccessListener
                }

                var finalPassword = oldUser.password

                if (passwordVerified) {
                    val newPassword = etNewPassword.text.toString().trim()
                    val confirmPassword = etConfirmPassword.text.toString().trim()

                    if (!passwordPattern.matcher(newPassword).matches()) {
                        etNewPassword.error = "Lozinka mora imati 8-32 karaktera, bar jedno veliko slovo i jedan specijalni znak"
                        return@addOnSuccessListener
                    }

                    if (newPassword != confirmPassword) {
                        etConfirmPassword.error = "Lozinke se ne poklapaju"
                        return@addOnSuccessListener
                    }
                    finalPassword = newPassword
                }

                val updatedUser = User(
                    username = username,
                    firstName = oldUser.firstName,
                    lastName = oldUser.lastName,
                    email = email,
                    password = finalPassword,
                    imageUrl = imageUrl,
                    role = oldUser.role,
                    tag = oldUser.tag,
                    vacationDays = oldUser.vacationDays
                )

                if (oldUser.role != "employee") {
                    updatedUser.role = spRole.selectedItem.toString()
                    updatedUser.tag = spTag.selectedItem.toString()
                    updatedUser.vacationDays = days.toIntOrNull() ?: 20
                }

                database.child("users")
                    .child(username)
                    .setValue(updatedUser)
                    .addOnSuccessListener {
                        prefs.edit()
                            .putString("username", username)
                            .apply()

                        Toast.makeText(this, "Podaci uspesno sacuvani", Toast.LENGTH_SHORT).show()
                        finish()
                    }
                    .addOnFailureListener {
                        Toast.makeText(this, "Greska pri cuvanju", Toast.LENGTH_SHORT).show()
                    }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri povezivanju sa bazom", Toast.LENGTH_SHORT).show()
            }
    }

    private fun loadHeader() {
        if (currentUsername.isEmpty()) return

        database.child("users")
            .child(currentUsername)
            .get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java)
                if (user != null) {
                    findViewById<TextView>(R.id.tvHeaderUserName).text = "${user.firstName} ${user.lastName}"
                    findViewById<TextView>(R.id.tvHeaderUserTag).text = user.tag
                    Glide.with(this)
                        .load(user.imageUrl)
                        .circleCrop()
                        .into(findViewById(R.id.ivHeaderUserAvatar))
                }
            }
    }
}