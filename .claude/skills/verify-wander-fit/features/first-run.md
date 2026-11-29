# First Run

A signed-out athlete opens the app on the First Run (the redesign: `components/screens/onboarding/`, stories under Page 01 in Storybook): the splash with the promise, five questions on four screens (sport; season calendar; training days; age group and years training on one screen), the reveal (the play, Build · Train · Sharpen, the first session and the rhythm), then "Save your plan", which creates the account and the program in one step and lands on the Program tab with Day 1 up next. Nothing starts by itself. Replaces the old sign-up and activation journeys. Terms: `GLOSSARY.md`. Decision: `docs/adr/0002-account-after-the-program-reveal.md`.

## Sub-features

- `first-run-promise`: a cleared browser opens on the splash (`AsraFit`, `Let's build your plan for this season.`, `Choose your sport`, `I have an account`), not `WELCOME BACK`.
- `first-run-intake`: `What sport are you training for?` (`1 of 5`); Basketball; `When is your first game?` and No set season; Mon/Wed/Fri preselected (`3 sessions a week`, `Mon / Wed / Fri`); `Tell us about your training`: Performance and New to training, then `See your play`.
- `first-run-reveal`: `Basketball plan` (`5 of 5`), `Open season` for no set season, the phases as the words `Build`, `Train`, `Sharpen`, and `3 days / week`. It never states a season length or a price.
- `first-run-save`: the sheet has no skip; it opens on Google, Apple (only with `EXPO_PUBLIC_APPLE_SIGN_IN=1`) and email. Email, then first name and password, then Clerk's code `424242` create the account and save the program.
- `first-run-program`: the save lands on the Program tab: `Up next · <day>` for Day 1 under the same phase bar, and no warm-up.
- `first-run-inspect`: after Maestro passes, `persona inspect` must show `intakeCompleted`, `hasProgram`, GPP week 1 day 1 and `firstLaunchRecorded: true`.

## Driving it with Maestro

Preconditions: `node scripts/verify/run.mjs doctor` passed; the e2e URL is set; the e2e deployment runs this checkout's functions and has the generated templates (`node scripts/verify/run.mjs deploy`).

- `node scripts/verify/run.mjs all first-run` runs it. Like the old sign-up flow, the runner makes no account first: it writes a new `e2e-<run>-signup+clerk_test@example.com` address and a random password to `e2e-artifacts/persona-latest.json` and passes them as `PERSONA_EMAIL` and `PERSONA_PASSWORD`. The `-signup` shape is what `delete` and `sweep` accept.
- The web entry `.maestro/web/first-run.yaml` launches with a cleared state and runs `.maestro/journeys/first-run.yaml`.
- After Maestro passes, the runner inspects the account, then redacts the password and deletes the Clerk user and its Convex rows whether or not anything failed.
- Proof is `01-promise` through `09-program` (`06-reveal`, `07-save-plan`, `08-account`) and `startRecording/recording.mp4` under `e2e-artifacts/first-run/web/`.

## Gotchas

- Maestro web reports a pressable's accessibility label as its id. The screens' buttons (`ActionButton` labels itself) and choice rows are tapped by their text (`tapOn: "Continue"`, `tapOn: "No set season"`), sport tiles by their label (`id: "Basketball"`). Inputs keep their testID (`save-plan-email-input`, `save-plan-name`, `save-plan-password`, `save-plan-code`).
- The season calendar pushes `No set season` below the 625px viewport, and the years choices and `Save my plan` sit below it too, so the journey swipes the inner list before tapping them.
- Section labels such as `Popular` are uppercased with `textTransform`; the journey asserts titles and values, which are plain strings.
- No set season keeps the program the same whatever the date. A season date would make it depend on the day the flow runs.
- The shared wander-fit-e2e dev deployment is redeployed by other runs. If the save fails with `extra field firstLaunchAt`, the deployment is running older functions: run `deploy` again.
- Today needs the generated program templates; the reveal no longer reads them. `deploy` runs the generator per category.
- Native: there is no Maestro flow for the First Run on iOS. On the iOS 27.2 simulator, Maestro 2.12.1's `inputText` dropped characters from the email (`signup+clerk_test@example.com` arrived as `sinupcer_test@eaple.com`), which sends Clerk a real address. Prove native runs with the device tooling (`agent-device fill`) and a recording instead.
- A local simulator build must be signed (ad-hoc is enough: `CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO`). An unsigned build has no keychain access, so SecureStore fails: the draft never persists and Clerk can't keep a session.
