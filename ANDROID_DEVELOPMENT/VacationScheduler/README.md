# Vacation Scheduler – zakazivanje odmora i odsustva

Android aplikacija za planiranje godišnjih odmora, bolovanja i slobodnih dana u firmi.
Zaposleni podnose zahteve za odsustvo, a administrator ih odobrava ili odbija i vodi računa da na svakoj poziciji
uvek ima dovoljno ljudi na poslu.

## Funkcionalnosti

**Zaposleni**
- Registracija i prijava (korisničko ime + lozinka)
- Kalendar sa obeleženim državnim i verskim praznicima i statusom zahteva (odobren / na čekanju)
- Zakazivanje odsustva: odmor, bolovanje ili slobodan dan, sa periodom i obrazloženjem
- Pregled broja preostalih dana odmora
- Lista „Moji zahtevi“ sa statusom i komentarom administratora
- Obaveštenja (npr. kada je zahtev odobren ili kada se odmor približava)
- Chat i privatne poruke sa kolegama
- Izmena sopstvenog profila

**Administrator**
- Pregled i izmena svih korisnika (uloga, pozicija, broj dana odmora)
- Odobravanje i odbijanje zahteva, uz komentar
- Pozicije: minimalan broj zaposlenih koji moraju biti prisutni i pregled prisutnih po datumu
- Pregled svih odmora i obaveštenja
- Chat sa zaposlenima

## Tehnologije
Kotlin
XML layout-i (AppCompat)
Firebase Realtime Database
kizitonwose Calendar 
Glide

## Pokretanje

### Opcija 1 – Android Studio emulator

1. Instalirajte [Android Studio](https://developer.android.com/studio).
2. Klonirajte repozitorijum i u Android Studiju izaberite **File → Open** i otvorite folder `VacationScheduler`.
3. Sačekajte da se završi **Gradle Sync** (prvi put skida zavisnosti, može potrajati nekoliko minuta).
4. Otvorite **Device Manager** (desna strana ekrana) → **Create Virtual Device** → izaberite telefon (npr. Pixel 8) i sistemsku sliku **API 29 ili noviju** → **Finish**.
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

## Nalozi za testiranje

Svaki novi nalog napravljen kroz **Registraciju** dobija ulogu **zaposlenog** (`employee`).
Ulogu **admin** može da dodeli postojeći administrator (Korisnici → izmena korisnika) ili da se ručno postavi
polje `role` na `admin` u Firebase konzoli.

### Admin nalog

Korisničko ime - `kepo123@gmail.com`
Lozinka - `kepo123`

### Korisnički nalog (zaposleni)

Korisničko ime - `nikolanikolic123@gmail.com`
Lozinka - `Nikola123$`
