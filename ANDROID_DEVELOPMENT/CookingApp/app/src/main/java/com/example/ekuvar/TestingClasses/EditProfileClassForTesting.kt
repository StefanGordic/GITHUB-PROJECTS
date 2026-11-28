package com.example.ekuvar.TestingClasses

class EditProfileClassForTesting {

    fun checkPassForTesting(password: String, passStari: String, passNovi: String, passConfirm: String): String {
        return if (passStari == password) {
            if (passNovi.isEmpty() && passConfirm.isEmpty()) {
                "Lozinka ostaje ista"
            } else if (passNovi == passConfirm) {
                "Lozinka uspesno promenjena"
            } else {
                "Nove lozinke se ne podudaraju"
            }
        } else {
            "Lozinka nije tacna"
        }
    }
}