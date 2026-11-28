package com.example.oopim_projekat

import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.util.Patterns
import android.view.View
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import com.bumptech.glide.Glide
import com.google.firebase.database.FirebaseDatabase
import java.util.regex.Pattern

class AdminEditUserActivity : AppCompatActivity() {

    private val database = FirebaseDatabase.getInstance().reference
    private var username: String = ""
    private lateinit var ivEditUserAvatar: ImageView
    private var editingOwnProfile = false

    private lateinit var etImageUrl: EditText
    private lateinit var etUsername: EditText
    private lateinit var etEmail: EditText
    private lateinit var etOldPassword: EditText
    private lateinit var etNewPassword: EditText
    private lateinit var etConfirmPassword: EditText
    private lateinit var etDays: EditText
    private lateinit var spRole: Spinner
    private lateinit var spTag: Spinner
    private lateinit var tvOldPasswordLabel: TextView

    private var currentUser: User? = null
    private var passwordVerified = false

    private val passwordPattern = Pattern.compile(
        "^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>/?]).{8,32}$"
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_edit_user)
        HeaderHelper.loadHeader(this)

        username = intent.getStringExtra("username") ?: ""
        if (username.isEmpty()) {
            Toast.makeText(this, "Korisnik nije prosledjen", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        initViews()
        setupSpinners()
        loadUser()

        findViewById<Button>(R.id.btnVerifyPassword).setOnClickListener {
            verifyOldPassword()
        }

        findViewById<Button>(R.id.btnSaveUser).setOnClickListener {
            saveUser()
        }

        findViewById<Button>(R.id.btnBackEditUser).setOnClickListener {
            finish()
        }
    }

    private fun initViews() {
        ivEditUserAvatar = findViewById(R.id.ivEditUserAvatar)
        etImageUrl = findViewById(R.id.etEditImageUrl)
        etUsername = findViewById(R.id.etEditUsername)
        etEmail = findViewById(R.id.etEditEmail)
        tvOldPasswordLabel = findViewById(R.id.tvOldPasswordLabel)
        etOldPassword = findViewById(R.id.etOldPassword)
        etNewPassword = findViewById(R.id.etNewPassword)
        etConfirmPassword = findViewById(R.id.etConfirmPassword)
        etDays = findViewById(R.id.etEditDays)
        spRole = findViewById(R.id.spEditRole)
        spTag = findViewById(R.id.spEditTag)

        etUsername.isEnabled = false
        etNewPassword.isEnabled = false
        etConfirmPassword.isEnabled = false

        etImageUrl.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                val url = s.toString().trim()
                if (url.isNotEmpty()) {
                    Glide.with(this@AdminEditUserActivity)
                        .load(url)
                        .circleCrop()
                        .placeholder(R.drawable.ic_launcher_foreground)
                        .error(R.drawable.ic_launcher_foreground)
                        .into(ivEditUserAvatar)
                }
            }
            override fun afterTextChanged(s: Editable?) {}
        })
    }

    private fun setupSpinners() {
        val roles = listOf("employee", "admin")
        val tags = listOf(
            "IT",
            "HR",
            "QA",
            "Management",
            "Finance",
            "Marketing"
        )

        spRole.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, roles)
        spTag.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, tags)
    }

    private fun loadUser() {
        database.child("users").child(username).get()
            .addOnSuccessListener { snapshot ->
                val user = snapshot.getValue(User::class.java)
                if (user == null) {
                    Toast.makeText(this, "Korisnik nije pronadjen", Toast.LENGTH_SHORT).show()
                    finish()
                    return@addOnSuccessListener
                }

                currentUser = user

                val loggedUsername = getSharedPreferences("app_prefs", MODE_PRIVATE)
                    .getString("username", "")
                editingOwnProfile = loggedUsername == user.username

                val btnVerify = findViewById<Button>(R.id.btnVerifyPassword)
                if (!editingOwnProfile) {
                    tvOldPasswordLabel.visibility = View.GONE
                    etOldPassword.visibility = View.GONE
                    btnVerify.visibility = View.GONE
                    etNewPassword.isEnabled = true
                    etConfirmPassword.isEnabled = true
                    passwordVerified = true
                } else {
                    tvOldPasswordLabel.visibility = View.VISIBLE
                    etOldPassword.visibility = View.VISIBLE
                    btnVerify.visibility = View.VISIBLE
                }

                etImageUrl.setText(user.imageUrl)
                etUsername.setText(user.username)
                etEmail.setText(user.email)
                etDays.setText(user.vacationDays.toString())

                setSpinnerValue(spRole, user.role)
                setSpinnerValue(spTag, user.tag)

                if (user.imageUrl.isNotEmpty()) {
                    Glide.with(this)
                        .load(user.imageUrl)
                        .circleCrop()
                        .placeholder(R.drawable.ic_launcher_foreground)
                        .error(R.drawable.ic_launcher_foreground)
                        .into(ivEditUserAvatar)
                }
            }
            .addOnFailureListener {
                Toast.makeText(this, "Greska pri ucitavanju korisnika", Toast.LENGTH_SHORT).show()
            }
    }

    private fun verifyOldPassword() {
        val user = currentUser ?: run {
            Toast.makeText(this, "Podaci korisnika nisu ucitani", Toast.LENGTH_SHORT).show()
            return
        }

        val oldPassword = etOldPassword.text.toString().trim()
        if (oldPassword.isEmpty()) {
            Toast.makeText(this, "Unesite staru lozinku", Toast.LENGTH_SHORT).show()
            return
        }

        if (oldPassword == user.password) {
            passwordVerified = true
            etNewPassword.isEnabled = true
            etConfirmPassword.isEnabled = true
            Toast.makeText(this, "Lozinka je potvrdjena", Toast.LENGTH_SHORT).show()
        } else {
            passwordVerified = false
            etNewPassword.isEnabled = false
            etConfirmPassword.isEnabled = false
            etNewPassword.text.clear()
            etConfirmPassword.text.clear()
            Toast.makeText(this, "Stara lozinka nije tacna", Toast.LENGTH_SHORT).show()
        }
    }

    private fun saveUser() {
        val user = currentUser ?: run {
            Toast.makeText(this, "Podaci korisnika nisu ucitani", Toast.LENGTH_SHORT).show()
            return
        }

        val imageUrl = etImageUrl.text.toString().trim()
        val email = etEmail.text.toString().trim()
        val daysText = etDays.text.toString().trim()
        val newPassword = etNewPassword.text.toString().trim()
        val confirmPassword = etConfirmPassword.text.toString().trim()

        if (email.isEmpty()) {
            Toast.makeText(this, "Unesite email", Toast.LENGTH_SHORT).show()
            return
        }
        if (!Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
            Toast.makeText(this, "Neispravan email format", Toast.LENGTH_SHORT).show()
            return
        }

        if (daysText.isEmpty()) {
            Toast.makeText(this, "Unesite broj dana odmora", Toast.LENGTH_SHORT).show()
            return
        }

        val vacationDays = daysText.toIntOrNull()
        if (vacationDays == null || vacationDays < 0) {
            Toast.makeText(this, "Broj dana nije validan", Toast.LENGTH_SHORT).show()
            return
        }

        if (newPassword.isNotEmpty() || confirmPassword.isNotEmpty()) {
            if (editingOwnProfile && !passwordVerified) {
                Toast.makeText(this, "Prvo proverite staru lozinku", Toast.LENGTH_SHORT).show()
                return
            }

            if (newPassword != confirmPassword) {
                Toast.makeText(this, "Nove lozinke se ne poklapaju", Toast.LENGTH_SHORT).show()
                return
            }

            if (!passwordPattern.matcher(newPassword).matches()) {
                Toast.makeText(
                    this,
                    "Lozinka mora imati 8-32 karaktera, bar jedno veliko slovo i jedan specijalni znak",
                    Toast.LENGTH_SHORT
                ).show()
                return
            }
        }

        val selectedRole = spRole.selectedItem.toString()
        val selectedTag = spTag.selectedItem.toString()

        val roleChanged = selectedRole != user.role
        val tagChanged = selectedTag != user.tag

        val updates = mutableMapOf<String, Any>(
            "imageUrl" to imageUrl,
            "email" to email,
            "vacationDays" to vacationDays,
            "role" to selectedRole,
            "tag" to selectedTag
        )

        if (newPassword.isNotEmpty()) {
            updates["password"] = newPassword
        }

        if (roleChanged || tagChanged) {
            checkActiveVacationRequests(user.username) { hasActiveRequests ->
                if (hasActiveRequests) {
                    Toast.makeText(
                        this,
                        "Ne mozete promeniti ulogu ili poziciju dok postoje aktivni zahteve za odmor.",
                        Toast.LENGTH_LONG
                    ).show()
                } else {
                    performUserUpdate(updates)
                }
            }
        } else {
            performUserUpdate(updates)
        }
    }

    private fun checkActiveVacationRequests(
        username: String,
        callback: (Boolean) -> Unit
    ) {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                var hasActiveRequests = false

                for (child in snapshot.children) {
                    val request = child.getValue(LeaveRequest::class.java) ?: continue

                    val isSameUser =
                        request.username == username

                    val isVacation =
                        request.type.equals("Odmor", ignoreCase = true) ||
                                request.type.equals("ODMOR", ignoreCase = true)

                    val isActive =
                        request.status == "NA_CEKANJU" ||
                                request.status == "ODOBREN"

                    if (isSameUser && isVacation && isActive) {
                        hasActiveRequests = true
                        break
                    }
                }

                callback(hasActiveRequests)
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri proveri aktivnih zahteva korisnika",
                    Toast.LENGTH_SHORT
                ).show()

                callback(true)
            }
    }

    private fun performUserUpdate(
        updates: Map<String, Any>
    ) {
        database.child("users")
            .child(username)
            .updateChildren(updates)
            .addOnSuccessListener {
                Toast.makeText(
                    this,
                    "Korisnik je uspesno izmenjen",
                    Toast.LENGTH_SHORT
                ).show()

                finish()
            }
            .addOnFailureListener {
                Toast.makeText(
                    this,
                    "Greska pri izmeni korisnika",
                    Toast.LENGTH_SHORT
                ).show()
            }
    }

    private fun setSpinnerValue(spinner: Spinner, value: String) {
        val adapter = spinner.adapter
        for (i in 0 until adapter.count) {
            if (adapter.getItem(i).toString() == value) {
                spinner.setSelection(i)
                break
            }
        }
    }
}