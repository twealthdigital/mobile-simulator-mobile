# Mobile Simulator Browser (`mobile-simulator-mobile`)

A cross-platform React Native & Expo mobile browser rebuilt from the original Electron-based iPhone 18 Pro Max Simulator. It preserves the Liquid Glass visual identity, adaptive bottom/top omnibox chrome, live web search, and built-in interactive mobile pages while running natively on Android and iOS without a simulated device bezel or fake on-screen keyboard.

## Key Features

- **Native WebView Engine (`react-native-webview`)**: Real website browsing, native momentum scrolling, pinch-to-zoom, swipe back/forward gestures (iOS), pull-to-refresh (Android), and native keyboard input.
- **iPhone Safari Mobile User-Agent**: Configured by default to identify as iPhone Safari (`iPhone OS 18_6 ... Safari/604.1`), with a one-tap **Desktop Site** toggle in the browser menu.
- **Adaptive Liquid Glass Browser Chrome**: Bottom (iPhone-style) or Top (Chrome-style) floating translucent omnibox that samples the webpage's bottom surface luminance to adapt between dark obsidian glass and light frosted glass, and smoothly collapses on scroll.
- **Chrome-Style Browser Controls & Settings**: Integrated `⋮` browser menu with quick navigation actions, New Tab, New Incognito Tab, Bookmarks, History, Desktop Site toggle, Built-in Pages, and a full Settings screen.
- **Multi-Tab Switcher**: Open, switch, and close regular or Incognito tabs with persistent tab and bookmark storage via `AsyncStorage`.
- **Built-In Mobile Experiences**:
  - `sim://home` — Minimalist Start Page with saved bookmarks and quick destinations
  - `sim://search?q=...` — Live Bing RSS & Image search with All / Images / Websites filters
  - `sim://lab` — Touch, Swipe & Native Keyboard Lab
  - `sim://shop` — Titanium Studio (light-theme architectural editorial showcase)
  - `sim://notes` — Liquid Notes scratchpad persisted locally

---

## Prerequisites

- **Node.js** 20+ (22 LTS recommended)
- **npm** 10+
- **Expo CLI / EAS CLI**: `npm install -g eas-cli` (for cloud APK, AAB, and iOS builds)
- Optional for local native builds:
  - **Android**: Android Studio + Android SDK (API 34/35) + JDK 17
  - **iOS**: macOS with Xcode 15+ and CocoaPods

---

## Installation & Local Development

```bash
cd mobile-simulator-mobile

# 1. Install dependencies
npm install

# 2. Run pure logic unit tests (URL normalization, tab/history reducer, search parsers)
npm test

# 3. Type-check TypeScript
npm run lint

# 4. Start Expo Metro bundler (scan QR with Expo Go or press a/i for emulator/simulator)
npx expo start
```

---

## Building Android APK, Android AAB, and iOS Binaries

### Option A: Cloud Builds with EAS Build (Recommended — works on Linux, macOS, and Windows)

```bash
# Authenticate with your Expo account
eas login

# Build installable Android APK (uses eas.json "preview" profile -> buildType: "apk")
npm run build:apk

# Build Google Play Store Android AAB (uses eas.json "production" profile -> buildType: "app-bundle")
npm run build:aab

# Build iOS Simulator archive (no Apple Developer account required)
npm run build:ios:sim

# Build iOS App Store / TestFlight IPA (requires Apple Developer account)
npm run build:ios
```

### Option B: Local Native Android APK / AAB with Expo Prebuild & Gradle

```bash
# Generate native android/ and ios/ projects from app.json
npx expo prebuild

# Build release Android APK locally
cd android && ./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk

# Build release Android AAB locally
cd android && ./gradlew bundleRelease
# Output: android/app/build/outputs/bundle/release/app-release.aab
```

### Option C: Local iOS Build (macOS + Xcode)

```bash
npx expo prebuild --platform ios
npx expo run:ios --configuration Release
```
