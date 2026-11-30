# Duo native validation checkpoint

Base: `anigels/pickleballteamflow` master `b970bb1`. The next release is 1.5.0, approved for Duo support and a subsequent feature.
Package metadata, iOS marketing version and Android versionName agree; automatic
build numbering is unchanged. Minimum iOS version, gameplay, storage and web layout
are unchanged. The Android production release declaration remains null until public release.
Production lookup on 2026-11-30 returned 1.4.1 / iOS 18.0. Authenticated App Store
Connect build association remains unverified. Original repository run 74 logs were
subsequently retrieved: Xcode 26.6, SDK iphoneos26.5, Node 22.23.3/npm 10.9.9,
macos-26-arm64 image 20261013.0424.1. That run successfully uploaded build 74;
confirm in App Store Connect that it is the binary assigned to production.

## Toolchain and native changes

- GitHub's GA `xcode-27` ARM64 image, explicit Xcode 27.2 build 27B52, SDK 27.2.
  Jobs fail instead of silently using a different installed Xcode.
- Node 22.23.5 / bundled npm 10.9.9. Hosted images still receive OS updates;
  record each run's image version. This is not an immutable runner image.
- Core, iOS and CLI pinned to Capacitor 8.5.3. Other packages stay locked.
- A single SceneDelegate owns the window and creates ReviewBridgeViewController,
  retaining the local AppReview plugin. No scene storyboard creates a second bridge.
- Existing LaunchScreen storyboard, iOS 18.0 minimum, iPhone/iPad device families,
  orientations, signing configuration and automatic build counter are retained.
- Capacitor sync regenerates SPM integration, including the already-installed
  Share plugin that was missing from the committed generated package.
- Retain the existing post-sync `.iOS("18.0")` normalization: Capacitor emits
  `.v18` with Swift tools 5.9, but that enum case requires PackageDescription 6.0.
- No CocoaPods installation and no Capacitor 9/SwiftUI entry-point migration.

References: [Apple Duo preparation](https://developer.apple.com/iphone-duo/prepare/),
[Capacitor 8.5 migration](https://capacitorjs.com/docs/updating/8-5),
[runner inventory](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md),
[launch requirement](https://developer.apple.com/documentation/technotes/tn3208-preparing-your-apps-launch-screen-to-meet-app-store-requirements),
[SDK privacy requirements](https://developer.apple.com/support/third-party-SDK-requirements/).

## Validation and upload gates

Local implementation checks (2026-11-30): clean installation with Node 22.23.5 /
npm 10.9.9, all 121 JavaScript tests, six Python bundle-validator tests, web build,
and Capacitor iOS sync pass. Project/plist/YAML syntax checks pass. Native Swift
compilation, archive validation, Device Hub, and physical Duo checks are pending.
The web build retains the existing large-chunk warning. npm audit reports 11
advisories (one critical, five high, five moderate), including unchanged Android,
Vue/Vite packages and CLI tooling. No broad audit-fix operation was applied;
triage separately before a public release.

Pull requests run tests, native web build/sync, Swift package resolution and an
unsigned simulator build, without signing secrets. The compiled-bundle validator
checks Xcode/SDK, deployment target, device families, single-scene setup, compiled
launch resource, and embedded Capacitor/Cordova privacy manifests. It emits actual
manifest declarations for review; passing it does not certify privacy compliance.

Local checks:

```sh
npm ci
npm ls --depth=0
npm test
python3 -B -m unittest discover -s tests -p 'test_ios_bundle.py'
npm run build:ios
```

On the specified Mac toolchain, follow the unsigned build commands in the workflow.
Inspect the resolved Swift package and resulting app in Xcode, then perform the
simulator tests below. The existing review bridge and plugin presentation paths
still need real native validation; JavaScript tests cannot replace that.

For an internal TestFlight build BEFORE merging:

1. Verify the currently released version/build in App Store Connect and preserve
   the known-good archive metadata. Use the approved 1.5.0 marketing version for successive internal builds;
   do not reset build numbers. Additional feature work can use later 1.5.0 builds.
2. A maintainer must mirror this reviewed branch as `feat/duo-xcode-27.2` in
   `marco-rodriguez59/pickleballteamflow`. Release builds intentionally cannot run
   from the fork's independent workflow counter.
3. Configure the `ios-duo-validation` GitHub environment in that repository with
   a required reviewer, prevent self-review where available, and restrict deployment
   to the exact migration branch. Merely naming an environment in YAML does NOT
   configure required reviewers; do not dispatch until these controls are verified.
4. Run the existing Build iOS App workflow selecting the migration branch. No new
   dispatch parameter is required. Unit/simulator validation must pass before signing.
5. Review simulator results, archive report and privacy declarations; approve the
   environment only after Device Hub validation. The upload job uses the existing
   App Store Connect secrets and uploads the IPA produced by that same run.
6. Assign internal testers if needed. This workflow never submits an App Store
   version for review or publishes it. External-test distribution is out of scope.

On master the existing manually dispatched upload remains in place. An unsigned fork validation run was manually dispatched; repository guards skip
signing and upload there. Production dispatch remains manual. Preserve the original repository's
`github.run_number`; a new dispatch consumes a new number, whereas a rerun does not.

## Privacy review

No application-owned privacy declaration was invented. Inspected Capacitor 8.5.3
source manifests retain empty collected-data/required-reason arrays and no tracking.
The native App, Share and App Update packages have no standalone manifests in their
published archives. The shipped SPM binary resources must be checked in the actual
archive, along with required-reason API usage and Xcode's privacy report. Resolve
any discrepancy before upload rather than adding generic reasons.

## Simulator and physical-device acceptance

Record the exact app build, Xcode version, OS, pose and text settings with results.

- Device Hub: closed, open, partially folded and rotated; repeat transitions while
  the app is active, a modal is open, and the software keyboard is visible.
- Unfolded window uses the full platform-provided area without compatibility zoom.
  Intentional bounded forms are allowed; filling the window is not a redesign.
- 8 players, 11/12/13 players with sit-outs, and 24 players; vary available courts.
- Generate scrolls to Round 1; Complete Round reveals the next round heading and
  sit-outs. Completed/open state and assignments survive every resize unchanged.
- Swap, roster selection/edit/save/delete confirmations, share sheet, photo picker,
  OCR, Help, Settings, update prompt and review bridge remain functional.
- Check native resume/appStateChange events and update-check throttling after
  background/foreground, with no duplicate prompts or bridge creation.
- Check all four safe-area edges, camera/status reserved areas, navigation reachability,
  large text, Bold Text, Display Zoom and VoiceOver. Browser resizing is not Duo proof.
- Physical Duo: install over production without uninstalling; verify saved players,
  saved rosters and settings, offline use, real camera and share destinations.
- Ordinary iPhone on iOS 18 and current iOS, iPad portrait/landscape; Android/web
  smoke tests because Capacitor core is shared even though Android native is unchanged.
- Force-quit/session restoration is a separate existing limitation. Folding must
  not unexpectedly recreate the bridge or discard in-memory assignments.
- The StoreKit review prompt is not displayed in TestFlight; use a development
  build to inspect its presentation and TestFlight to verify no errors or fallback.

## Release and rollback

Keep this PR in draft until native compilation and simulator evidence are available.
Physical Duo approval precedes any broad layout change. Classify findings as native
requirements, dependency fixes, responsive defects, unfolded-layout enhancements,
or optional visuals. Address approved layout work in a separate PR.

Before release, rollback is reverting this migration and restoring the previous
lockfile/native configuration. Do not reset build counters or user data. After a
public release, fixes require a new higher-numbered build; an old binary cannot
simply replace an already released build. Keep the known-good build available while
testing. The old floating workflow selectors are not a reproducible rollback: use
the archived known-good toolchain metadata if rebuilding the previous source.
