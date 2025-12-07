# How to Build Your App (APK & IPA)

To create the installable files for your app, we will use **EAS Build** (Expo Application Services).

## Prerequisites
1.  **Expo Account**: You need an account at [expo.dev](https://expo.dev/signup).
2.  **EAS CLI**: The tool to run the build.

## Step 1: Install EAS CLI
Run this command in your terminal:
```bash
npm install -g eas-cli
```

## Step 2: Login to Expo
Run this command and log in with your Expo account credentials:
```bash
eas login
```

## Step 3: Configure Project
Run this command to link your project to your Expo account:
```bash
eas build:configure
```
- Select **All** (Android and iOS) when asked.

## Step 4: Build for Android (APK)
To generate an **APK file** that you can install directly on your Android phone:
```bash
eas build -p android --profile preview
```
- Wait for the build to finish.
- It will give you a **QR code** and a **Link** to download the `.apk` file.

## Step 5: Build for iOS (IPA)
*Note: Building for iOS requires an Apple Developer Account ($99/year) to install on real devices.*

To generate a build:
```bash
eas build -p ios --profile preview
```
- You will need to log in with your Apple ID when prompted.
- If you don't have a paid Apple Developer account, you cannot install the IPA on your phone easily. You can only run it on a Simulator (Mac only).

## Summary
- **Android**: Easy. Run the command, get the APK, install it.
- **iOS**: Harder. Requires Apple Developer Account for real devices.
