# Sign in

A signed-out athlete taps `I have an account` on the First Run and sees the welcome screen, with an email field, a password field, and a Sign In button.

## Sub-features

- `sign-in-screen`: the welcome heading, the training subtitle, both fields, and Sign In are visible.
- `web-document-hydration`: Router 58's custom HTML forwards document-context attributes, head assets and body scripts. The static export must hydrate past `Loading...`; the screen flow also asserts the three sign-in control IDs. A successful export alone does not prove hydration.
- `sign-in-email-focus`: tapping the email field leaves Sign In on screen and does not start a session.
- `sign-in-today`: with a fresh onboarded persona, submitting Sign In shows the `today-heading` date heading and the Today workout card.
- `sign-in-sign-out`: that same persona opens Profile, taps Sign out (a text action on the redesign Profile), and lands on the First Run with `I have an account`.

## How to get to it (user POV)

- Open the site with no Clerk session. The app shows the sign-in screen.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed, and `node scripts/verify/run.mjs launch` is serving the export. No Clerk session is stored in Maestro's browser.

- Open the served URL: `.maestro/sign-in-screen.yaml` launches `${VERIFY_URL}` with a cleared browser state.
- Expect `WELCOME BACK`, `Sign in to continue your training journey`, `Email address`, `Password`, and `Sign In`.
- Tap `Email address`.
- Expect `Sign In` to still be visible. The screen-only flow does not press it.
- `node scripts/verify/run.mjs all sign-in` requires the e2e URL. The web entry `.maestro/web/sign-in.yaml` sets `url: ${VERIFY_URL}`, launches, and runs `.maestro/journeys/sign-in.yaml`. That journey starts evidence, runs `.maestro/subflows/_open-sign-in.yaml` (the First Run, then `I have an account`), runs `.maestro/subflows/_sign-in.yaml` with `PERSONA_EMAIL` and `PERSONA_PASSWORD`, expects `today-heading` and `Today`, waits for `today-workout-card` and `Start Workout`, opens Profile, taps Sign out, expects the First Run, and stops evidence. The shared files do not launch. The signed-out screen check, which never submits, is `node scripts/verify/run.mjs screen`.
- Proof of the submitted path is `03-today`, `04-profile`, `05-signed-out`, and `startRecording/recording.mp4` under `e2e-artifacts/sign-in/web/`.

## Gotchas

- The submitted path uses a new `e2e.<timestamp>+clerk_test@example.com` user on `wander-fit-e2e`. It does not use the shared manual account.
- A missing Clerk publishable key leaves the page on `Loading...`.
- `testID`s `sign-in-email`, `sign-in-password`, and `sign-in-submit` are on the controls. The inputs also have matching `nativeID`s. Maestro web types into `document.activeElement`, and its xpath collapses to the first shared ancestor. Without a unique id, the password is typed into the email field.
- Maestro web matches a React Native Web `testID` with `id:`. The sign-in submit button has a `testID` and no `nativeID`, and the driver reports it as `resource-id`. The Today card uses the same selector: `id: today-workout-card`. `nativeID` is only for typing into an input.
- The card renders with the program. The deploy step generates the program templates, so the title becomes the workout name; this flow still asserts only the card, not the name.
- Profile keeps Sign out below the fold in its own scroll view. Maestro web scrolls `window`, so `scrollUntilVisible` does not move that list. It also omits text outside the viewport, so an id can match while the words `Sign out` do not. The flow opens Profile, then follows `/profile#sign-out` from whatever URL it was given. On web the control (`profile-sign-out`, found by `useSignOutFollow` in `components/SignOutButton.tsx`) centers itself in the overflowing ancestor while that hash is set, including after a hash-only navigation that does not remount the screen. It keeps up with sections that load above it, and a wheel, touch, or scroll key from the person cancels it. The flow waits for the words `Sign out` before it taps them. The text action has an accessibility label, which web reports in place of its testID, so the tap is by its words.
- `startRecording` writes `startRecording/recording.mp4` into the evidence folder. A recording failure fails the flow. Do not weaken the today-heading or Today assertions to make a video succeed.
