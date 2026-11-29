# Grocery Store – fruit and vegetable shop

A demo Android app for buying fruit and vegetables online, written in **Kotlin** with **Jetpack Compose** and
**Material 3**. All data is stored locally on the device.

## Features

- Home screen with a **Go to store** ("Idi u prodavnicu") button
- Header with **search** and a **cart** showing the number of items
- **Filter** All / Fruit / Vegetables
- Product cards with an image, a short description and the price per kg / piece / package / bunch
- Product details with a full description, **quantity** selection and an **Add to cart** button
- Cart: changing the quantity, **removing** items (with Undo), total price and **checkout**
- After checkout, the order is saved in the **My orders** ("Moje porudžbine") list (with items and the total amount)
- A **star** marks favorite products – they are shown in the **Favorites** menu

## Technologies

Kotlin 
Jetpack Compose
Material 3 
SQLite
JUnit 4

## Running

### Option 1 – Android Studio emulator

1. Install [Android Studio](https://developer.android.com/studio).
2. Clone the repository, then in Android Studio choose **File → Open** and open the `GroceryStore` folder.
3. Wait for **Gradle Sync** to finish (the first time it downloads dependencies, which can take a few minutes).
4. Open **Device Manager** (right side of the screen) → **Create Virtual Device** → choose a phone (e.g. Pixel 8) and a system image with **API 30 or newer** → **Finish**.
5. Select the emulator in the top bar and click the green **Run ▶** button (or `Shift + F10`).

### Option 2 – Downloading the app (APK)

The finished app is in the repository: [`app/release/app-release.apk`](app/release/app-release.apk).

**On a phone:**
1. Open the link to the APK file on GitHub and click **Download**.
2. Open the downloaded file. If Android asks, allow **Install unknown apps** for the browser or file manager.
3. Click **Install** and launch the app.

**On an emulator:** drag `app-release.apk` with the mouse onto the emulator window, or run:

```
adb install app/release/app-release.apk
```

## Tests

```
./gradlew testDebugUnitTest
```

The tests are in `app/src/test` and cover the cart (`CartLogicTest`), search and filter (`ProductFilterTest`),
price formatting (`FormattersTest`) and the whole flow through the ViewModel (`StoreViewModelTest`).
