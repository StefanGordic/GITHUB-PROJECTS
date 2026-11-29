# eKuvar – recipe app

An Android app where users can create, search and read recipes. Each recipe has a name, preparation
time, tag, image, list of ingredients and preparation method.

## Features

- Registration (first name, last name, username, e-mail, password – with input validation) and login
- Creating a recipe with ingredients (name, quantity and image of the ingredient) and an optional recipe image
- All recipes – a list of all recipes with search by name
- My recipes – recipes created by the logged-in user
- Latest recipe – a quick view of the newest recipe
- Detailed recipe view (ingredients, preparation method, author)
- User profile, editing user data and changing the password
- Logout

## Technologies

Kotlin
XML 
Firebase Realtime Database
Picasso (loading images from a URL)
JUnit (unit tests), Espresso (UI tests)

## Running

### Option 1 – Android Studio emulator

1. Install [Android Studio](https://developer.android.com/studio).
2. Clone the repository, then in Android Studio choose **File → Open** and open the `CookingApp` folder.
3. Wait for **Gradle Sync** to finish (the first time it downloads dependencies, which can take a few minutes).
4. Open **Device Manager** (right side of the screen) → **Create Virtual Device** → choose a phone (e.g. Pixel 8) and a system image with **API 24 or newer** → **Finish**.
5. Select the emulator in the top bar and click the green **Run ▶** button (or `Shift + F10`).

### Option 2 – Downloading the app (APK)

The finished app is in the repository: [`app/release/app-release.apk`](app/release/app-release.apk).

**On a phone:**
1. Open the link to the APK file on GitHub and click **Download**.
2. Open the downloaded file. If Android asks, allow **"Install unknown apps"** for the browser or file manager.
3. Click **Install** and launch the app.

**On an emulator:** drag `app-release.apk` with the mouse onto the emulator window, or run:

```
adb install app/release/app-release.apk
```

## Tests

```
./gradlew test                  # unit tests
./gradlew connectedAndroidTest  # UI tests (requires a running emulator)
```

## Test accounts

A new account is created through the **Registracija** (Registration) screen in the app. The app has no special administrator features –
all users have the same capabilities. 
