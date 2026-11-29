# Vacation Scheduler – scheduling vacations and leave

An Android app for planning annual vacations, sick leave and days off in a company.
Employees submit leave requests, and the administrator approves or rejects them and makes sure that every position
always has enough people at work.

## Features

**Employees**
- Registration and login (username + password)
- Calendar with marked public and religious holidays and request status (approved / pending)
- Scheduling leave: vacation, sick leave or a day off, with a period and a reason
- Overview of the number of remaining vacation days
- "My requests" ("Moji zahtevi") list with the status and the administrator's comment
- Notifications (e.g. when a request is approved or when a vacation is coming up)
- Chat and private messages with colleagues
- Editing your own profile

**Administrator**
- Viewing and editing all users (role, position, number of vacation days)
- Approving and rejecting requests, with a comment
- Positions: the minimum number of employees who must be present, and an overview of who is present on a given date
- Overview of all vacations and notifications
- Chat with employees

## Technologies
Kotlin
XML layouts (AppCompat)
Firebase Realtime Database
kizitonwose Calendar 
Glide

## Running

### Option 1 – Android Studio emulator

1. Install [Android Studio](https://developer.android.com/studio).
2. Clone the repository, then in Android Studio choose **File → Open** and open the `VacationScheduler` folder.
3. Wait for **Gradle Sync** to finish (the first time it downloads dependencies, which can take a few minutes).
4. Open **Device Manager** (right side of the screen) → **Create Virtual Device** → choose a phone (e.g. Pixel 8) and a system image with **API 29 or newer** → **Finish**.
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

## Test accounts

Every new account created through **Registration** gets the **employee** role (`employee`).
The **admin** role can be assigned by an existing administrator (Users → edit user), or by manually setting
the `role` field to `admin` in the Firebase console.

### Admin account

Username - `kepo123@gmail.com`
Password - `kepo123`

### User account (employee)

Username - `nikolanikolic123@gmail.com`
Password - `Nikola123$`
