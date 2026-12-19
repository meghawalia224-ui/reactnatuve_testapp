# FieldLog

FieldLog is a two-screen React Native app for recording shop visits with unreliable connectivity. A visit is saved to SQLite before the form closes. The list shows today's visits in local time, newest first. The pending count includes earlier days.

**Sync is simulated.** A synced visit has a local receipt keyed by its visit ID. There is no remote backup. Clearing app data removes visits and receipts.

## Run the app

From the repository root, with the native tools below installed, run one command.

```sh
npm run demo
```

The command installs JavaScript dependencies on first run, installs the locked iOS pods when needed, then asks React Native CLI to start Metro and launch the app. It defaults to iOS on macOS and Android elsewhere. To choose Android on a Mac, run `npm run demo -- android`.

- **Both platforms** need Node.js 22.14+ and npm.
- **iOS** needs macOS, Xcode with an installed iOS simulator runtime, and CocoaPods 1.16.2. Boot an iPhone simulator in Simulator before running the command.
- **Android** needs JDK 17, Android SDK 36 and a running emulator or USB debugging device. Set `ANDROID_HOME` to the SDK directory.

The first native build can take several minutes. Keep Metro running while using the debug app. If the CLI cannot open a terminal, run `npm start` in a second terminal. The SQLite package may warn about an obsolete iOS project setting. CocoaPods links it using the podspec.

## Try the core flow

1. Open **Log visit**, enter a shop name, select an outcome and optionally add a note. Try submitting an empty form to see validation.
2. With the app loaded on a device, disconnect from the internet. Wait for **Offline**, save the visit and look for **Pending**.
3. Reconnect. Watch the visit move through **Syncing** to **Synced**. Reopen the app to check persistence. Debug builds need access to Metro on cold start.

For a reproducible failure without disconnecting, temporarily set `simulatedFailures` to 2 in `src/services/syncService.js` and save a new visit. The first two attempts fail. Wait 5 and 15 seconds for retries or tap **Retry all** to skip the delay. Restore the value to 0 afterward.

## Code and checks

I used Codex to migrate the prototype to React Native CLI and JavaScript. I kept the core workflow small so the save and retry behavior can be reviewed separately.

- Start at `src/app.js` for navigation, then follow the two screens in `src/screens`.
- `src/context/VisitContext.js` connects the UI to connectivity changes, foreground events and retry timers.
- `src/database/database.js` stores visits and retry metadata in the same row. `src/services/syncService.js` processes one queue at a time, with delays capped at 60 seconds. Replaying an ID after an interrupted acknowledgement creates only one receipt.

After installing dependencies, run `npm test` and `npm run lint`. The tests cover form validation, failed saves, duplicate taps, offline recovery, overlapping uploads, retry timing, interrupted acknowledgements and local midnight.

## What I would change next

I would replace the local receipt simulation with a server that accepts the visit ID as an idempotency key. I would test the case where the server saves a visit but the phone loses the response. A retry should return the original acknowledgement and leave exactly one visit on the server.
