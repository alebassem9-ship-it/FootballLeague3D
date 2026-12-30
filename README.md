# Football League 3D

An offline-ready, landscape-oriented mobile soccer game prototype built with Vite, Three.js, Web Audio and Capacitor. The game runs without remote assets; the service worker caches the built application for repeat offline browser launches, while Capacitor packages the same local bundle for Android.

## Run locally

Requires Node.js 22 or newer. Android builds also require Java 17 and an Android SDK.

```sh
npm ci
npm run dev
```

Open the shown address in a modern browser. For touch controls, use a phone or device emulator. Keyboard controls: **WASD/arrows** to move, **Space** to shoot, **X** to pass, **C** for a lofted pass, **V** to tackle, **Q** to switch defender, and **Shift** to sprint. Hold left or right while shooting to add curve. Match length and wide/tele camera settings are applied at kick-off.

## Android debug APK

```sh
npm ci
npm run android:debug
```

The debug-signed APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. The `Build Android APK` GitHub Actions workflow performs the same build on pushes to `main`/`master`, pull requests and manual dispatch, then publishes the APK as a workflow artifact. Debug signing is for development/testing, not Play Store distribution.

The checked-in Capacitor configuration targets Android. After changing web dependencies or configuration, run `npx cap sync android`.

## Game scope

The current build contains a stylized 3D pitch/stadium, procedural teams and crowd, ball movement with gravity and curve, a quick-match loop, goals/score/clock, AI movement, touch and keyboard controls, a radar, procedural audio, and menu panels for cup, formation, kits and settings. Match length options are 2, 4 or 6 minutes; formations, kit colors and lighting options are presented in the UI, with some options currently cosmetic. Advanced official match events, full 11-a-side tactics, multilingual translations and a signed release/APK key are not yet implemented.
