# eKuvar – aplikacija za recepte

Android aplikacija u kojoj korisnici mogu da kreiraju, pretražuju i čitaju recepte. Svaki recept ima naziv, vreme
pripreme, tag, sliku, spisak sastojaka i način pripreme.

## Funkcionalnosti

- Registracija (ime, prezime, korisničko ime, e-mail, lozinka – sa proverom unetih podataka) i prijava
- Kreiranje recepta sa sastojcima (naziv, količina i slika sastojka) i opcionom slikom recepta
- Svi recepti – lista svih recepata sa pretragom po nazivu
- Moji recepti – recepti koje je kreirao prijavljeni korisnik
- Poslednje kreiran recept – brz pregled najnovijeg recepta
- Detaljan prikaz recepta (sastojci, način pripreme, autor)
- Profil korisnika, izmena podataka i promena lozinke
- Odjava

## Tehnologije

Kotlin
XML 
Firebase Realtime Database
Picasso (učitavanje slika preko URL-a)
JUnit (unit testovi), Espresso (UI testovi)

## Pokretanje

### Opcija 1 – Android Studio emulator

1. Instalirajte [Android Studio](https://developer.android.com/studio).
2. Klonirajte repozitorijum i u Android Studiju izaberite **File → Open** i otvorite folder `CookingApp`.
3. Sačekajte da se završi **Gradle Sync** (prvi put skida zavisnosti, može potrajati nekoliko minuta).
4. Otvorite **Device Manager** (desna strana ekrana) → **Create Virtual Device** → izaberite telefon (npr. Pixel 8) i sistemsku sliku **API 24 ili noviju** → **Finish**.
5. Izaberite emulator u gornjoj traci i kliknite zeleno dugme **Run ▶** (ili `Shift + F10`).

### Opcija 2 – Preuzimanje aplikacije (APK)

Gotova aplikacija se nalazi u repozitorijumu: [`app/release/app-release.apk`](app/release/app-release.apk).

**Na telefonu:**
1. Otvorite link ka APK fajlu na GitHub-u i kliknite **Download**.
2. Otvorite preuzeti fajl. Ako Android pita, dozvolite **„Instaliranje nepoznatih aplikacija“** za pregledač ili menadžer fajlova.
3. Kliknite **Instaliraj** i pokrenite aplikaciju.

**Na emulatoru:** prevucite `app-release.apk` mišem na prozor emulatora ili pokrenite:

```
adb install app/release/app-release.apk
```

## Testovi

```
./gradlew test                  # unit testovi
./gradlew connectedAndroidTest  # UI testovi (potreban pokrenut emulator)
```

## Nalozi za testiranje

Novi nalog se pravi kroz ekran **Registracija** u aplikaciji. Aplikacija nema posebne administratorske funkcije –
svi korisnici imaju iste mogućnosti. 
