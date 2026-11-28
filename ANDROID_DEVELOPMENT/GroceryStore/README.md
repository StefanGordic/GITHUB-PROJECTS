# Grocery Store – prodavnica voća i povrća

Demo Android aplikacija za online kupovinu voća i povrća, napisana u **Kotlinu** sa **Jetpack Compose** i
**Material 3**. Svi podaci se čuvaju lokalno na uređaju.

## Funkcionalnosti

- Početna strana sa dugmetom **Idi u prodavnicu**
- Zaglavlje sa **pretragom** i **korpom** sa brojem stavki
- **Filter** Sve / Voće / Povrće
- Kartice proizvoda sa slikom, kratkim opisom i cenom po kg / kom / pakovanju / vezi
- Detalji proizvoda sa opširnim opisom, izborom **količine** i dugmetom **Dodaj u korpu**
- Korpa: izmena količine, **brisanje** (sa Poništi), ukupna cena i **plaćanje**
- Posle plaćanja porudžbina se čuva u listi **Moje porudžbine** (sa stavkama i iznosom)
- **Zvezdica** označava omiljene proizvode – prikazuju se u meniju **Omiljeni**

## Tehnologije

Kotlin 
Jetpack Compose
Material 3 
SQLite
JUnit 4

## Pokretanje

### Opcija 1 – Android Studio emulator

1. Instalirajte [Android Studio](https://developer.android.com/studio).
2. Klonirajte repozitorijum i u Android Studiju izaberite **File → Open** i otvorite folder `GroceryStore`.
3. Sačekajte da se završi **Gradle Sync** (prvi put skida zavisnosti, može potrajati nekoliko minuta).
4. Otvorite **Device Manager** (desna strana ekrana) → **Create Virtual Device** → izaberite telefon (npr. Pixel 8) i sistemsku sliku **API 30 ili noviju** → **Finish**.
5. Izaberite emulator u gornjoj traci i kliknite zeleno dugme **Run ▶** (ili `Shift + F10`).

### Opcija 2 – Preuzimanje aplikacije (APK)

Gotova aplikacija se nalazi u repozitorijumu: [`app/release/app-release.apk`](app/release/app-release.apk).

**Na telefonu:**
1. Otvorite link ka APK fajlu na GitHub-u i kliknite **Download**.
2. Otvorite preuzeti fajl. Ako Android pita, dozvolite **Instaliranje nepoznatih aplikacija** za pregledač ili menadžer fajlova.
3. Kliknite **Instaliraj** i pokrenite aplikaciju.

**Na emulatoru:** prevucite `app-release.apk` mišem na prozor emulatora ili pokrenite:

```
adb install app/release/app-release.apk
```

## Testovi

```
./gradlew testDebugUnitTest
```

Testovi su u `app/src/test` i pokrivaju korpu (`CartLogicTest`), pretragu i filter (`ProductFilterTest`),
formatiranje cena (`FormattersTest`) i ceo tok kroz ViewModel (`StoreViewModelTest`).
