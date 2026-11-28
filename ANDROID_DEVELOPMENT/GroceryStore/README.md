# Grocery Store – prodavnica voća i povrća (Android demo)

Demo aplikacija za online kupovinu voća i povrća, napisana u **Kotlinu** sa **Jetpack Compose** i **Material 3**.

## Funkcionalnosti

- Početna strana sa dugmetom **„Idi u prodavnicu“**
- Zaglavlje sa **pretragom** (ne razlikuje velika/mala slova i kvačice – „sargarepa“ pronalazi „Šargarepa“) i **korpom** sa brojem stavki
- **Filter** Sve / Voće / Povrće
- Kartice proizvoda sa slikom, kratkim opisom i cenom po kg / kom / pakovanju / vezi
- Detalji proizvoda sa opširnim opisom, izborom **količine** i dugmetom **„Dodaj u korpu“**
- Korpa: izmena količine, **brisanje** (sa „Poništi“), ukupna cena i **plaćanje**
- Posle plaćanja porudžbina se čuva u listi **„Moje porudžbine“** (sa stavkama i iznosom)
- **Zvezdica** označava omiljene proizvode – prikazuju se u meniju **„Omiljeni“**
- Strelica za nazad na svakom ekranu + sistemsko „back“ dugme

## Tehnologije

| Oblast | Biblioteka |
|---|---|
| UI | Jetpack Compose, Material 3 |
| Navigacija | Navigation Compose |
| Lokalna baza | Room (SQLite na uređaju – bez spoljnog servera) |
| Slike | Coil (učitavanje preko URL-a, keš na disku) |
| Testovi | JUnit 4, kotlinx-coroutines-test |

Katalog proizvoda je u `data/ProductCatalog.kt`; korpa, omiljeni i porudžbine se čuvaju u Room bazi.

## Slike

Slike proizvoda su sa [Wikimedia Commons](https://commons.wikimedia.org) (slobodne licence) i učitavaju se preko linka.
Wikimedia zahteva opisni `User-Agent`, pa je on postavljen u `GroceryApp.kt` – po želji zamenite URL u njemu
linkom ka svom repozitorijumu. Dok se slika učitava (ili bez interneta) prikazuje se emoji proizvoda.

## Pokretanje testova

```
./gradlew testDebugUnitTest
```

Testovi su u `app/src/test` i pokrivaju korpu (`CartLogicTest`), pretragu i filter (`ProductFilterTest`),
formatiranje cena (`FormattersTest`) i ceo tok kroz ViewModel (`StoreViewModelTest`).

## Pokretanje aplikacije

Pokrenuti `app-release.apk` iz `/app/release` foldera.
