# Android build

The included `gradlew` / `gradlew.bat` bootstrap Gradle 8.9 into the user's Gradle cache (internet required). Android SDK Platform 35 and JDK 17 must already be installed.

From this directory:

- Linux/macOS: `./gradlew assembleDebug`
- Windows: `gradlew.bat assembleDebug`

Before first build, from the project root run `npm install` and `npx cap sync android` so Capacitor's Android plugin projects are installed and synchronized.
